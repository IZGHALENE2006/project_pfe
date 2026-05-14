<?php

namespace App\Http\Controllers;

use App\Models\Gallery as GalleryModel;
use App\Models\Owner;
use App\Models\Salon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class Gallery extends Controller
{
    public function store(Request $request, Salon $salon): JsonResponse
    {
        $owner = Owner::query()->where('user_id', $request->user()?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to add gallery photos to this salon.',
            ], 403);
        }

        if (! $this->isSalonApprovedForManagement($salon)) {
            return response()->json([
                'message' => 'This salon is pending super admin approval. You can manage gallery after approval.',
            ], 403);
        }

        $validated = $request->validate([
            'image' => ['required', 'file', 'image', 'max:5120'],
        ]);

        $path = $validated['image']->store('salons/'.$salon->id.'/gallery', 'public');

        $gallery = $salon->galleries()->create([
            'image' => Storage::url($path),
        ]);

        return response()->json([
            'message' => 'Gallery photo added successfully.',
            'gallery' => $gallery->fresh(),
        ], 201);
    }

    public function destroy(Request $request, Salon $salon, GalleryModel $gallery): JsonResponse
    {
        $owner = Owner::query()->where('user_id', $request->user()?->id)->first();

        if (! $owner || (int) $salon->owner_id !== (int) $owner->id) {
            return response()->json([
                'message' => 'You are not authorized to delete gallery photos in this salon.',
            ], 403);
        }

        if (! $this->isSalonApprovedForManagement($salon)) {
            return response()->json([
                'message' => 'This salon is pending super admin approval. You can manage gallery after approval.',
            ], 403);
        }

        if ((int) $gallery->salon_id !== (int) $salon->id) {
            return response()->json([
                'message' => 'Gallery photo not found in this salon.',
            ], 404);
        }

        $image = (string) ($gallery->image ?? '');
        if ($image !== '') {
            $path = parse_url($image, PHP_URL_PATH);
            if (is_string($path) && str_starts_with($path, '/storage/')) {
                $storagePath = substr($path, strlen('/storage/'));
                if ($storagePath !== '') {
                    Storage::disk('public')->delete($storagePath);
                }
            }
        }

        $gallery->delete();

        return response()->json([
            'message' => 'Gallery photo deleted successfully.',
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
