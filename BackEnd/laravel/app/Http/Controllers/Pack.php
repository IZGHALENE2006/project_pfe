<?php

namespace App\Http\Controllers;

use App\Models\Owner;
use App\Models\Pack as PackModel;
use App\Models\Reservation;
use App\Models\Salon;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class Pack extends Controller
{
    public function store(Request $request, Salon $salon): JsonResponse
    {
        $owner = Owner::query()->where('user_id', $request->user()?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to add packages to this salon.',
            ], 403);
        }

        if (! $this->isSalonApprovedForManagement($salon)) {
            return response()->json([
                'message' => 'This salon is pending super admin approval. You can manage packages after approval.',
            ], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0'],
            'old_price' => ['nullable', 'numeric', 'min:0'],
            'description' => ['nullable', 'string'],
            'type' => ['nullable', Rule::in(['classic', 'premium'])],
            'design_variant' => ['nullable', Rule::in(['classic', 'premium'])],
            'service_ids' => ['nullable', 'array'],
            'service_ids.*' => ['integer', 'distinct', 'exists:services,id'],
        ]);

        $selectedType = $validated['type'] ?? $validated['design_variant'] ?? 'classic';
        $serviceIds = collect($validated['service_ids'] ?? [])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        if ($serviceIds->isNotEmpty()) {
            $servicesCount = Service::query()
                ->where('salon_id', $salon->id)
                ->whereIn('id', $serviceIds->all())
                ->count();

            if ($servicesCount !== $serviceIds->count()) {
                return response()->json([
                    'message' => 'One or more selected services do not belong to this salon.',
                ], 422);
            }
        }

        $pack = DB::transaction(function () use ($salon, $validated, $selectedType, $serviceIds) {
            /** @var PackModel $pack */
            $pack = $salon->packs()->create([
                'name' => $validated['name'],
                'price' => $validated['price'],
                'old_price' => $validated['old_price'] ?? null,
                'description' => $validated['description'] ?? null,
                'type' => $selectedType,
            ]);

            if ($serviceIds->isNotEmpty()) {
                $pack->services()->sync($serviceIds->all());
            }

            return $pack;
        });

        $freshPack = $pack->fresh()->load('services');

        return response()->json([
            'message' => 'Package created successfully.',
            'pack' => $freshPack,
        ], 201);
    }

    public function update(Request $request, Salon $salon, PackModel $pack): JsonResponse
    {
        $owner = Owner::query()->where('user_id', $request->user()?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to update packages in this salon.',
            ], 403);
        }

        if (! $this->isSalonApprovedForManagement($salon)) {
            return response()->json([
                'message' => 'This salon is pending super admin approval. You can manage packages after approval.',
            ], 403);
        }

        if ((int) $pack->salon_id !== (int) $salon->id) {
            return response()->json([
                'message' => 'Package not found in this salon.',
            ], 404);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'price' => ['sometimes', 'required', 'numeric', 'min:0'],
            'old_price' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'description' => ['sometimes', 'nullable', 'string'],
            'type' => ['sometimes', 'nullable', Rule::in(['classic', 'premium'])],
            'design_variant' => ['sometimes', 'nullable', Rule::in(['classic', 'premium'])],
            'service_ids' => ['sometimes', 'array'],
            'service_ids.*' => ['integer', 'distinct', 'exists:services,id'],
        ]);

        $hasServiceIds = array_key_exists('service_ids', $validated);
        $selectedType = $validated['type'] ?? $validated['design_variant'] ?? null;
        $serviceIds = collect($validated['service_ids'] ?? [])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        if ($hasServiceIds && $serviceIds->isNotEmpty()) {
            $servicesCount = Service::query()
                ->where('salon_id', $salon->id)
                ->whereIn('id', $serviceIds->all())
                ->count();

            if ($servicesCount !== $serviceIds->count()) {
                return response()->json([
                    'message' => 'One or more selected services do not belong to this salon.',
                ], 422);
            }
        }

        $fields = [];

        if (array_key_exists('name', $validated)) {
            $fields['name'] = $validated['name'];
        }

        if (array_key_exists('price', $validated)) {
            $fields['price'] = $validated['price'];
        }

        if (array_key_exists('old_price', $validated)) {
            $fields['old_price'] = $validated['old_price'] ?? null;
        }

        if (array_key_exists('description', $validated)) {
            $fields['description'] = $validated['description'] ?? null;
        }

        if ($selectedType !== null) {
            $fields['type'] = $selectedType;
        }

        if (empty($fields) && ! $hasServiceIds) {
            return response()->json([
                'message' => 'No fields provided to update.',
            ], 422);
        }

        DB::transaction(function () use ($pack, $fields, $hasServiceIds, $serviceIds): void {
            if (! empty($fields)) {
                $pack->fill($fields);
                $pack->save();
            }

            if ($hasServiceIds) {
                $pack->services()->sync($serviceIds->all());
            }
        });

        return response()->json([
            'message' => 'Package updated successfully.',
            'pack' => $pack->fresh()->load('services'),
        ]);
    }

    public function destroy(Request $request, Salon $salon, PackModel $pack): JsonResponse
    {
        $owner = Owner::query()->where('user_id', $request->user()?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to delete packages in this salon.',
            ], 403);
        }

        if (! $this->isSalonApprovedForManagement($salon)) {
            return response()->json([
                'message' => 'This salon is pending super admin approval. You can manage packages after approval.',
            ], 403);
        }

        if ((int) $pack->salon_id !== (int) $salon->id) {
            return response()->json([
                'message' => 'Package not found in this salon.',
            ], 404);
        }

        DB::transaction(function () use ($pack): void {
            Reservation::query()
                ->where('target_type', 'pack')
                ->where('target_id', $pack->id)
                ->delete();

            $pack->delete();
        });

        return response()->json([
            'message' => 'Package deleted successfully.',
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
