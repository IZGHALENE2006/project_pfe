<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Owner;
use App\Models\Salon;
use App\Models\Reservation;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class Ownere extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(): JsonResponse
    {
        $owners = Owner::query()
            ->with([
                'user:id,name,email,phone,avatar,cover_image,role',
                'salons' => fn ($query) => $query->with([
                    'openingHours',
                    'galleries',
                    'services.reservations.client:id,name,email',
                    'packs.services',
                    'packs.reservations.client:id,name,email',
                ]),
            ])
            ->latest()
            ->get();

        $owners->each(function ($owner) {
            $owner->salons->each(function ($salon) {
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
        });

        return response()->json([
            'owners' => $owners,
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

    public function updateSalonGeneralInfo(Request $request, Salon $salon): JsonResponse
    {
        $user = $request->user();
        $owner = Owner::query()->where('user_id', $user?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to update this salon.',
            ], 403);
        }

        $validated = $request->validate([
            'salon_name' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'address' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
        ]);

        $salon->salon_name = $validated['salon_name'];
        $salon->city = $validated['city'];
        $salon->address = $validated['address'];
        $salon->description = $validated['description'] ?? null;
        $salon->latitude = array_key_exists('latitude', $validated) && $validated['latitude'] !== null
            ? (float) $validated['latitude']
            : null;
        $salon->longitude = array_key_exists('longitude', $validated) && $validated['longitude'] !== null
            ? (float) $validated['longitude']
            : null;
        $salon->save();

        return response()->json([
            'message' => 'Salon general info updated successfully.',
            'salon' => $salon->fresh(),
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
}
