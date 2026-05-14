<?php

namespace App\Http\Controllers;

use App\Models\Owner;
use App\Models\Reservation;
use App\Models\Salon;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class Services extends Controller
{
    public function store(Request $request, Salon $salon): JsonResponse
    {
        $owner = Owner::query()->where('user_id', $request->user()?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to add services to this salon.',
            ], 403);
        }

        if (! $this->isSalonApprovedForManagement($salon)) {
            return response()->json([
                'message' => 'This salon is pending super admin approval. You can manage services after approval.',
            ], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0'],
            'duration' => ['required', 'integer', 'min:1'],
            'description' => ['nullable', 'string'],
        ]);

        $service = $salon->services()->create([
            'name' => $validated['name'],
            'price' => $validated['price'],
            'duration' => $validated['duration'],
            'description' => $validated['description'] ?? null,
        ]);

        return response()->json([
            'message' => 'Service created successfully.',
            'service' => $service->fresh(),
        ], 201);
    }

    public function update(Request $request, Salon $salon, Service $service): JsonResponse
    {
        $owner = Owner::query()->where('user_id', $request->user()?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to update services in this salon.',
            ], 403);
        }

        if (! $this->isSalonApprovedForManagement($salon)) {
            return response()->json([
                'message' => 'This salon is pending super admin approval. You can manage services after approval.',
            ], 403);
        }

        if ((int) $service->salon_id !== (int) $salon->id) {
            return response()->json([
                'message' => 'Service not found in this salon.',
            ], 404);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'price' => ['sometimes', 'required', 'numeric', 'min:0'],
            'duration' => ['sometimes', 'required', 'integer', 'min:1'],
            'description' => ['sometimes', 'nullable', 'string'],
        ]);

        if (empty($validated)) {
            return response()->json([
                'message' => 'No fields provided to update.',
            ], 422);
        }

        $service->fill($validated);
        $service->save();

        return response()->json([
            'message' => 'Service updated successfully.',
            'service' => $service->fresh(),
        ]);
    }

    public function destroy(Request $request, Salon $salon, Service $service): JsonResponse
    {
        $owner = Owner::query()->where('user_id', $request->user()?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to delete services in this salon.',
            ], 403);
        }

        if (! $this->isSalonApprovedForManagement($salon)) {
            return response()->json([
                'message' => 'This salon is pending super admin approval. You can manage services after approval.',
            ], 403);
        }

        if ((int) $service->salon_id !== (int) $salon->id) {
            return response()->json([
                'message' => 'Service not found in this salon.',
            ], 404);
        }

        DB::transaction(function () use ($service) {
            Reservation::query()
                ->where('target_type', 'service')
                ->where('target_id', $service->id)
                ->delete();

            $service->delete();
        });

        return response()->json([
            'message' => 'Service deleted successfully.',
        ]);
    }

    private function isSalonApprovedForManagement(Salon $salon): bool
    {
        $status = strtolower(trim((string) ($salon->approval_status ?? '')));
        if ($status !== '') {
            return $status === Salon::APPROVAL_APPROVED && (bool) $salon->active;
        }

        return isset($salon->active) ? (bool) $salon->active : true;
    }
}
