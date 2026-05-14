<?php

namespace App\Http\Controllers;

use App\Models\Freelancer;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class FreelancerController extends Controller
{
    private const SUPER_ADMIN_EMAILS = [
        'maehdimaehdi195@gmail.com',
    ];

    /**
     * Display a listing of freelancer profiles.
     */
    public function index(Request $request): JsonResponse
    {
        $authUser = $request->user() ?: auth('sanctum')->user();
        $isSuperAdmin = $this->isSuperAdminUser($authUser?->email);
        $isPublicVisibility = strtolower(trim((string) $request->query('visibility', ''))) === 'public';

        $freelancers = Freelancer::query()
            ->with([
                'user:id,name,email,phone,avatar,cover_image,role,active,approval_status,reviewed_at',
            ])
            ->when(! $isSuperAdmin, function (Builder $query) use ($authUser, $isPublicVisibility) {
                $query->whereHas('user', function (Builder $userQuery) use ($authUser, $isPublicVisibility) {
                    $userQuery->where(function (Builder $visibilityQuery) use ($authUser, $isPublicVisibility) {
                        $visibilityQuery
                            ->where(function (Builder $approvedQuery) {
                                $approvedQuery
                                    ->where('active', true)
                                    ->where('approval_status', User::APPROVAL_APPROVED);
                            });

                        if (! $isPublicVisibility && $authUser) {
                            $visibilityQuery->orWhere('id', $authUser->id);
                        }
                    });
                });
            })
            ->latest()
            ->get();

        return response()->json([
            'freelancers' => $freelancers,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        $freelancer = Freelancer::query()
            ->firstOrCreate(
                ['user_id' => $user->id],
                [
                    'city' => '',
                    'description' => null,
                    'zones' => [],
                    'experience' => null,
                    'certificates' => [],
                    'image_profile' => null,
                ]
            );

        return response()->json([
            'freelancer' => $freelancer->fresh()->load([
                'user:id,name,email,phone,avatar,cover_image,role,provider,google_id,active,approval_status,reviewed_at',
            ]),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $freelancer = Freelancer::query()
            ->firstOrCreate(
                ['user_id' => $user->id],
                [
                    'city' => '',
                    'description' => null,
                    'zones' => [],
                    'experience' => null,
                    'certificates' => [],
                    'image_profile' => null,
                ]
            );

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'phone' => ['sometimes', 'required', 'string', 'max:30'],
            'city' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'zones' => ['sometimes', 'array'],
            'zones.*' => ['string', 'max:255'],
            'experience' => ['sometimes', 'nullable', 'string'],
            'image_profile' => ['sometimes', 'nullable', 'string', 'max:2000000'],
            'cover_image' => ['sometimes', 'nullable', 'string', 'max:2000000'],
            'certificates' => ['sometimes', 'array'],
            'certificates.*' => ['nullable', 'string', 'max:2000000'],
        ]);

        $isGoogleAccount = (string) ($user->provider ?? '') === 'google' || ! empty($user->google_id);

        if ($isGoogleAccount && array_key_exists('email', $validated)) {
            $nextEmail = strtolower(trim((string) $validated['email']));
            $currentEmail = strtolower(trim((string) $user->email));

            if ($nextEmail !== '' && $nextEmail !== $currentEmail) {
                return response()->json([
                    'message' => 'Google accounts cannot change email from this app.',
                ], 422);
            }
        }

        $userPayload = [];
        if (array_key_exists('name', $validated)) {
            $userPayload['name'] = $validated['name'];
        }
        if (array_key_exists('phone', $validated)) {
            $userPayload['phone'] = $validated['phone'];
        }
        if (! $isGoogleAccount && array_key_exists('email', $validated)) {
            $userPayload['email'] = $validated['email'];
        }
        if (array_key_exists('cover_image', $validated)) {
            $userPayload['cover_image'] = $this->storeImageOrKeepUrl(
                $validated['cover_image'],
                'profiles/covers'
            );
        }

        $currentApprovalStatus = strtolower(trim((string) ($user->approval_status ?? '')));
        if ($currentApprovalStatus !== User::APPROVAL_APPROVED) {
            $userPayload['active'] = false;
            $userPayload['approval_status'] = User::APPROVAL_PENDING;
            $userPayload['reviewed_at'] = null;
            $userPayload['reviewed_by'] = null;
            $userPayload['rejection_reason'] = null;
        }

        if (! empty($userPayload)) {
            $user->update($userPayload);
        }

        $profilePayload = [];
        if (array_key_exists('city', $validated)) {
            $profilePayload['city'] = $validated['city'];
        }
        if (array_key_exists('description', $validated)) {
            $profilePayload['description'] = $validated['description'] ?? null;
        }
        if (array_key_exists('zones', $validated)) {
            $profilePayload['zones'] = $validated['zones'] ?? [];
        }
        if (array_key_exists('experience', $validated)) {
            $profilePayload['experience'] = $validated['experience'] ?? null;
        }
        if (array_key_exists('image_profile', $validated)) {
            $profilePayload['image_profile'] = $this->storeImageOrKeepUrl(
                $validated['image_profile'],
                'profiles/freelancers'
            );
        }
        if (array_key_exists('certificates', $validated)) {
            $certificates = collect($validated['certificates'] ?? [])
                ->map(fn ($value) => $this->storeImageOrKeepUrl($value, 'profiles/freelancers/certificates'))
                ->filter()
                ->values()
                ->all();

            $profilePayload['certificates'] = $certificates;
        }

        if (! empty($profilePayload)) {
            $freelancer->update($profilePayload);
        }

        return response()->json([
            'message' => 'Freelancer profile updated successfully.',
            'freelancer' => $freelancer->fresh()->load([
                'user:id,name,email,phone,avatar,cover_image,role,provider,google_id,active,approval_status,reviewed_at',
            ]),
            'user' => $user->fresh(),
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

    private function isSuperAdminUser(?string $email): bool
    {
        $normalized = strtolower(trim((string) $email));
        if ($normalized === '') {
            return false;
        }

        return in_array($normalized, self::SUPER_ADMIN_EMAILS, true);
    }
}
