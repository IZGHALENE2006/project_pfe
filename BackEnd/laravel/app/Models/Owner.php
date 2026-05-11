<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Owner extends Model
{
    protected $fillable = [
        'user_id',
        'about',
        'certificates',
        'image_profile',
    ];

    protected $casts = [
        'certificates' => 'array',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function salons()
    {
        return $this->hasMany(Salon::class, 'owner_id');
    }

    public function offers()
    {
        return $this->hasMany(Offer::class, 'owner_id');
    }
}