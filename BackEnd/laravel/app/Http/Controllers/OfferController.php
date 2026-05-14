<?php

namespace App\Http\Controllers;

use App\Models\DemandeOffer;
use App\Models\Offer;
use App\Models\Owner;
use App\Models\Salon;
use App\Notifications\ApplicantOfferDemandeStatusNotification;
use App\Notifications\OwnerOfferDemandeNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class OfferController extends Controller
{
    public function publicIndex(): JsonResponse
    {
        $offers = Offer::query()
            ->where('status', 'open')
            ->whereHas('salon.owner', function ($query) {
                $query
                    ->where('active', true)
                    ->where('approval_status', Owner::APPROVAL_APPROVED);
            })
            ->whereHas('salon', function ($query) {
                $query
                    ->where('active', true)
                    ->where('approval_status', Salon::APPROVAL_APPROVED);
            })
            ->with([
                'salon:id,owner_id,salon_name,city,address,description,cover_image',
            ])
            ->withCount('demandes')
            ->latest()
            ->get();

        return response()->json([
            'offers' => $offers,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => 'Unauthorized.',
            ], 401);
        }

        $offers = Offer::query()
            ->where('owner_id', $user->id)
            ->with([
                'salon:id,owner_id,salon_name,city,address,description,cover_image',
            ])
            ->withCount('demandes')
            ->latest()
            ->get();

        return response()->json([
            'offers' => $offers,
        ]);
    }

    public function show(Request $request, Offer $offer): JsonResponse
    {
        $user = $request->user();

        if (! $user || (int) $offer->owner_id !== (int) $user->id) {
            return response()->json([
                'message' => 'You are not authorized to view this offer.',
            ], 403);
        }

        $offer->loadCount('demandes')
            ->load([
                'salon:id,owner_id,salon_name,city,address,description,cover_image',
                'demandes' => function ($query) {
                    $query->latest()->with([
                        'applicant:id,name,email,phone,avatar',
                    ]);
                },
            ]);

        return response()->json([
            'offer' => $offer,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => 'Unauthorized.',
            ], 401);
        }

        if (! $this->hasApprovedOwnerProfile((int) $user->id)) {
            return response()->json([
                'message' => 'Your owner account is pending approval. You can publish offers after super admin approval.',
            ], 403);
        }

        $validated = $this->validatePayload($request);
        $selectedSalon = $this->findOwnedSalonForUser($user->id, (int) $validated['salon_id']);

        if (! $selectedSalon) {
            return response()->json([
                'message' => 'Please select one of your salons for this offer.',
            ], 422);
        }

        $offer = Offer::query()->create([
            'owner_id' => $user->id,
            'salon_id' => $selectedSalon->id,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'city' => trim((string) ($selectedSalon->city ?? '')),
            'address' => trim((string) ($selectedSalon->address ?? '')) ?: null,
            'contract_type' => $validated['contract_type'] ?? null,
            'salary' => array_key_exists('salary', $validated) && $validated['salary'] !== null
                ? (float) $validated['salary']
                : null,
            'experience' => $validated['experience'] ?? null,
            'skills' => $validated['skills'] ?? [],
            'work_days' => $validated['work_days'] ?? [],
            'work_hours' => $validated['work_hours'] ?? null,
            'status' => $validated['status'] ?? 'open',
        ]);

        return response()->json([
            'message' => 'Offer created successfully.',
            'offer' => $offer->fresh()
                ->load(['salon:id,owner_id,salon_name,city,address,description,cover_image'])
                ->loadCount('demandes'),
        ], 201);
    }

    public function update(Request $request, Offer $offer): JsonResponse
    {
        $user = $request->user();

        if (! $user || (int) $offer->owner_id !== (int) $user->id) {
            return response()->json([
                'message' => 'You are not authorized to update this offer.',
            ], 403);
        }

        if (! $this->hasApprovedOwnerProfile((int) $user->id)) {
            return response()->json([
                'message' => 'Your owner account is pending approval. You can edit offers after super admin approval.',
            ], 403);
        }

        $validated = $this->validatePayload($request);
        $selectedSalon = $this->findOwnedSalonForUser($user->id, (int) $validated['salon_id']);

        if (! $selectedSalon) {
            return response()->json([
                'message' => 'Please select one of your salons for this offer.',
            ], 422);
        }

        $offer->salon_id = $selectedSalon->id;
        $offer->title = $validated['title'];
        $offer->description = $validated['description'] ?? null;
        $offer->city = trim((string) ($selectedSalon->city ?? ''));
        $offer->address = trim((string) ($selectedSalon->address ?? '')) ?: null;
        $offer->contract_type = $validated['contract_type'] ?? null;
        $offer->salary = array_key_exists('salary', $validated) && $validated['salary'] !== null
            ? (float) $validated['salary']
            : null;
        $offer->experience = $validated['experience'] ?? null;
        $offer->skills = $validated['skills'] ?? [];
        $offer->work_days = $validated['work_days'] ?? [];
        $offer->work_hours = $validated['work_hours'] ?? null;
        $offer->status = $validated['status'] ?? $offer->status;
        $offer->save();

        return response()->json([
            'message' => 'Offer updated successfully.',
            'offer' => $offer->fresh()
                ->load(['salon:id,owner_id,salon_name,city,address,description,cover_image'])
                ->loadCount('demandes'),
        ]);
    }

    public function destroy(Request $request, Offer $offer): JsonResponse
    {
        $user = $request->user();

        if (! $user || (int) $offer->owner_id !== (int) $user->id) {
            return response()->json([
                'message' => 'You are not authorized to delete this offer.',
            ], 403);
        }

        $offer->delete();

        return response()->json([
            'message' => 'Offer deleted successfully.',
        ]);
    }

    public function submitDemande(Request $request, Offer $offer): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => 'Unauthorized.',
            ], 401);
        }

        $role = strtolower(trim((string) $user->role));

        if (! in_array($role, ['freelancer', 'client'], true)) {
            return response()->json([
                'message' => 'Only freelancer and client accounts can submit applications.',
            ], 403);
        }

        if (strtolower(trim((string) $offer->status)) === 'closed') {
            return response()->json([
                'message' => 'This offer is closed and cannot receive new applications.',
            ], 422);
        }

        $validated = $request->validate([
            'message' => ['nullable', 'string'],
            'phone' => ['nullable', 'string', 'max:30'],
            'image' => ['nullable', 'string', 'max:2000000'],
        ]);

        $demande = DemandeOffer::query()->firstOrNew([
            'offer_id' => $offer->id,
            'freelancer_id' => $user->id,
        ]);

        if (array_key_exists('message', $validated)) {
            $message = trim((string) ($validated['message'] ?? ''));
            $demande->message = $message !== '' ? $message : null;
        }

        if (array_key_exists('phone', $validated)) {
            $phone = trim((string) ($validated['phone'] ?? ''));
            $demande->phone = $phone !== '' ? $phone : null;
        } elseif (! $demande->exists && is_string($user->phone) && trim($user->phone) !== '') {
            $demande->phone = trim((string) $user->phone);
        }

        if (array_key_exists('image', $validated)) {
            $demande->image = $this->storeImageOrKeepUrl($validated['image'], 'offers/demandes');
        }

        $demande->status = 'pending';
        $demande->save();
        $wasCreated = $demande->wasRecentlyCreated;
        $wasChanged = $demande->wasChanged();
        $freshDemande = $demande->fresh();

        if ($wasCreated || $wasChanged) {
            $this->notifyOwnerAboutDemande(
                $offer,
                $freshDemande ?? $demande,
                $user,
                $wasCreated ? 'submitted' : 'updated'
            );
        }

        return response()->json([
            'message' => $wasCreated
                ? 'Application submitted successfully.'
                : 'Application updated successfully.',
            'demande' => $freshDemande,
            'offer' => $offer->fresh()
                ->load(['salon:id,owner_id,salon_name,city,address,description,cover_image'])
                ->loadCount('demandes'),
        ], $wasCreated ? 201 : 200);
    }

    public function myDemandes(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => 'Unauthorized.',
            ], 401);
        }

        $role = strtolower(trim((string) $user->role));

        if (! in_array($role, ['freelancer', 'client'], true)) {
            return response()->json([
                'message' => 'Only freelancer and client accounts can access applications.',
            ], 403);
        }

        $demandes = DemandeOffer::query()
            ->where('freelancer_id', $user->id)
            ->latest()
            ->with([
                'offer' => function ($query) {
                    $query
                        ->with([
                            'salon:id,owner_id,salon_name,city,address,description,cover_image',
                        ])
                        ->withCount('demandes');
                },
            ])
            ->get();

        return response()->json([
            'demandes' => $demandes,
        ]);
    }

    public function myDemande(Request $request, Offer $offer): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => 'Unauthorized.',
            ], 401);
        }

        $role = strtolower(trim((string) $user->role));

        if (! in_array($role, ['freelancer', 'client'], true)) {
            return response()->json([
                'message' => 'Only freelancer and client accounts can access applications.',
            ], 403);
        }

        $demande = DemandeOffer::query()
            ->where('offer_id', $offer->id)
            ->where('freelancer_id', $user->id)
            ->latest()
            ->first();

        return response()->json([
            'demande' => $demande,
            'can_cancel' => $demande
                ? strtolower(trim((string) $demande->status)) === 'pending'
                : false,
        ]);
    }

    public function cancelMyDemande(Request $request, Offer $offer): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => 'Unauthorized.',
            ], 401);
        }

        $role = strtolower(trim((string) $user->role));

        if (! in_array($role, ['freelancer', 'client'], true)) {
            return response()->json([
                'message' => 'Only freelancer and client accounts can cancel applications.',
            ], 403);
        }

        $demande = DemandeOffer::query()
            ->where('offer_id', $offer->id)
            ->where('freelancer_id', $user->id)
            ->latest()
            ->first();

        if (! $demande) {
            return response()->json([
                'message' => 'No application found for this offer.',
            ], 404);
        }

        if (strtolower(trim((string) $demande->status)) !== 'pending') {
            return response()->json([
                'message' => 'Only pending applications can be cancelled.',
            ], 422);
        }

        $demande->delete();
        $this->notifyOwnerAboutDemande($offer, $demande, $user, 'cancelled');

        return response()->json([
            'message' => 'Application cancelled successfully.',
            'offer' => $offer->fresh()
                ->load(['salon:id,owner_id,salon_name,city,address,description,cover_image'])
                ->loadCount('demandes'),
        ]);
    }

    public function updateDemandeStatus(Request $request, Offer $offer, DemandeOffer $demande): JsonResponse
    {
        $user = $request->user();

        if (! $user || (int) $offer->owner_id !== (int) $user->id) {
            return response()->json([
                'message' => 'You are not authorized to update this application.',
            ], 403);
        }

        if ((int) $demande->offer_id !== (int) $offer->id) {
            return response()->json([
                'message' => 'Application not found for this offer.',
            ], 404);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['accepted', 'rejected'])],
        ]);

        $nextStatus = strtolower(trim((string) $validated['status']));
        $currentStatus = strtolower(trim((string) ($demande->status ?? 'pending')));

        if ($currentStatus === $nextStatus) {
            $offer->loadCount('demandes')
                ->load([
                    'salon:id,owner_id,salon_name,city,address,description,cover_image',
                    'demandes' => function ($query) {
                        $query->latest()->with([
                            'applicant:id,name,email,phone,avatar',
                        ]);
                    },
                ]);

            return response()->json([
                'message' => "Application is already {$nextStatus}.",
                'demande' => $demande->fresh(),
                'offer' => $offer,
            ]);
        }

        $demande->status = $nextStatus;
        $demande->save();
        $demande = $demande->fresh();

        $this->notifyApplicantAboutDemandeStatus($offer, $demande, $user);

        $offer->loadCount('demandes')
            ->load([
                'salon:id,owner_id,salon_name,city,address,description,cover_image',
                'demandes' => function ($query) {
                    $query->latest()->with([
                        'applicant:id,name,email,phone,avatar',
                    ]);
                },
            ]);

        return response()->json([
            'message' => $nextStatus === 'accepted'
                ? 'Application accepted successfully.'
                : 'Application rejected successfully.',
            'demande' => $demande,
            'offer' => $offer,
        ]);
    }

    private function notifyOwnerAboutDemande(Offer $offer, DemandeOffer $demande, $applicantUser, string $event): void
    {
        $offer->loadMissing('owner:id,name,email,role');
        $ownerUser = $offer->owner;

        if (! $ownerUser || ! $applicantUser) {
            return;
        }

        if ((int) $ownerUser->id === (int) $applicantUser->id) {
            return;
        }

        $offerTitle = trim((string) ($offer->title ?? ''));
        if ($offerTitle === '') {
            $offerTitle = 'your offer';
        }

        $status = strtolower(trim((string) ($demande->status ?? '')));
        if ($status === '') {
            $status = 'pending';
        }
        if (strtolower(trim($event)) === 'cancelled') {
            $status = 'cancelled';
        }

        $ownerUser->notify(new OwnerOfferDemandeNotification([
            'event' => $event,
            'offer_id' => $offer->id,
            'demande_id' => $demande->id,
            'offer_title' => $offerTitle,
            'status' => $status,
            'applicant_id' => $applicantUser->id ?? null,
            'applicant_name' => (string) ($applicantUser->name ?? 'Applicant'),
            'applicant_role' => strtolower(trim((string) ($applicantUser->role ?? ''))),
            'action_url' => "/my-profile/offers/{$offer->id}",
        ]));
    }

    private function notifyApplicantAboutDemandeStatus(Offer $offer, DemandeOffer $demande, $ownerUser): void
    {
        $status = strtolower(trim((string) ($demande->status ?? '')));
        if (! in_array($status, ['accepted', 'rejected'], true)) {
            return;
        }

        $demande->loadMissing('applicant:id,name,email,role');
        $applicantUser = $demande->applicant;

        if (! $applicantUser || ! $ownerUser) {
            return;
        }

        if ((int) $applicantUser->id === (int) $ownerUser->id) {
            return;
        }

        $offerTitle = trim((string) ($offer->title ?? ''));
        if ($offerTitle === '') {
            $offerTitle = 'your offer';
        }

        $ownerName = trim((string) ($ownerUser->name ?? 'Owner'));
        if ($ownerName === '') {
            $ownerName = 'Owner';
        }

        $applicantUser->notify(new ApplicantOfferDemandeStatusNotification([
            'offer_id' => $offer->id,
            'demande_id' => $demande->id,
            'offer_title' => $offerTitle,
            'owner_name' => $ownerName,
            'status' => $status,
            'action_url' => '/my-profile/demandes',
        ]));
    }

    private function validatePayload(Request $request): array
    {
        return $request->validate([
            'salon_id' => ['required', 'integer', 'min:1'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'city' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'contract_type' => ['nullable', 'string', 'max:64'],
            'salary' => ['nullable', 'numeric', 'min:0'],
            'experience' => ['nullable', 'string', 'max:255'],
            'skills' => ['nullable', 'array'],
            'skills.*' => ['string', 'max:255'],
            'work_days' => ['nullable', 'array'],
            'work_days.*' => ['string', 'max:32'],
            'work_hours' => ['nullable', 'string', 'max:64'],
            'status' => ['nullable', Rule::in(['open', 'closed'])],
        ]);
    }

    private function findOwnedSalonForUser(int $userId, int $salonId): ?Salon
    {
        if ($userId <= 0 || $salonId <= 0) {
            return null;
        }

        $ownerProfileId = Owner::query()
            ->where('user_id', $userId)
            ->value('id');

        if (! $ownerProfileId) {
            return null;
        }

        return Salon::query()
            ->where('id', $salonId)
            ->where('owner_id', $ownerProfileId)
            ->where('active', true)
            ->where('approval_status', Salon::APPROVAL_APPROVED)
            ->first();
    }

    private function hasApprovedOwnerProfile(int $userId): bool
    {
        if ($userId <= 0) {
            return false;
        }

        return Owner::query()
            ->where('user_id', $userId)
            ->where('active', true)
            ->where('approval_status', Owner::APPROVAL_APPROVED)
            ->exists();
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

