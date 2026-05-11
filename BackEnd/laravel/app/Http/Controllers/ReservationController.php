<?php

namespace App\Http\Controllers;

use App\Models\Pack;
use App\Models\Owner;
use App\Models\Reservation;
use App\Models\Salon;
use App\Models\Service;
use App\Notifications\ClientReservationStatusUpdatedNotification;
use App\Notifications\OwnerReservationCreatedNotification;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReservationController extends Controller
{
    public function myReservations(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = strtolower(trim((string) ($user?->role ?? 'client')));

        $reservations = match ($role) {
            'owner' => $this->getOwnerReservations((int) $user?->id),
            'client' => $this->getClientReservations((int) $user?->id),
            default => collect(),
        };

        return response()->json([
            'reservations' => $reservations,
        ]);
    }

    public function updateStatus(Request $request, Reservation $reservation): JsonResponse
    {
        $user = $request->user();
        $role = strtolower(trim((string) ($user?->role ?? '')));

        if ($role !== 'owner') {
            return response()->json([
                'message' => 'Only owners can update reservation status.',
            ], 403);
        }

        if (! $this->ownerCanManageReservation((int) $user?->id, $reservation)) {
            return response()->json([
                'message' => 'You are not authorized to update this reservation.',
            ], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['accepted', 'cancelled', 'completed'])],
        ]);

        $reservation->status = $validated['status'];
        $reservation->save();

        $freshReservation = $this->reservationsBaseQuery()
            ->where('id', $reservation->id)
            ->first() ?? $reservation->fresh();
        $reservationResource = $this->toReservationResource($freshReservation, 'owner');

        if ($freshReservation?->client) {
            $freshReservation->client->notify(new ClientReservationStatusUpdatedNotification([
                'reservation_id' => $freshReservation->id,
                'status' => $reservationResource['status'] ?? $validated['status'],
                'salon_name' => $reservationResource['salon']['name'] ?? 'Salon',
                'target_name' => $reservationResource['target_name'] ?? 'Reservation',
                'date' => $reservationResource['date'] ?? '',
                'time' => $reservationResource['time'] ?? '',
            ]));
        }

        return response()->json([
            'message' => 'Reservation status updated successfully.',
            'reservation' => $reservationResource,
        ]);
    }

    public function store(Request $request, Salon $salon): JsonResponse
    {
        $validated = $request->validate([
            'target_type' => ['required', Rule::in(['service', 'pack'])],
            'target_id' => ['required', 'integer', 'min:1'],
            'date' => ['required', 'date'],
            'time' => ['nullable', 'date_format:H:i'],
        ]);

        $timezone = config('app.salon_business_timezone', 'Africa/Casablanca');
        $reservationAt = array_key_exists('time', $validated) && $validated['time']
            ? Carbon::createFromFormat('Y-m-d H:i', Carbon::parse($validated['date'], $timezone)->format('Y-m-d').' '.$validated['time'], $timezone)->seconds(0)
            : Carbon::parse($validated['date'], $timezone)->seconds(0);

        $reservationDate = $reservationAt->format('Y-m-d');
        $reservationTime = $reservationAt->format('H:i:s');

        if ($reservationAt->lt(Carbon::now($timezone))) {
            return response()->json([
                'message' => 'Reservation date/time must be in the future.',
            ], 422);
        }

        $targetType = $validated['target_type'];
        $targetId = (int) $validated['target_id'];
        $target = $this->findTargetInSalon($salon, $targetType, $targetId);

        if (! $target) {
            return response()->json([
                'message' => 'Selected service/package does not belong to this salon.',
            ], 422);
        }

        if (! $this->isWithinSalonOpeningHours($salon, $reservationAt)) {
            return response()->json([
                'message' => 'Selected date/time is outside salon opening hours.',
            ], 422);
        }

        // One salon can only accept one reservation slot at the same time,
        // regardless of the selected service/pack.
        $isSlotTaken = Reservation::query()
            ->whereDate('date', $reservationDate)
            ->where('time', $reservationTime)
            ->whereIn('status', ['pending', 'accepted'])
            ->where(function ($query) use ($salon) {
                $query
                    ->where(function ($serviceQuery) use ($salon) {
                        $serviceQuery
                            ->where('target_type', 'service')
                            ->whereIn(
                                'target_id',
                                Service::query()
                                    ->where('salon_id', $salon->id)
                                    ->select('id')
                            );
                    })
                    ->orWhere(function ($packQuery) use ($salon) {
                        $packQuery
                            ->where('target_type', 'pack')
                            ->whereIn(
                                'target_id',
                                Pack::query()
                                    ->where('salon_id', $salon->id)
                                    ->select('id')
                            );
                    });
            })
            ->exists();

        if ($isSlotTaken) {
            return response()->json([
                'message' => 'This slot is already reserved. Please choose another time.',
            ], 422);
        }

        $reservation = Reservation::query()->create([
            'client_id' => (int) $request->user()->id,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'date' => $reservationDate,
            'time' => $reservationTime,
            'status' => 'pending',
        ]);

        $relationToLoad = $targetType === 'service' ? 'service' : 'pack';

        $reservation->load([
            'client:id,name,email',
            $relationToLoad,
        ]);

        if ($targetType === 'service') {
            $reservation->setRelation('pack', null);
        } else {
            $reservation->setRelation('service', null);
        }

        $salon->loadMissing('owner.user:id,name,email,phone');
        $ownerUser = $salon->owner?->user;
        $clientUser = $request->user();
        if ($ownerUser && $clientUser && (int) $ownerUser->id !== (int) $clientUser->id) {
            $ownerUser->notify(new OwnerReservationCreatedNotification([
                'reservation_id' => $reservation->id,
                'status' => 'pending',
                'salon_name' => (string) ($salon->salon_name ?? 'Salon'),
                'target_name' => (string) ($target->name ?? 'Reservation'),
                'client_name' => (string) ($clientUser->name ?? 'Client'),
                'date' => $reservationDate,
                'time' => substr($reservationTime, 0, 5),
            ]));
        }

        return response()->json([
            'message' => 'Reservation created successfully.',
            'reservation' => $reservation,
        ], 201);
    }

    private function getOwnerReservations(int $userId)
    {
        $owner = Owner::query()
            ->where('user_id', $userId)
            ->first();

        if (! $owner) {
            return collect();
        }

        $records = $this->reservationsBaseQuery()
            ->where(function (Builder $query) use ($owner) {
                $query
                    ->where(function (Builder $serviceQuery) use ($owner) {
                        $serviceQuery
                            ->where('target_type', 'service')
                            ->whereHas('service.salon', function (Builder $salonQuery) use ($owner) {
                                $salonQuery->where('owner_id', $owner->id);
                            });
                    })
                    ->orWhere(function (Builder $packQuery) use ($owner) {
                        $packQuery
                            ->where('target_type', 'pack')
                            ->whereHas('pack.salon', function (Builder $salonQuery) use ($owner) {
                                $salonQuery->where('owner_id', $owner->id);
                            });
                    });
            })
            ->get();

        return $records->map(fn (Reservation $reservation) => $this->toReservationResource($reservation, 'owner'))->values();
    }

    private function ownerCanManageReservation(int $userId, Reservation $reservation): bool
    {
        $owner = Owner::query()
            ->where('user_id', $userId)
            ->first();

        if (! $owner) {
            return false;
        }

        if ($reservation->target_type === 'service') {
            return Service::query()
                ->where('id', (int) $reservation->target_id)
                ->whereHas('salon', function (Builder $query) use ($owner) {
                    $query->where('owner_id', $owner->id);
                })
                ->exists();
        }

        if ($reservation->target_type === 'pack') {
            return Pack::query()
                ->where('id', (int) $reservation->target_id)
                ->whereHas('salon', function (Builder $query) use ($owner) {
                    $query->where('owner_id', $owner->id);
                })
                ->exists();
        }

        return false;
    }

    private function getClientReservations(int $clientId)
    {
        $records = $this->reservationsBaseQuery()
            ->where('client_id', $clientId)
            ->get();

        return $records->map(fn (Reservation $reservation) => $this->toReservationResource($reservation, 'client'))->values();
    }

    private function reservationsBaseQuery()
    {
        return Reservation::query()
            ->with([
                'client:id,name,email,phone',
                'service:id,salon_id,name,price,duration',
                'service.salon:id,owner_id,salon_name,city,address',
                'service.salon.owner:id,user_id',
                'service.salon.owner.user:id,name,email,phone',
                'pack:id,salon_id,name,price',
                'pack.salon:id,owner_id,salon_name,city,address',
                'pack.salon.owner:id,user_id',
                'pack.salon.owner.user:id,name,email,phone',
            ])
            ->orderByDesc('date')
            ->orderByDesc('time')
            ->orderByDesc('id');
    }

    private function toReservationResource(Reservation $reservation, string $viewerRole): array
    {
        $service = $reservation->target_type === 'service' ? $reservation->service : null;
        $pack = $reservation->target_type === 'pack' ? $reservation->pack : null;
        $salon = $service?->salon ?? $pack?->salon;
        $ownerUser = $salon?->owner?->user;
        $counterpart = $viewerRole === 'owner' ? $reservation->client : $ownerUser;

        return [
            'id' => $reservation->id,
            'status' => (string) $reservation->status,
            'target_type' => (string) $reservation->target_type,
            'target_id' => (int) $reservation->target_id,
            'target_name' => $service?->name ?? $pack?->name ?? 'Reservation',
            'date' => $this->toDateString($reservation->date),
            'time' => $this->toTimeString($reservation->time),
            'counterpart' => [
                'id' => $counterpart?->id,
                'name' => $counterpart?->name,
                'email' => $counterpart?->email,
                'phone' => $counterpart?->phone,
            ],
            'client' => [
                'id' => $reservation->client?->id,
                'name' => $reservation->client?->name,
                'email' => $reservation->client?->email,
                'phone' => $reservation->client?->phone,
            ],
            'salon' => [
                'id' => $salon?->id,
                'name' => $salon?->salon_name,
                'city' => $salon?->city,
                'address' => $salon?->address,
            ],
            'service' => $service ? [
                'id' => $service->id,
                'name' => $service->name,
                'price' => $service->price,
                'duration' => $service->duration,
            ] : null,
            'pack' => $pack ? [
                'id' => $pack->id,
                'name' => $pack->name,
                'price' => $pack->price,
            ] : null,
            'created_at' => $reservation->created_at?->toIso8601String(),
            'updated_at' => $reservation->updated_at?->toIso8601String(),
        ];
    }

    private function toDateString($value): ?string
    {
        if ($value && is_object($value) && method_exists($value, 'toDateString')) {
            return $value->toDateString();
        }

        $date = trim((string) $value);
        if ($date === '') {
            return null;
        }

        return explode(' ', $date)[0] ?? null;
    }

    private function toTimeString($value): ?string
    {
        $time = trim((string) $value);
        if ($time === '') {
            return null;
        }

        return strlen($time) >= 8 ? substr($time, 0, 8) : $time;
    }

    private function findTargetInSalon(Salon $salon, string $targetType, int $targetId): Service|Pack|null
    {
        if ($targetType === 'service') {
            return Service::query()
                ->where('id', $targetId)
                ->where('salon_id', $salon->id)
                ->first();
        }

        return Pack::query()
            ->where('id', $targetId)
            ->where('salon_id', $salon->id)
            ->first();
    }

    private function isWithinSalonOpeningHours(Salon $salon, Carbon $reservationAt): bool
    {
        $hours = $salon->relationLoaded('openingHours')
            ? $salon->openingHours
            : $salon->openingHours()->get();

        if ($hours->isEmpty()) {
            return true;
        }

        $reservationDayIndex = (int) $reservationAt->dayOfWeek;
        $reservationSeconds =
            ((int) $reservationAt->format('H') * 3600) +
            ((int) $reservationAt->format('i') * 60) +
            (int) $reservationAt->format('s');

        foreach ($hours as $hour) {
            $dayIndex = $this->toDayIndex($hour->day);
            if ($dayIndex === null) {
                continue;
            }

            $openSeconds = $this->timeToSeconds((string) $hour->open_time);
            $closeSeconds = $this->timeToSeconds((string) $hour->close_time);

            if ($openSeconds === null || $closeSeconds === null || $openSeconds === $closeSeconds) {
                continue;
            }

            if ($openSeconds < $closeSeconds) {
                $isSameDaySlot =
                    $dayIndex === $reservationDayIndex &&
                    $reservationSeconds >= $openSeconds &&
                    $reservationSeconds < $closeSeconds;

                if ($isSameDaySlot) {
                    return true;
                }

                continue;
            }

            $isOvernightSlot =
                ($dayIndex === $reservationDayIndex && $reservationSeconds >= $openSeconds) ||
                (($dayIndex + 1) % 7 === $reservationDayIndex && $reservationSeconds < $closeSeconds);

            if ($isOvernightSlot) {
                return true;
            }
        }

        return false;
    }

    private function toDayIndex(?string $day): ?int
    {
        if (! is_string($day) || trim($day) === '') {
            return null;
        }

        $normalized = strtolower(trim($day));
        $normalized = preg_replace('/[^a-z]/', '', $normalized);

        $map = [
            'sunday' => 0,
            'sun' => 0,
            'monday' => 1,
            'mon' => 1,
            'tuesday' => 2,
            'tue' => 2,
            'wednesday' => 3,
            'wed' => 3,
            'thursday' => 4,
            'thu' => 4,
            'friday' => 5,
            'fri' => 5,
            'saturday' => 6,
            'sat' => 6,
        ];

        return $map[$normalized] ?? null;
    }

    private function timeToSeconds(string $time): ?int
    {
        $parts = explode(':', $time);
        if (count($parts) < 2) {
            return null;
        }

        $hour = (int) $parts[0];
        $minute = (int) $parts[1];
        $second = isset($parts[2]) ? (int) $parts[2] : 0;

        if ($hour < 0 || $hour > 23 || $minute < 0 || $minute > 59 || $second < 0 || $second > 59) {
            return null;
        }

        return ($hour * 3600) + ($minute * 60) + $second;
    }
}
