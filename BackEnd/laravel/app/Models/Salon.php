<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class Salon extends Model
{
    public const APPROVAL_PENDING = 'pending';
    public const APPROVAL_APPROVED = 'approved';
    public const APPROVAL_REJECTED = 'rejected';

    protected $fillable = [
        'owner_id',
        'salon_name',
        'city',
        'address',
        'description',
        'cover_image',
        'latitude',
        'longitude',
        'is_open',
        'active',
        'approval_status',
        'reviewed_at',
        'reviewed_by',
        'rejection_reason',
    ];

    protected $casts = [
        'is_open' => 'boolean',
        'active' => 'boolean',
        'latitude' => 'float',
        'longitude' => 'float',
        'reviewed_at' => 'datetime',
    ];

    protected $appends = [
        'is_open_for_business',
    ];

    public function owner()
    {
        return $this->belongsTo(Owner::class, 'owner_id');
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function services()
    {
        return $this->hasMany(Service::class);
    }

    public function packs()
    {
        return $this->hasMany(Pack::class);
    }

    public function openingHours()
    {
        return $this->hasMany(OpeningHour::class);
    }

    public function galleries()
    {
        return $this->hasMany(Gallery::class);
    }

    public function reviews()
    {
        return $this->hasMany(Review::class, 'target_id')
            ->where('target_type', 'salon');
    }

    public function offers()
    {
        return $this->hasMany(Offer::class);
    }

    public function getIsOpenForBusinessAttribute(): bool
    {
        return $this->calculateBusinessOpenStatus((bool) ($this->attributes['is_open'] ?? false));
    }

    public function getIsOpenAttribute($value): bool
    {
        return $this->calculateBusinessOpenStatus((bool) $value);
    }

    private function calculateBusinessOpenStatus(bool $fallbackWhenNoHours): bool
    {
        $hours = $this->relationLoaded('openingHours')
            ? $this->openingHours
            : $this->openingHours()->get();

        if ($hours->isEmpty()) {
            return $fallbackWhenNoHours;
        }

        $now = Carbon::now(config('app.salon_business_timezone', 'Africa/Casablanca'));
        $nowDayIndex = (int) $now->dayOfWeek;
        $nowSeconds = ((int) $now->format('H') * 3600) + ((int) $now->format('i') * 60) + (int) $now->format('s');

        foreach ($hours as $hour) {
            $dayIndex = $this->toDayIndex($hour->day);
            if ($dayIndex === null) {
                continue;
            }

            $openSeconds = $this->timeToSeconds((string) $hour->open_time);
            $closeSeconds = $this->timeToSeconds((string) $hour->close_time);

            if ($openSeconds === null || $closeSeconds === null) {
                continue;
            }

            if ($openSeconds === $closeSeconds) {
                continue;
            }

            if ($openSeconds < $closeSeconds) {
                if (
                    $dayIndex === $nowDayIndex
                    && $nowSeconds >= $openSeconds
                    && $nowSeconds < $closeSeconds
                ) {
                    return true;
                }

                continue;
            }

            if (
                ($dayIndex === $nowDayIndex && $nowSeconds >= $openSeconds)
                || (($dayIndex + 1) % 7 === $nowDayIndex && $nowSeconds < $closeSeconds)
            ) {
                return true;
            }
        }

        return false;
    }

    private function toDayIndex(?string $day): ?int
    {
        if (! is_string($day) || trim($day) === '') {
            return null;
        }

        $normalized = strtolower(trim($day));
        $normalized = preg_replace('/[^a-z]/', '', $normalized);

        $map = [
            'sunday' => 0,
            'sun' => 0,
            'monday' => 1,
            'mon' => 1,
            'tuesday' => 2,
            'tue' => 2,
            'wednesday' => 3,
            'wed' => 3,
            'thursday' => 4,
            'thu' => 4,
            'friday' => 5,
            'fri' => 5,
            'saturday' => 6,
            'sat' => 6,
        ];

        return $map[$normalized] ?? null;
    }

    private function timeToSeconds(string $time): ?int
    {
        $parts = explode(':', $time);
        if (count($parts) < 2) {
            return null;
        }

        $hour = (int) $parts[0];
        $minute = (int) $parts[1];
        $second = isset($parts[2]) ? (int) $parts[2] : 0;

        if ($hour < 0 || $hour > 23 || $minute < 0 || $minute > 59 || $second < 0 || $second > 59) {
            return null;
        }

        return ($hour * 3600) + ($minute * 60) + $second;
    }
}
