<?php

namespace App\Http\Controllers;

use App\Models\Owner;
use App\Models\User;
use App\Notifications\UserApprovalStatusNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UserApprovalController extends Controller
{
    private const SUPER_ADMIN_EMAILS = [
        'maehdimaehdi195@gmail.com',
    ];

    public function pendingUsers(Request $request): JsonResponse
    {
        $authUser = $request->user();
        if (! $this->isSuperAdminUser($authUser?->email)) {
            return response()->json([
                'message' => 'Seul le super administrateur peut consulter les validations en attente.',
            ], 403);
        }

        $users = User::query()
            ->where('approval_status', User::APPROVAL_PENDING)
            ->whereIn('role', ['owner', 'freelancer'])
            ->with([
                'owner.salons.openingHours',
                'owner.salons.galleries',
                'freelancer',
                'reviewer:id,name,email',
            ])
            ->latest()
            ->get();

        return response()->json([
            'users' => $users,
        ]);
    }

    public function reviewUser(Request $request, User $user): JsonResponse
    {
        $reviewer = $request->user();
        if (! $this->isSuperAdminUser($reviewer?->email)) {
            return response()->json([
                'message' => 'Seul le super administrateur peut valider les comptes.',
            ], 403);
        }

        if ($this->isSuperAdminUser($user->email)) {
            return response()->json([
                'message' => 'Le compte super administrateur ne peut pas etre traite depuis ce point d\'acces.',
            ], 422);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in([User::APPROVAL_APPROVED, User::APPROVAL_REJECTED])],
            'reason' => ['required_if:status,rejected', 'string', 'max:2000'],
        ]);

        $status = (string) $validated['status'];
        $reason = trim((string) ($validated['reason'] ?? ''));

        if ($status === User::APPROVAL_REJECTED && $reason === '') {
            return response()->json([
                'message' => 'Le motif du refus est obligatoire.',
            ], 422);
        }

        $user->update([
            'active' => $status === User::APPROVAL_APPROVED,
            'approval_status' => $status,
            'reviewed_at' => now(),
            'reviewed_by' => $reviewer?->id,
            'rejection_reason' => $status === User::APPROVAL_REJECTED ? ($reason ?: null) : null,
        ]);

        $owner = $user->owner;
        if ($owner) {
            $owner->update([
                'active' => $status === User::APPROVAL_APPROVED,
                'approval_status' => $status === User::APPROVAL_APPROVED
                    ? Owner::APPROVAL_APPROVED
                    : Owner::APPROVAL_REJECTED,
                'reviewed_at' => now(),
                'reviewed_by' => $reviewer?->id,
                'rejection_reason' => $status === User::APPROVAL_REJECTED ? ($reason ?: null) : null,
            ]);
        }

        $normalizedRole = strtolower(trim((string) ($user->role ?? '')));
        $isProvider = in_array($normalizedRole, ['owner', 'freelancer'], true);
        $actionUrl = $status === User::APPROVAL_APPROVED
            ? '/my-profile'
            : ($isProvider ? '/barber-choix' : '/');

        $user->notify(new UserApprovalStatusNotification([
            'status' => $status,
            'reason' => $reason,
            'action_url' => $actionUrl,
        ]));

        return response()->json([
            'message' => $status === User::APPROVAL_APPROVED
                ? 'Compte approuve avec succes.'
                : 'Compte refuse avec succes.',
            'user' => $user->fresh()->load([
                'owner.salons.openingHours',
                'owner.salons.galleries',
                'freelancer',
                'reviewer:id,name,email',
            ]),
        ]);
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
