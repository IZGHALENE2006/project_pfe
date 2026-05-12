<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Owner;
use App\Models\Salon;
use App\Models\Reservation;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class Ownere extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(): JsonResponse
    {
        $owners = Owner::query()
            ->with([
                'user:id,name,email,phone,avatar,cover_image,role',
                'salons' => fn ($query) => $query->with([
                    'openingHours',
                    'galleries',
                    'services.reservations.client:id,name,email',
                    'packs.services',
                    'packs.reservations.client:id,name,email',
                ]),
            ])
            ->latest()
            ->get();

        $owners->each(function ($owner) {
            $owner->salons->each(function ($salon) {
                $serviceReservations = $salon->services
                    ->flatMap(function ($service) {
                        return $service->reservations->map(function ($reservation) use ($service) {
                            $reservation->setRelation('service', $service);
                            return $reservation;
                        });
                    });

                $packReservations = $salon->packs
                    ->flatMap(function ($pack) {
                        return $pack->reservations->map(function ($reservation) use ($pack) {
                            $reservation->setRelation('pack', $pack);
                            return $reservation;
                        });
                    });

                $reservations = $serviceReservations
                    ->concat($packReservations)
                    ->sortByDesc(function ($reservation) {
                        $dateValue = is_object($reservation->date) && method_exists($reservation->date, 'toDateString')
                            ? $reservation->date->toDateString()
                            : (string) $reservation->date;
                        $timeValue = (string) ($reservation->time ?? '00:00:00');

                        return $dateValue.' '.$timeValue;
                    })
                    ->values();

                $salon->setRelation('reservations', $reservations);
                $salon->setAttribute('reservations_count', $reservations->count());
            });
        });

        return response()->json([
            'owners' => $owners,
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    public function storeSalon(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user || ! $user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Please verify your email before creating a salon.',
            ], 403);
        }

        $owner = Owner::query()->firstOrCreate(
            ['user_id' => $user->id],
            [
                'about' => null,
                'certificates' => [],
                'image_profile' => null,
            ]
        );

        $validated = $request->validate([
            'phone' => ['nullable', 'string', 'max:30'],
            'salon_name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'address' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'cover_image' => ['nullable', 'string', 'max:2000000'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'is_open' => ['nullable', 'boolean'],
            'opening_hours' => ['nullable', 'array'],
            'opening_hours.*.day' => ['required', 'string', 'max:32'],
            'opening_hours.*.open_time' => ['required', 'date_format:H:i'],
            'opening_hours.*.close_time' => ['required', 'date_format:H:i'],
            'gallery' => ['nullable', 'array'],
            'gallery.*' => ['string', 'max:2000000'],
        ]);

        $userUpdatePayload = [];
        $phone = trim((string) ($validated['phone'] ?? ''));
        if ($phone !== '') {
            $userUpdatePayload['phone'] = $phone;
        }

        if (trim((string) ($user->role ?? '')) !== 'owner') {
            $userUpdatePayload['role'] = 'owner';
        }

        if (! empty($userUpdatePayload)) {
            $user->update($userUpdatePayload);
        }

        $salon = DB::transaction(function () use ($owner, $validated) {
            $salon = new Salon();
            $salon->owner_id = $owner->id;
            $salon->salon_name = $validated['salon_name'];
            $salon->city = $validated['city'];
            $salon->address = $validated['address'];
            $salon->description = $validated['description'] ?? null;
            $salon->is_open = $validated['is_open'] ?? true;
            $salon->latitude = array_key_exists('latitude', $validated) && $validated['latitude'] !== null
                ? (float) $validated['latitude']
                : null;
            $salon->longitude = array_key_exists('longitude', $validated) && $validated['longitude'] !== null
                ? (float) $validated['longitude']
                : null;

            $salon->save();

            if (array_key_exists('cover_image', $validated)) {
                $storedCover = $this->storeImageOrKeepUrl(
                    $validated['cover_image'],
                    'salons/'.$salon->id.'/cover'
                );

                if ($storedCover) {
                    $salon->cover_image = $storedCover;
                    $salon->save();
                }
            }

            if (array_key_exists('opening_hours', $validated)) {
                foreach ($validated['opening_hours'] as $item) {
                    $salon->openingHours()->create([
                        'day' => $item['day'],
                        'open_time' => $item['open_time'],
                        'close_time' => $item['close_time'],
                    ]);
                }
            }

            if (array_key_exists('gallery', $validated)) {
                $galleryImages = collect($validated['gallery'])
                    ->map(fn ($value) => $this->storeImageOrKeepUrl($value, 'salons/'.$salon->id.'/gallery'))
                    ->filter()
                    ->values()
                    ->all();

                foreach ($galleryImages as $image) {
                    $salon->galleries()->create([
                        'image' => $image,
                    ]);
                }
            }

            return $salon;
        });

        return response()->json([
            'message' => 'Salon created successfully.',
            'salon' => $salon->fresh()->load(['openingHours', 'galleries']),
        ], 201);
    }

    public function updateSalonGeneralInfo(Request $request, Salon $salon): JsonResponse
    {
        $user = $request->user();
        $owner = Owner::query()->where('user_id', $user?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to update this salon.',
            ], 403);
        }

        $validated = $request->validate([
            'salon_name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'address' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'cover_image' => ['nullable', 'string', 'max:2000000'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'opening_hours' => ['nullable', 'array'],
            'opening_hours.*.day' => ['required', 'string', 'max:32'],
            'opening_hours.*.open_time' => ['required', 'date_format:H:i'],
            'opening_hours.*.close_time' => ['required', 'date_format:H:i'],
        ]);

        DB::transaction(function () use ($salon, $validated) {
            $salon->salon_name = $validated['salon_name'];
            $salon->city = $validated['city'];
            $salon->address = $validated['address'];
            $salon->description = $validated['description'] ?? null;
            if (array_key_exists('latitude', $validated)) {
                $salon->latitude = $validated['latitude'] !== null
                    ? (float) $validated['latitude']
                    : null;
            }

            if (array_key_exists('longitude', $validated)) {
                $salon->longitude = $validated['longitude'] !== null
                    ? (float) $validated['longitude']
                    : null;
            }

            if (array_key_exists('cover_image', $validated)) {
                $salon->cover_image = $this->storeImageOrKeepUrl(
                    $validated['cover_image'],
                    'salons/'.$salon->id.'/cover'
                );
            }

            $salon->save();

            if (array_key_exists('opening_hours', $validated)) {
                $salon->openingHours()->delete();

                foreach ($validated['opening_hours'] as $item) {
                    $salon->openingHours()->create([
                        'day' => $item['day'],
                        'open_time' => $item['open_time'],
                        'close_time' => $item['close_time'],
                    ]);
                }
            }
        });

        return response()->json([
            'message' => 'Salon general info updated successfully.',
            'salon' => $salon->fresh()->load(['openingHours']),
        ]);
    }

    public function deleteSalon(Request $request, Salon $salon): JsonResponse
    {
        $user = $request->user();
        $owner = Owner::query()->where('user_id', $user?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to delete this salon.',
            ], 403);
        }

        DB::transaction(function () use ($salon) {
            $serviceIds = $salon->services()->pluck('id')->all();
            $packIds = $salon->packs()->pluck('id')->all();

            if (! empty($serviceIds)) {
                Reservation::query()
                    ->where('target_type', 'service')
                    ->whereIn('target_id', $serviceIds)
                    ->delete();
            }

            if (! empty($packIds)) {
                Reservation::query()
                    ->where('target_type', 'pack')
                    ->whereIn('target_id', $packIds)
                    ->delete();
            }

            $salon->delete();
        });

        return response()->json([
            'message' => 'Salon deleted successfully.',
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }

    private function storeImageOrKeepUrl(?string $value, string $directory): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $value = trim($value);

        if ($value === '') {
            return null;
        }

        if (preg_match('/^https?:\/\//i', $value) === 1) {
            return $value;
        }

        if (! str_starts_with($value, 'data:image/')) {
            return null;
        }

        if (preg_match('/^data:image\/([a-zA-Z0-9.+-]+);base64,(.*)$/', $value, $matches) !== 1) {
            return null;
        }

        $extension = strtolower($matches[1]);
        $extension = match ($extension) {
            'jpg', 'jpeg' => 'jpg',
            'png' => 'png',
            'webp' => 'webp',
            'gif' => 'gif',
            default => null,
        };

        if (! $extension) {
            return null;
        }

        $decoded = base64_decode(str_replace(' ', '+', $matches[2]), true);

        if ($decoded === false) {
            return null;
        }

        if (strlen($decoded) > 5 * 1024 * 1024) {
            return null;
        }

        $path = trim($directory, '/').'/'.Str::uuid().'.'.$extension;
        Storage::disk('public')->put($path, $decoded);

        return Storage::url($path);
    }
}
