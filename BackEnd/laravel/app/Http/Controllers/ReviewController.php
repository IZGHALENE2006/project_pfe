<?php

namespace App\Http\Controllers;

use App\Models\Freelancer;
use App\Models\Review;
use App\Models\Salon;
use App\Models\User;
use App\Notifications\ProviderReviewReceivedNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ReviewController extends Controller
{
    public function indexSalon(Salon $salon): JsonResponse
    {
        $reviews = Review::query()
            ->with('client:id,name,avatar')
            ->where('target_type', 'salon')
            ->where('target_id', (int) $salon->id)
            ->latest()
            ->get()
            ->map(fn (Review $review) => $this->toReviewResource($review))
            ->values();

        return response()->json([
            'reviews' => $reviews,
        ]);
    }

    public function indexFreelancer(Freelancer $freelancer): JsonResponse
    {
        $reviews = Review::query()
            ->with('client:id,name,avatar')
            ->where('target_type', 'freelancer')
            ->where('target_id', (int) $freelancer->id)
            ->latest()
            ->get()
            ->map(fn (Review $review) => $this->toReviewResource($review))
            ->values();

        return response()->json([
            'reviews' => $reviews,
        ]);
    }

    public function storeSalon(Request $request, Salon $salon): JsonResponse
    {
        $salon->loadMissing('owner.user:id,name,email');

        $targetName = trim((string) ($salon->salon_name ?? 'Salon')) ?: 'Salon';
        $actionUrl = $salon->owner_id
            ? "/my-profile/salons/edit/{$salon->owner_id}/{$salon->id}"
            : '/my-profile/salons';

        return $this->storeForTarget(
            $request,
            'salon',
            (int) $salon->id,
            $targetName,
            $salon->owner?->user,
            $actionUrl
        );
    }

    public function storeFreelancer(Request $request, Freelancer $freelancer): JsonResponse
    {
        $freelancer->loadMissing('user:id,name,email');

        $targetName = trim((string) ($freelancer->user?->name ?? 'Freelancer')) ?: 'Freelancer';

        return $this->storeForTarget(
            $request,
            'freelancer',
            (int) $freelancer->id,
            $targetName,
            $freelancer->user,
            '/my-profile/profile'
        );
    }

    private function storeForTarget(
        Request $request,
        string $targetType,
        int $targetId,
        string $targetName,
        ?User $providerUser,
        string $actionUrl
    ): JsonResponse
    {
        $user = $request->user();
        $role = strtolower(trim((string) ($user?->role ?? '')));

        if ($role !== 'client') {
            return response()->json([
                'message' => 'Only clients can add reviews.',
            ], 403);
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:4000'],
            'photo' => ['nullable', 'string', 'max:4000000'],
        ]);

        $existingReview = Review::query()
            ->where('client_id', (int) $user->id)
            ->where('target_type', $targetType)
            ->where('target_id', $targetId)
            ->first();

        $photoPath = array_key_exists('photo', $validated)
            ? $this->storeImageOrKeepUrl($validated['photo'] ?? null, 'reviews/photos')
            : ($existingReview?->photo ?? null);

        $review = Review::query()->updateOrCreate(
            [
                'client_id' => (int) $user->id,
                'target_type' => $targetType,
                'target_id' => $targetId,
            ],
            [
                'rating' => (int) $validated['rating'],
                'comment' => $validated['comment'] ?? null,
                'photo' => $photoPath,
            ]
        );

        $review->load('client:id,name,avatar');
        $this->notifyProviderAboutReview(
            $providerUser,
            $user,
            $review,
            (bool) $existingReview,
            $targetType,
            $targetId,
            $targetName,
            $actionUrl
        );

        return response()->json([
            'message' => $existingReview ? 'Review updated successfully.' : 'Review added successfully.',
            'review' => $this->toReviewResource($review),
        ], $existingReview ? 200 : 201);
    }

    private function toReviewResource(Review $review): array
    {
        return [
            'id' => (int) $review->id,
            'target_type' => (string) $review->target_type,
            'target_id' => (int) $review->target_id,
            'rating' => (int) $review->rating,
            'comment' => $review->comment,
            'photo' => $review->photo,
            'client' => [
                'id' => $review->client?->id,
                'name' => $review->client?->name,
                'avatar' => $review->client?->avatar,
            ],
            'created_at' => $review->created_at?->toIso8601String(),
            'created_human' => $review->created_at?->diffForHumans(),
            'updated_at' => $review->updated_at?->toIso8601String(),
        ];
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

    private function notifyProviderAboutReview(
        ?User $providerUser,
        ?User $clientUser,
        Review $review,
        bool $isUpdate,
        string $targetType,
        int $targetId,
        string $targetName,
        string $actionUrl
    ): void
    {
        if (! $providerUser || ! $clientUser) {
            return;
        }

        if ((int) $providerUser->id === (int) $clientUser->id) {
            return;
        }

        $providerUser->notify(new ProviderReviewReceivedNotification([
            'review_id' => $review->id,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'target_name' => $targetName,
            'client_name' => (string) ($clientUser->name ?? 'Client'),
            'rating' => (int) $review->rating,
            'comment' => $review->comment,
            'is_update' => $isUpdate,
            'action_url' => $actionUrl,
        ]));
    }
}
