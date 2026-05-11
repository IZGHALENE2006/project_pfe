<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Freelancer extends Model
{
    protected $table = 'freelancer_profiles';

    protected $fillable = [
        'user_id',
        'city',
        'description',
        'zones',
        'experience',
        'certificates',
        'image_profile',
    ];

    protected $casts = [
        'zones' => 'array',
        'certificates' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // public function demandeOffers()
    // {
    //     return $this->hasMany(DemandeOffer::class, 'freelancer_id');
    // }

    public function reviews()
    {
        return $this->hasMany(Review::class, 'target_id')
            ->where('target_type', 'freelancer');
    }
}
