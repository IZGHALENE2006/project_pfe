<?php

namespace App\Http\Controllers;

use App\Models\Freelancer;
use App\Models\Owner;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    private const SUPER_ADMIN_EMAILS = [
        'maehdimaehdi195@gmail.com',
    ];

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(6)],
            'role' => ['nullable', 'in:client,owner,freelancer'],
        ]);

        $selectedRole = $validated['role'] ?? null;
        $approvalPayload = $this->approvalPayloadForRegistration((string) $validated['email'], $selectedRole);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => $selectedRole,
            ...$approvalPayload,
        ]);

        event(new Registered($user));

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user,
            'email_verified' => (bool) $user->hasVerifiedEmail(),
            'message' => 'Registration successful. Verification link sent to your email.',
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid credentials.',
            ], 401);
        }

        if (! $user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Please verify your email first. Check your inbox for the verification link.',
                'email_verified' => false,
            ], 403);
        }

        $user = $this->syncRoleFromProfile($user);
        $user = $this->syncUserApprovalStatus($user);
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user->fresh(),
            'email_verified' => true,
        ]);
    }

    public function googleLogin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
        ]);

        $googlePayload = $this->getGooglePayloadFromToken($validated['token']);

        if (isset($googlePayload['error'])) {
            return response()->json([
                'message' => $googlePayload['error'],
            ], $googlePayload['status']);
        }

        $googleId = $googlePayload['sub'] ?? null;
        $email = $googlePayload['email'] ?? null;
        $name = $googlePayload['name'] ?? Str::before((string) $email, '@');
        $avatar = $googlePayload['picture'] ?? null;
        $isEmailVerified = filter_var($googlePayload['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if (! $googleId || ! $email) {
            return response()->json([
                'message' => 'Google account data is incomplete. Please try another account.',
            ], 422);
        }

        $user = User::where('google_id', $googleId)->first();

        if (! $user) {
            $user = User::where('email', $email)->first();
        }

        if ($user) {
            if ($user->google_id && $user->google_id !== $googleId) {
                return response()->json([
                    'message' => 'This email is already linked to another Google account.',
                ], 409);
            }

            $user->fill([
                'google_id' => $googleId,
                'provider' => 'google',
                'avatar' => $avatar ?: $user->avatar,
                'name' => blank($user->name) ? $name : $user->name,
            ]);

            if ($isEmailVerified && ! $user->hasVerifiedEmail()) {
                $user->email_verified_at = now();
            }

            if ($user->isDirty()) {
                $user->save();
            }
        } else {
            $approvalPayload = $this->approvalPayloadForRegistration((string) $email, null);
            $user = User::create([
                'name' => $name ?: 'Google User',
                'email' => $email,
                'password' => Str::random(40),
                'google_id' => $googleId,
                'provider' => 'google',
                'avatar' => $avatar,
                'email_verified_at' => $isEmailVerified ? now() : null,
                ...$approvalPayload,
            ]);
        }

        $user = $this->syncRoleFromProfile($user);
        $user = $this->syncUserApprovalStatus($user);
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $user->fresh(),
            'email_verified' => (bool) $user->hasVerifiedEmail(),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $this->syncRoleFromProfile($request->user());
        $user = $this->syncUserApprovalStatus($user);

        return response()->json($user->fresh());
    }

    public function updateRole(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'role' => ['required', 'in:client,owner,freelancer'],
        ]);

        $user = $request->user();

        if (! $user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Please verify your email before choosing a role.',
            ], 403);
        }

        $selectedRole = (string) $validated['role'];
        $payload = [
            'role' => $selectedRole,
        ];

        if ($this->isClientRole($selectedRole)) {
            $payload = array_merge($payload, [
                'active' => true,
                'approval_status' => User::APPROVAL_APPROVED,
                'reviewed_at' => null,
                'reviewed_by' => null,
                'rejection_reason' => null,
            ]);
        } elseif (! $this->isSuperAdminEmail((string) $user->email)) {
            $payload = array_merge($payload, [
                'active' => false,
                'approval_status' => User::APPROVAL_PENDING,
                'reviewed_at' => null,
                'reviewed_by' => null,
                'rejection_reason' => null,
            ]);
        }

        $user->update($payload);

        return response()->json([
            'message' => 'Role updated successfully.',
            'user' => $user->fresh(),
        ]);
    }

    public function verifyEmail(Request $request, int $id, string $hash): RedirectResponse
    {
        $user = User::findOrFail($id);

        if (! hash_equals((string) $hash, sha1($user->getEmailForVerification()))) {
            abort(403, 'Invalid verification link.');
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            event(new Verified($user));
        }

        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');

        return redirect()->away($frontendUrl.'/verify-email?verified=1');
    }

    public function resendVerificationEmail(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Email is already verified.',
            ]);
        }

        $user->sendEmailVerificationNotification();

        return response()->json([
            'message' => 'Verification link sent.',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logged out successfully.',
        ]);
    }

    private function getGooglePayloadFromToken(string $token): array
    {
        try {
            $response = Http::acceptJson()
                ->timeout(10)
                ->get('https://oauth2.googleapis.com/tokeninfo', [
                    'id_token' => $token,
                ]);
        } catch (\Throwable $exception) {
            return [
                'error' => 'Unable to verify Google token right now. Please try again.',
                'status' => 503,
            ];
        }

        if ($response->failed()) {
            return [
                'error' => 'Invalid Google login token.',
                'status' => 401,
            ];
        }

        $payload = $response->json();

        if (! is_array($payload)) {
            return [
                'error' => 'Invalid Google response payload.',
                'status' => 401,
            ];
        }

        $issuer = $payload['iss'] ?? '';
        $allowedIssuers = ['accounts.google.com', 'https://accounts.google.com'];

        if (! in_array($issuer, $allowedIssuers, true)) {
            return [
                'error' => 'Google token issuer is not valid.',
                'status' => 401,
            ];
        }

        $configuredClientId = (string) config('services.google.client_id');
        $tokenAudience = $payload['aud'] ?? null;

        if ($configuredClientId !== '' && $tokenAudience !== $configuredClientId) {
            return [
                'error' => 'Google token was issued for another application.',
                'status' => 401,
            ];
        }

        $expiresAt = isset($payload['exp']) ? (int) $payload['exp'] : 0;

        if ($expiresAt !== 0 && $expiresAt < now()->timestamp) {
            return [
                'error' => 'Google token has expired. Please login again.',
                'status' => 401,
            ];
        }

        return $payload;
    }

    private function syncRoleFromProfile(User $user): User
    {
        if ($user->role) {
            return $user;
        }

        $resolvedRole = null;

        if (Owner::query()->where('user_id', $user->id)->exists()) {
            $resolvedRole = 'owner';
        } elseif (Freelancer::query()->where('user_id', $user->id)->exists()) {
            $resolvedRole = 'freelancer';
        }

        if ($resolvedRole) {
            $user->role = $resolvedRole;
            $user->save();
        }

        return $user;
    }

    private function approvalPayloadForRegistration(string $email, ?string $role): array
    {
        if ($this->isSuperAdminEmail($email) || $this->isClientRole($role)) {
            return [
                'active' => true,
                'approval_status' => User::APPROVAL_APPROVED,
                'reviewed_at' => null,
                'reviewed_by' => null,
                'rejection_reason' => null,
            ];
        }

        return [
            'active' => false,
            'approval_status' => User::APPROVAL_PENDING,
            'reviewed_at' => null,
            'reviewed_by' => null,
            'rejection_reason' => null,
        ];
    }

    private function isSuperAdminEmail(string $email): bool
    {
        $normalized = strtolower(trim($email));
        if ($normalized === '') {
            return false;
        }

        return in_array($normalized, self::SUPER_ADMIN_EMAILS, true);
    }

    private function isClientRole(?string $role): bool
    {
        return strtolower(trim((string) $role)) === 'client';
    }

    private function syncUserApprovalStatus(User $user): User
    {
        if ($this->isSuperAdminEmail((string) $user->email)) {
            if (! $user->active || strtolower(trim((string) $user->approval_status)) !== User::APPROVAL_APPROVED) {
                $user->active = true;
                $user->approval_status = User::APPROVAL_APPROVED;
                $user->reviewed_at = null;
                $user->reviewed_by = null;
                $user->rejection_reason = null;
                $user->save();
            }

            return $user;
        }

        if ($this->isClientRole($user->role)) {
            if (! $user->active || strtolower(trim((string) $user->approval_status)) !== User::APPROVAL_APPROVED || $user->reviewed_at || $user->reviewed_by || $user->rejection_reason) {
                $user->active = true;
                $user->approval_status = User::APPROVAL_APPROVED;
                $user->reviewed_at = null;
                $user->reviewed_by = null;
                $user->rejection_reason = null;
                $user->save();
            }

            return $user;
        }

        $currentStatus = strtolower(trim((string) $user->approval_status));
        if ($currentStatus !== User::APPROVAL_PENDING && $currentStatus !== User::APPROVAL_APPROVED && $currentStatus !== User::APPROVAL_REJECTED) {
            $user->approval_status = $user->active ? User::APPROVAL_APPROVED : User::APPROVAL_PENDING;
            $user->save();
        }

        return $user;
    }
}
