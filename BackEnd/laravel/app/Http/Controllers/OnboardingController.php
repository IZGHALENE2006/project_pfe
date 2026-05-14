<?php

namespace App\Http\Controllers;

use App\Models\Freelancer;
use App\Models\Owner;
use App\Models\Salon;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class OnboardingController extends Controller
{
    public function upsertFreelancer(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'city' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'cover_image' => ['nullable', 'string', 'max:2000000'],
            'description' => ['nullable', 'string'],
            'zones' => ['nullable', 'array'],
            'zones.*' => ['string', 'max:255'],
            'experience' => ['nullable', 'string'],
            'certificates' => ['nullable', 'array'],
            'certificates.*' => ['string', 'max:255'],
            'image_profile' => ['nullable', 'string', 'max:2000000'],
        ]);

        $user = $request->user();

        if (! $user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Please verify your email before completing onboarding.',
            ], 403);
        }

        $coverImage = array_key_exists('cover_image', $validated)
            ? $this->storeImageOrKeepUrl($validated['cover_image'], 'profiles/covers')
            : null;

        $userUpdatePayload = [
            'role' => 'freelancer',
            'phone' => $validated['phone'],
        ];

        $currentApprovalStatus = strtolower(trim((string) ($user->approval_status ?? '')));
        if ($currentApprovalStatus !== User::APPROVAL_APPROVED) {
            $userUpdatePayload['active'] = false;
            $userUpdatePayload['approval_status'] = User::APPROVAL_PENDING;
            $userUpdatePayload['reviewed_at'] = null;
            $userUpdatePayload['reviewed_by'] = null;
            $userUpdatePayload['rejection_reason'] = null;
        }

        if (array_key_exists('cover_image', $validated)) {
            $userUpdatePayload['cover_image'] = $coverImage;
        }

        $user->update($userUpdatePayload);

        $profileImage = $this->storeImageOrKeepUrl(
            $validated['image_profile'] ?? null,
            'profiles/freelancers'
        );

        $profile = Freelancer::updateOrCreate(
            ['user_id' => $user->id],
            [
                'city' => $validated['city'],
                'description' => $validated['description'] ?? null,
                'zones' => $validated['zones'] ?? [],
                'experience' => $validated['experience'] ?? null,
                'certificates' => $validated['certificates'] ?? [],
                'image_profile' => $profileImage,
            ]
        );

        return response()->json([
            'message' => 'Freelancer onboarding saved successfully.',
            'user' => $user->fresh(),
            'profile' => $profile->fresh(),
        ]);
    }

    public function upsertOwner(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
            'cover_image' => ['nullable', 'string', 'max:2000000'],
            'about' => ['nullable', 'string'],
            'certificates' => ['nullable', 'array'],
            'certificates.*' => ['string', 'max:255'],
            'image_profile' => ['nullable', 'string', 'max:2000000'],
            'salon' => ['required', 'array'],
            'salon.salon_name' => ['required', 'string', 'max:255'],
            'salon.city' => ['required', 'string', 'max:255'],
            'salon.address' => ['required', 'string', 'max:255'],
            'salon.description' => ['nullable', 'string'],
            'salon.cover_image' => ['nullable', 'string', 'max:2000000'],
            'salon.latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'salon.longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'salon.is_open' => ['nullable', 'boolean'],
            'salon.opening_hours' => ['nullable', 'array'],
            'salon.opening_hours.*.day' => ['required', 'string', 'max:32'],
            'salon.opening_hours.*.open_time' => ['required', 'date_format:H:i'],
            'salon.opening_hours.*.close_time' => ['required', 'date_format:H:i'],
            'salon.gallery' => ['nullable', 'array'],
            'salon.gallery.*' => ['string', 'max:2000000'],
        ]);

        $user = $request->user();

        if (! $user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Please verify your email before completing onboarding.',
            ], 403);
        }

        $coverImage = array_key_exists('cover_image', $validated)
            ? $this->storeImageOrKeepUrl($validated['cover_image'], 'profiles/covers')
            : null;

        $userUpdatePayload = [
            'role' => 'owner',
            'phone' => $validated['phone'],
        ];

        $currentApprovalStatus = strtolower(trim((string) ($user->approval_status ?? '')));
        if ($currentApprovalStatus !== User::APPROVAL_APPROVED) {
            $userUpdatePayload['active'] = false;
            $userUpdatePayload['approval_status'] = User::APPROVAL_PENDING;
            $userUpdatePayload['reviewed_at'] = null;
            $userUpdatePayload['reviewed_by'] = null;
            $userUpdatePayload['rejection_reason'] = null;
        }

        if (array_key_exists('cover_image', $validated)) {
            $userUpdatePayload['cover_image'] = $coverImage;
        }

        $user->update($userUpdatePayload);

        $profileImage = $this->storeImageOrKeepUrl(
            $validated['image_profile'] ?? null,
            'profiles/owners'
        );

        $existingOwner = Owner::query()
            ->where('user_id', $user->id)
            ->first();

        $ownerPayload = [
            'about' => $validated['about'] ?? null,
            'certificates' => $validated['certificates'] ?? [],
            'image_profile' => $profileImage,
        ];

        $shouldResetApproval = ! $existingOwner || $existingOwner->approval_status !== Owner::APPROVAL_APPROVED;

        if ($shouldResetApproval) {
            $ownerPayload = array_merge($ownerPayload, [
                'active' => false,
                'approval_status' => Owner::APPROVAL_PENDING,
                'reviewed_at' => null,
                'reviewed_by' => null,
                'rejection_reason' => null,
            ]);
        }

        $owner = Owner::updateOrCreate(
            ['user_id' => $user->id],
            $ownerPayload
        );

        $salonPayload = $validated['salon'];

        $salon = $owner->salons()->first();

        if (! $salon) {
            $salon = new Salon();
            $salon->owner_id = $owner->id;
        }

        $salon->salon_name = $salonPayload['salon_name'];
        $salon->city = $salonPayload['city'];
        $salon->address = $salonPayload['address'];
        $salon->description = $salonPayload['description'] ?? null;
        $salon->latitude = array_key_exists('latitude', $salonPayload) && $salonPayload['latitude'] !== null
            ? (float) $salonPayload['latitude']
            : null;
        $salon->longitude = array_key_exists('longitude', $salonPayload) && $salonPayload['longitude'] !== null
            ? (float) $salonPayload['longitude']
            : null;
        $salon->is_open = $salonPayload['is_open'] ?? true;
        $salon->save();

        if (array_key_exists('cover_image', $salonPayload)) {
            $salon->cover_image = $this->storeImageOrKeepUrl(
                $salonPayload['cover_image'],
                'salons/'.$salon->id.'/cover'
            );
            $salon->save();
        }

        $openingHours = $salonPayload['opening_hours'] ?? [];
        $salon->openingHours()->delete();
        foreach ($openingHours as $item) {
            $salon->openingHours()->create([
                'day' => $item['day'],
                'open_time' => $item['open_time'],
                'close_time' => $item['close_time'],
            ]);
        }

        $galleryImages = collect($salonPayload['gallery'] ?? [])
            ->map(fn ($value) => $this->storeImageOrKeepUrl($value, 'salons/'.$salon->id.'/gallery'))
            ->filter()
            ->values()
            ->all();

        $salon->galleries()->delete();
        foreach ($galleryImages as $image) {
            $salon->galleries()->create([
                'image' => $image,
            ]);
        }

        return response()->json([
            'message' => $shouldResetApproval
                ? 'Owner onboarding saved successfully. Your profile is pending super admin approval.'
                : 'Owner onboarding saved successfully.',
            'user' => $user->fresh(),
            'owner' => $owner->fresh(),
            'salon' => $salon->fresh()->load(['openingHours', 'galleries']),
        ]);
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
