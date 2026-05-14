<?php

namespace App\Http\Controllers;

use App\Models\Owner;
use App\Models\Reservation;
use App\Models\Salon;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class Ownere extends Controller
{
    private const SUPER_ADMIN_EMAILS = [
        'maehdimaehdi195@gmail.com',
    ];

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): JsonResponse
    {
        $authUser = $this->resolveRequestUser($request);
        $isSuperAdmin = $this->isSuperAdminUser($authUser?->email);
        $viewerUserId = $authUser?->id ? (int) $authUser->id : null;
        $isPublicVisibility = strtolower(trim((string) $request->query('visibility', ''))) === 'public';

        $ownersQuery = $this->ownersDataQuery()
            ->latest()
            ->when(! $isSuperAdmin, function (Builder $query) use ($authUser, $isPublicVisibility) {
                $query->where(function (Builder $filterQuery) use ($authUser, $isPublicVisibility) {
                    $filterQuery->where(function (Builder $approvedQuery) {
                        $approvedQuery
                            ->where('active', true)
                            ->where('approval_status', Owner::APPROVAL_APPROVED)
                            ->whereHas('user', function (Builder $userQuery) {
                                $userQuery
                                    ->where('active', true)
                                    ->where('approval_status', User::APPROVAL_APPROVED);
                            });
                    });

                    if (! $isPublicVisibility && $authUser) {
                        $filterQuery->orWhere('user_id', $authUser->id);
                    }
                });
            });

        $owners = $ownersQuery->get();

        $owners->each(function ($owner) use ($isSuperAdmin, $viewerUserId, $isPublicVisibility) {
            $salons = $owner->salons;
            $isOwnProfile = $viewerUserId !== null && (int) $owner->user_id === $viewerUserId;

            if (! $isSuperAdmin && ($isPublicVisibility || ! $isOwnProfile)) {
                $salons = $salons
                    ->filter(fn (Salon $salon) => $this->isSalonApproved($salon))
                    ->values();
            }

            $salons->each(function ($salon) {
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

            $owner->setRelation('salons', $salons->values());
        });

        return response()->json([
            'owners' => $owners,
        ]);
    }

    public function pendingOwners(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $this->isSuperAdminUser($user?->email)) {
            return response()->json([
                'message' => 'Only super admins can view owner approvals.',
            ], 403);
        }

        $owners = $this->ownersDataQuery()
            ->where('approval_status', Owner::APPROVAL_PENDING)
            ->latest()
            ->get();

        return response()->json([
            'owners' => $owners,
        ]);
    }

    public function reviewOwner(Request $request, Owner $owner): JsonResponse
    {
        $user = $request->user();
        if (! $this->isSuperAdminUser($user?->email)) {
            return response()->json([
                'message' => 'Only super admins can review owner profiles.',
            ], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in([Owner::APPROVAL_APPROVED, Owner::APPROVAL_REJECTED])],
            'reason' => ['nullable', 'string', 'max:2000'],
        ]);

        $status = (string) $validated['status'];
        $rejectionReason = trim((string) ($validated['reason'] ?? ''));

        $owner->update([
            'active' => $status === Owner::APPROVAL_APPROVED,
            'approval_status' => $status,
            'reviewed_at' => now(),
            'reviewed_by' => $user?->id,
            'rejection_reason' => $status === Owner::APPROVAL_REJECTED ? ($rejectionReason ?: null) : null,
        ]);

        return response()->json([
            'message' => $status === Owner::APPROVAL_APPROVED
                ? 'Owner approved successfully.'
                : 'Owner rejected successfully.',
            'owner' => $owner->fresh()->load([
                'user:id,name,email,phone,avatar,cover_image,role,active,approval_status,reviewed_at',
                'salons.openingHours',
                'salons.galleries',
                'reviewer:id,name,email',
            ]),
        ]);
    }

    public function superadminSalons(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $this->isSuperAdminUser($user?->email)) {
            return response()->json([
                'message' => 'Only super admins can view salon management data.',
            ], 403);
        }

        $salons = Salon::query()
            ->with([
                'owner:id,user_id',
                'owner.user:id,name,email,phone',
                'reviewer:id,name,email',
            ])
            ->withCount('services')
            ->withCount([
                'reviews as reviews_count' => fn ($query) => $query->where('target_type', 'salon'),
            ])
            ->withAvg([
                'reviews as reviews_avg_rating' => fn ($query) => $query->where('target_type', 'salon'),
            ], 'rating')
            ->latest()
            ->get();

        return response()->json([
            'salons' => $salons,
        ]);
    }

    public function reviewSalon(Request $request, Salon $salon): JsonResponse
    {
        $user = $request->user();
        if (! $this->isSuperAdminUser($user?->email)) {
            return response()->json([
                'message' => 'Only super admins can review salons.',
            ], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in([Salon::APPROVAL_APPROVED, Salon::APPROVAL_REJECTED])],
            'reason' => ['required_if:status,rejected', 'string', 'max:2000'],
        ]);

        $status = (string) $validated['status'];
        $reason = trim((string) ($validated['reason'] ?? ''));

        if ($status === Salon::APPROVAL_REJECTED && $reason === '') {
            return response()->json([
                'message' => 'Le motif du refus est obligatoire.',
            ], 422);
        }

        $salon->update([
            'active' => $status === Salon::APPROVAL_APPROVED,
            'approval_status' => $status,
            'reviewed_at' => now(),
            'reviewed_by' => $user?->id,
            'rejection_reason' => $status === Salon::APPROVAL_REJECTED ? ($reason ?: null) : null,
        ]);

        return response()->json([
            'message' => $status === Salon::APPROVAL_APPROVED
                ? 'Salon approuve avec succes.'
                : 'Salon refuse avec succes.',
            'salon' => $salon->fresh()->load([
                'owner:id,user_id',
                'owner.user:id,name,email,phone',
                'reviewer:id,name,email',
            ]),
        ]);
    }

    public function deleteSalonAsSuperAdmin(Request $request, Salon $salon): JsonResponse
    {
        $user = $request->user();
        if (! $this->isSuperAdminUser($user?->email)) {
            return response()->json([
                'message' => 'Only super admins can delete salons.',
            ], 403);
        }

        DB::transaction(function () use ($salon) {
            $this->deleteSalonWithDependencies($salon);
        });

        return response()->json([
            'message' => 'Salon deleted successfully.',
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
                'active' => false,
                'approval_status' => Owner::APPROVAL_PENDING,
            ]
        );

        if ($owner->approval_status !== Owner::APPROVAL_APPROVED) {
            $owner->forceFill([
                'active' => false,
                'approval_status' => Owner::APPROVAL_PENDING,
                'reviewed_at' => null,
                'reviewed_by' => null,
                'rejection_reason' => null,
            ])->save();
        }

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

        $currentApprovalStatus = strtolower(trim((string) ($user->approval_status ?? '')));
        if ($currentApprovalStatus !== User::APPROVAL_APPROVED) {
            $userUpdatePayload['active'] = false;
            $userUpdatePayload['approval_status'] = User::APPROVAL_PENDING;
            $userUpdatePayload['reviewed_at'] = null;
            $userUpdatePayload['reviewed_by'] = null;
            $userUpdatePayload['rejection_reason'] = null;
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
            $salon->active = false;
            $salon->approval_status = Salon::APPROVAL_PENDING;
            $salon->reviewed_at = null;
            $salon->reviewed_by = null;
            $salon->rejection_reason = null;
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
            'message' => 'Salon created successfully. It is now pending super admin approval.',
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

        if (! $this->isSalonApproved($salon)) {
            return response()->json([
                'message' => 'This salon is pending super admin approval. You can manage it after approval.',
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

            $currentSalonApproval = strtolower(trim((string) ($salon->approval_status ?? '')));
            if ($currentSalonApproval !== Salon::APPROVAL_APPROVED) {
                $salon->active = false;
                $salon->approval_status = Salon::APPROVAL_PENDING;
                $salon->reviewed_at = null;
                $salon->reviewed_by = null;
                $salon->rejection_reason = null;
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
            $this->deleteSalonWithDependencies($salon);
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

    private function isSalonApproved(Salon $salon): bool
    {
        $approvalStatus = strtolower(trim((string) ($salon->approval_status ?? '')));
        if ($approvalStatus !== '') {
            return $approvalStatus === Salon::APPROVAL_APPROVED;
        }

        if (isset($salon->active)) {
            return (bool) $salon->active;
        }

        return true;
    }

    private function deleteSalonWithDependencies(Salon $salon): void
    {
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
    }

    private function ownersDataQuery(): Builder
    {
        return Owner::query()
            ->with([
                'user:id,name,email,phone,avatar,cover_image,role,active,approval_status,reviewed_at',
                'salons' => fn ($query) => $query->with([
                    'openingHours',
                    'galleries',
                    'services.reservations.client:id,name,email',
                    'packs.services',
                    'packs.reservations.client:id,name,email',
                ]),
                'reviewer:id,name,email',
            ]);
    }

    private function resolveRequestUser(Request $request)
    {
        return $request->user() ?: auth('sanctum')->user();
    }

    private function isSuperAdminUser(?string $email): bool
    {
        $normalized = strtolower(trim((string) $email));
        if ($normalized === '') {
            return false;
        }

        return in_array($normalized, self::SUPER_ADMIN_EMAILS, true);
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
