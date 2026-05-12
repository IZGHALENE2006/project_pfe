<?php

namespace App\Http\Controllers;

use App\Models\Offer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OfferController extends Controller
{
    public function publicIndex(): JsonResponse
    {
        $offers = Offer::query()
            ->where('status', 'open')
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
            ->withCount('demandes')
            ->latest()
            ->get();

        return response()->json([
            'offers' => $offers,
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

        $validated = $this->validatePayload($request);

        $offer = Offer::query()->create([
            'owner_id' => $user->id,
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'city' => $validated['city'],
            'address' => $validated['address'] ?? null,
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
            'offer' => $offer->fresh()->loadCount('demandes'),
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

        $validated = $this->validatePayload($request);

        $offer->title = $validated['title'];
        $offer->description = $validated['description'] ?? null;
        $offer->city = $validated['city'];
        $offer->address = $validated['address'] ?? null;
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
            'offer' => $offer->fresh()->loadCount('demandes'),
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

    private function validatePayload(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'city' => ['required', 'string', 'max:255'],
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
}
