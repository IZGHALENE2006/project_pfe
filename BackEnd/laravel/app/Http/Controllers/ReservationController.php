<?php

namespace App\Http\Controllers;

use App\Models\Pack;
use App\Models\Freelancer;
use App\Models\Owner;
use App\Models\Reservation;
use App\Models\Salon;
use App\Models\Service;
use App\Notifications\ClientReservationStatusUpdatedNotification;
use App\Notifications\OwnerReservationCreatedNotification;
use App\Notifications\ProviderReservationCancelledNotification;
use App\Notifications\ReservationQueueTurnReminderNotification;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReservationController extends Controller
{
    private const FREELANCER_TARGET_OFFSET = 1000000000;
    private const SUPER_ADMIN_EMAILS = [
        'maehdimaehdi195@gmail.com',
    ];

    /**
     * @var array<int, Freelancer|null>
     */
    private array $freelancerCache = [];

    public function myReservations(Request $request): JsonResponse
    {
        $user = $request->user();
        $role = $this->resolveReservationRole($user);

        $reservations = match ($role) {
            'superadmin' => $this->getAllReservations(),
            'owner' => $this->getOwnerReservations((int) $user?->id),
            'freelancer' => $this->getFreelancerReservations((int) $user?->id),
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
        $role = $this->resolveReservationRole($user);

        if (! in_array($role, ['owner', 'freelancer', 'client', 'superadmin'], true)) {
            return response()->json([
                'message' => 'Only owners, freelancers, clients, and super admins can update reservation status.',
            ], 403);
        }

        if (! $this->userCanManageReservation($role, (int) $user?->id, $reservation)) {
            return response()->json([
                'message' => 'You are not authorized to update this reservation.',
            ], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['accepted', 'cancelled', 'completed'])],
        ]);

        if ($role === 'client') {
            if ($validated['status'] !== 'cancelled') {
                return response()->json([
                    'message' => 'Clients can only cancel their reservations.',
                ], 422);
            }

            $currentStatus = strtolower(trim((string) ($reservation->status ?? 'pending')));
            if (! in_array($currentStatus, ['pending', 'accepted'], true)) {
                return response()->json([
                    'message' => 'Only pending or confirmed reservations can be cancelled.',
                ], 422);
            }
        }

        if (in_array($role, ['owner', 'freelancer', 'superadmin'], true)) {
            $currentStatus = strtolower(trim((string) ($reservation->status ?? 'pending')));
            if ($currentStatus === 'completed' && $validated['status'] !== 'cancelled') {
                return response()->json([
                    'message' => 'Completed reservations can only be cancelled.',
                ], 422);
            }
        }

        $previousStatus = strtolower(trim((string) ($reservation->status ?? 'pending')));
        $reservation->status = $validated['status'];
        $reservation->save();

        $freshReservation = $this->reservationsBaseQuery()
            ->where('id', $reservation->id)
            ->first() ?? $reservation->fresh();
        $reservationResource = $this->toReservationResource($freshReservation, $role);
        $providerName = data_get($reservationResource, 'salon.name')
            ?? data_get($reservationResource, 'freelancer.name')
            ?? 'Freelancer';

        if ($role !== 'client' && $freshReservation?->client) {
            $freshReservation->client->notify(new ClientReservationStatusUpdatedNotification([
                'reservation_id' => $freshReservation->id,
                'status' => $reservationResource['status'] ?? $validated['status'],
                'salon_name' => $providerName,
                'target_name' => $reservationResource['target_name'] ?? 'Reservation',
                'date' => $reservationResource['date'] ?? '',
                'time' => $reservationResource['time'] ?? '',
            ]));
        }

        if ($role === 'client' && ($reservationResource['status'] ?? $validated['status']) === 'cancelled') {
            $providerUser = $this->resolveProviderUser($freshReservation);
            $clientUser = $freshReservation?->client;
            if ($providerUser && $clientUser && (int) $providerUser->id !== (int) $clientUser->id) {
                $providerUser->notify(new ProviderReservationCancelledNotification([
                    'reservation_id' => $freshReservation->id,
                    'status' => 'cancelled',
                    'provider_name' => $providerName,
                    'target_name' => $reservationResource['target_name'] ?? 'Reservation',
                    'client_name' => $clientUser->name ?? 'Client',
                    'date' => $reservationResource['date'] ?? '',
                    'time' => $reservationResource['time'] ?? '',
                ]));
            }
        }

        $this->notifyClientWhenTurnIsClose($freshReservation, $previousStatus);

        return response()->json([
            'message' => 'Reservation status updated successfully.',
            'reservation' => $reservationResource,
        ]);
    }

    public function store(Request $request, Salon $salon): JsonResponse
    {
        if (! $this->isSalonBookable($salon)) {
            return response()->json([
                'message' => 'This salon is not available for booking yet.',
            ], 422);
        }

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

        $isSlotTaken = $this->salonSlotReservationsQuery((int) $salon->id, $reservationDate, $reservationTime)
            ->whereIn('status', ['pending', 'accepted'])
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

    public function storeFreelancer(Request $request, Freelancer $freelancer): JsonResponse
    {
        $validated = $request->validate([
            'date' => ['required', 'date'],
            'time' => ['nullable', 'date_format:H:i'],
        ]);

        $timezone = config('app.salon_business_timezone', 'Africa/Casablanca');
        $reservationAt = array_key_exists('time', $validated) && $validated['time']
            ? Carbon::createFromFormat(
                'Y-m-d H:i',
                Carbon::parse($validated['date'], $timezone)->format('Y-m-d').' '.$validated['time'],
                $timezone
            )->seconds(0)
            : Carbon::parse($validated['date'], $timezone)->seconds(0);

        $reservationDate = $reservationAt->format('Y-m-d');
        $reservationTime = $reservationAt->format('H:i:s');

        if ($reservationAt->lt(Carbon::now($timezone))) {
            return response()->json([
                'message' => 'Reservation date/time must be in the future.',
            ], 422);
        }

        $encodedFreelancerTargetId = $this->encodeFreelancerTargetId((int) $freelancer->id);

        $isSlotTaken = Reservation::query()
            ->where('target_type', 'pack')
            ->where('target_id', $encodedFreelancerTargetId)
            ->whereDate('date', $reservationDate)
            ->where('time', $reservationTime)
            ->whereIn('status', ['pending', 'accepted'])
            ->exists();

        if ($isSlotTaken) {
            return response()->json([
                'message' => 'This slot is already reserved. Please choose another time.',
            ], 422);
        }

        $reservation = Reservation::query()->create([
            'client_id' => (int) $request->user()->id,
            'target_type' => 'pack',
            'target_id' => $encodedFreelancerTargetId,
            'date' => $reservationDate,
            'time' => $reservationTime,
            'status' => 'pending',
        ]);

        $freelancer->loadMissing('user:id,name,email,phone');
        $freelancerUser = $freelancer->user;
        $clientUser = $request->user();
        if ($freelancerUser && $clientUser && (int) $freelancerUser->id !== (int) $clientUser->id) {
            $freelancerDisplayName = trim((string) ($freelancerUser->name ?? 'Freelancer')) ?: 'Freelancer';
            $freelancerUser->notify(new OwnerReservationCreatedNotification([
                'reservation_id' => $reservation->id,
                'status' => 'pending',
                'salon_name' => $freelancerDisplayName,
                'target_name' => 'Freelancer Appointment',
                'client_name' => (string) ($clientUser->name ?? 'Client'),
                'date' => $reservationDate,
                'time' => substr($reservationTime, 0, 5),
            ]));
        }

        $freshReservation = $this->reservationsBaseQuery()
            ->where('id', $reservation->id)
            ->first() ?? $reservation->fresh();

        return response()->json([
            'message' => 'Reservation created successfully.',
            'reservation' => $this->toReservationResource($freshReservation, 'client'),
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
            ->where('status', '!=', 'cancelled')
            ->get();

        return $records->map(fn (Reservation $reservation) => $this->toReservationResource($reservation, 'owner'))->values();
    }

    private function getFreelancerReservations(int $userId)
    {
        $freelancer = Freelancer::query()
            ->where('user_id', $userId)
            ->first();

        if (! $freelancer) {
            return collect();
        }

        $records = $this->reservationsBaseQuery()
            ->where('target_type', 'pack')
            ->where('target_id', $this->encodeFreelancerTargetId((int) $freelancer->id))
            ->get();

        return $records->map(fn (Reservation $reservation) => $this->toReservationResource($reservation, 'freelancer'))->values();
    }

    private function getAllReservations()
    {
        $records = $this->reservationsBaseQuery()->get();

        return $records->map(fn (Reservation $reservation) => $this->toReservationResource($reservation, 'superadmin'))->values();
    }

    private function userCanManageReservation(string $role, int $userId, Reservation $reservation): bool
    {
        if ($role === 'superadmin') {
            return true;
        }

        if ($role === 'owner') {
            return $this->ownerCanManageReservation($userId, $reservation);
        }

        if ($role === 'freelancer') {
            return $this->freelancerCanManageReservation($userId, $reservation);
        }

        if ($role === 'client') {
            return $this->clientCanManageReservation($userId, $reservation);
        }

        return false;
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

    private function freelancerCanManageReservation(int $userId, Reservation $reservation): bool
    {
        if (! $this->isFreelancerReservation($reservation)) {
            return false;
        }

        $freelancer = Freelancer::query()
            ->where('user_id', $userId)
            ->first();

        if (! $freelancer) {
            return false;
        }

        $reservationFreelancerId = $this->decodeFreelancerTargetId((int) $reservation->target_id);

        return $reservationFreelancerId !== null && $reservationFreelancerId === (int) $freelancer->id;
    }

    private function clientCanManageReservation(int $userId, Reservation $reservation): bool
    {
        return (int) $reservation->client_id === $userId;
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
                'client:id,name,email,phone,avatar',
                'service:id,salon_id,name,price,duration',
                'service.salon:id,owner_id,salon_name,city,address',
                'service.salon.owner:id,user_id,image_profile',
                'service.salon.owner.user:id,name,email,phone,avatar',
                'pack:id,salon_id,name,price',
                'pack.salon:id,owner_id,salon_name,city,address',
                'pack.salon.owner:id,user_id,image_profile',
                'pack.salon.owner.user:id,name,email,phone,avatar',
            ])
            ->orderByDesc('date')
            ->orderByDesc('time')
            ->orderByDesc('id');
    }

    private function toReservationResource(Reservation $reservation, string $viewerRole): array
    {
        $isFreelancerReservation = $this->isFreelancerReservation($reservation);
        $service = ! $isFreelancerReservation && $reservation->target_type === 'service' ? $reservation->service : null;
        $pack = ! $isFreelancerReservation && $reservation->target_type === 'pack' ? $reservation->pack : null;
        $freelancer = $isFreelancerReservation
            ? $this->findFreelancerByEncodedTargetId((int) $reservation->target_id)
            : null;
        $freelancerUser = $freelancer?->user;
        $salon = $service?->salon ?? $pack?->salon;
        $ownerUser = $salon?->owner?->user;
        $counterpart = in_array($viewerRole, ['owner', 'freelancer', 'superadmin'], true)
            ? $reservation->client
            : ($isFreelancerReservation ? $freelancerUser : $ownerUser);
        $counterpartAvatar = in_array($viewerRole, ['owner', 'freelancer', 'superadmin'], true)
            ? ($reservation->client?->avatar ?? null)
            : ($isFreelancerReservation
                ? ($freelancer?->image_profile ?: $freelancerUser?->avatar)
                : ($salon?->owner?->image_profile ?: $ownerUser?->avatar));
        $targetName = $service?->name ?? $pack?->name ?? $freelancerUser?->name ?? 'Reservation';
        $resourceTargetType = $isFreelancerReservation ? 'freelancer' : (string) $reservation->target_type;
        $resourceTargetId = $isFreelancerReservation
            ? ($this->decodeFreelancerTargetId((int) $reservation->target_id) ?? 0)
            : (int) $reservation->target_id;

        return [
            'id' => $reservation->id,
            'status' => (string) $reservation->status,
            'target_type' => $resourceTargetType,
            'target_id' => $resourceTargetId,
            'target_name' => $targetName,
            'date' => $this->toDateString($reservation->date),
            'time' => $this->toTimeString($reservation->time),
            'counterpart' => [
                'id' => $counterpart?->id,
                'name' => $counterpart?->name,
                'email' => $counterpart?->email,
                'phone' => $counterpart?->phone,
                'avatar' => $counterpartAvatar,
            ],
            'client' => [
                'id' => $reservation->client?->id,
                'name' => $reservation->client?->name,
                'email' => $reservation->client?->email,
                'phone' => $reservation->client?->phone,
                'avatar' => $reservation->client?->avatar,
            ],
            'salon' => [
                'id' => $salon?->id,
                'name' => $salon?->salon_name,
                'city' => $salon?->city,
                'address' => $salon?->address,
            ],
            'freelancer' => $freelancer ? [
                'id' => $freelancer->id,
                'name' => $freelancerUser?->name,
                'email' => $freelancerUser?->email,
                'phone' => $freelancerUser?->phone,
                'avatar' => $freelancerUser?->avatar,
                'image_profile' => $freelancer->image_profile,
                'city' => $freelancer->city,
                'description' => $freelancer->description,
            ] : null,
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

    private function encodeFreelancerTargetId(int $freelancerId): int
    {
        return self::FREELANCER_TARGET_OFFSET + max($freelancerId, 0);
    }

    private function decodeFreelancerTargetId(int $targetId): ?int
    {
        if ($targetId <= self::FREELANCER_TARGET_OFFSET) {
            return null;
        }

        $freelancerId = $targetId - self::FREELANCER_TARGET_OFFSET;

        return $freelancerId > 0 ? $freelancerId : null;
    }

    private function isFreelancerReservation(Reservation $reservation): bool
    {
        if ((string) $reservation->target_type !== 'pack') {
            return false;
        }

        return $this->decodeFreelancerTargetId((int) $reservation->target_id) !== null;
    }

    private function findFreelancerByEncodedTargetId(int $targetId): ?Freelancer
    {
        $freelancerId = $this->decodeFreelancerTargetId($targetId);
        if ($freelancerId === null) {
            return null;
        }

        return $this->getFreelancerById($freelancerId);
    }

    private function getFreelancerById(int $freelancerId): ?Freelancer
    {
        if (array_key_exists($freelancerId, $this->freelancerCache)) {
            return $this->freelancerCache[$freelancerId];
        }

        $freelancer = Freelancer::query()
            ->with('user:id,name,email,phone,avatar')
            ->where('id', $freelancerId)
            ->first();

        $this->freelancerCache[$freelancerId] = $freelancer;

        return $freelancer;
    }

    private function resolveProviderUser(?Reservation $reservation)
    {
        if (! $reservation) {
            return null;
        }

        if ($this->isFreelancerReservation($reservation)) {
            $freelancer = $this->findFreelancerByEncodedTargetId((int) $reservation->target_id);
            return $freelancer?->user;
        }

        $service = (string) $reservation->target_type === 'service' ? $reservation->service : null;
        $pack = (string) $reservation->target_type === 'pack' ? $reservation->pack : null;
        $salon = $service?->salon ?? $pack?->salon;

        return $salon?->owner?->user;
    }

    private function notifyClientWhenTurnIsClose(?Reservation $updatedReservation, string $previousStatus): void
    {
        if (! $updatedReservation) {
            return;
        }

        $currentStatus = strtolower(trim((string) ($updatedReservation->status ?? 'pending')));
        if (! $this->isQueueActiveStatus($previousStatus) || $this->isQueueActiveStatus($currentStatus)) {
            return;
        }

        $updatedTime = $this->toTimeString($updatedReservation->time);
        $nextClients = $this->sameQueueActiveReservationsQuery($updatedReservation)
            ->with('client:id,name,email')
            ->orderBy('time')
            ->orderBy('id')
            ->get();

        if ($nextClients->count() < 2) {
            return;
        }

        /** @var Reservation|null $candidate */
        $candidate = $nextClients->values()->get(1);
        $candidateClient = $candidate?->client;
        if (! $candidate || ! $candidateClient) {
            return;
        }

        $candidateTime = $this->toTimeString($candidate->time);
        if ($updatedTime && $candidateTime && strcmp($candidateTime, $updatedTime) <= 0) {
            return;
        }

        $candidateFull = $this->reservationsBaseQuery()
            ->where('id', $candidate->id)
            ->first() ?? $candidate;
        $candidateResource = $this->toReservationResource($candidateFull, 'client');
        $providerName = data_get($candidateResource, 'salon.name')
            ?? data_get($candidateResource, 'freelancer.name')
            ?? 'Provider';

        $candidateClient->notify(new ReservationQueueTurnReminderNotification([
            'reservation_id' => $candidate->id,
            'salon_name' => $providerName,
            'target_name' => $candidateResource['target_name'] ?? 'Reservation',
            'date' => $candidateResource['date'] ?? '',
            'time' => $candidateResource['time'] ?? '',
            'remaining_before_turn' => 1,
        ]));
    }

    private function isQueueActiveStatus(?string $status): bool
    {
        $normalized = strtolower(trim((string) $status));

        return in_array($normalized, ['pending', 'accepted'], true);
    }

    private function sameQueueActiveReservationsQuery(Reservation $reservation)
    {
        $date = $this->toDateString($reservation->date);
        if (! $date) {
            return Reservation::query()->whereRaw('1 = 0');
        }

        if ($this->isFreelancerReservation($reservation)) {
            return Reservation::query()
                ->where('target_type', 'pack')
                ->where('target_id', (int) $reservation->target_id)
                ->whereDate('date', $date)
                ->whereIn('status', ['pending', 'accepted']);
        }

        $salonId = $this->resolveSalonIdForReservation($reservation);
        if ($salonId === null) {
            return Reservation::query()->whereRaw('1 = 0');
        }

        return $this->salonDateReservationsQuery($salonId, $date)
            ->whereIn('status', ['pending', 'accepted']);
    }

    private function resolveSalonIdForReservation(Reservation $reservation): ?int
    {
        $targetType = strtolower(trim((string) $reservation->target_type));

        if ($targetType === 'service') {
            $service = $reservation->relationLoaded('service')
                ? $reservation->service
                : Service::query()
                    ->select(['id', 'salon_id'])
                    ->where('id', (int) $reservation->target_id)
                    ->first();

            return $service?->salon_id ? (int) $service->salon_id : null;
        }

        if ($targetType === 'pack') {
            $pack = $reservation->relationLoaded('pack')
                ? $reservation->pack
                : Pack::query()
                    ->select(['id', 'salon_id'])
                    ->where('id', (int) $reservation->target_id)
                    ->first();

            return $pack?->salon_id ? (int) $pack->salon_id : null;
        }

        return null;
    }

    private function salonSlotReservationsQuery(int $salonId, string $reservationDate, string $reservationTime)
    {
        return $this->salonDateReservationsQuery($salonId, $reservationDate)
            ->where('time', $reservationTime);
    }

    private function salonDateReservationsQuery(int $salonId, string $reservationDate)
    {
        return Reservation::query()
            ->whereDate('date', $reservationDate)
            ->where(function (Builder $query) use ($salonId) {
                $query
                    ->where(function (Builder $serviceQuery) use ($salonId) {
                        $serviceQuery
                            ->where('target_type', 'service')
                            ->whereIn(
                                'target_id',
                                Service::query()
                                    ->where('salon_id', $salonId)
                                    ->select('id')
                            );
                    })
                    ->orWhere(function (Builder $packQuery) use ($salonId) {
                        $packQuery
                            ->where('target_type', 'pack')
                            ->whereIn(
                                'target_id',
                                Pack::query()
                                    ->where('salon_id', $salonId)
                                    ->select('id')
                            );
                    });
            });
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

    private function resolveReservationRole($user): string
    {
        if (! $user) {
            return 'client';
        }

        if ($this->isSuperAdminEmail((string) ($user->email ?? ''))) {
            return 'superadmin';
        }

        $role = strtolower(trim((string) ($user->role ?? 'client')));

        return in_array($role, ['owner', 'freelancer', 'client'], true) ? $role : 'client';
    }

    private function isSuperAdminEmail(string $email): bool
    {
        $normalized = strtolower(trim($email));

        return $normalized !== '' && in_array($normalized, self::SUPER_ADMIN_EMAILS, true);
    }

    private function isSalonBookable(Salon $salon): bool
    {
        $approvalStatus = strtolower(trim((string) ($salon->approval_status ?? '')));
        if ($approvalStatus !== '') {
            return $approvalStatus === Salon::APPROVAL_APPROVED && (bool) $salon->active;
        }

        if (isset($salon->active)) {
            return (bool) $salon->active;
        }

        return true;
    }
}
