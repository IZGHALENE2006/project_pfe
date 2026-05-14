<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Offer extends Model
{
    protected $fillable = [
        'owner_id',
        'salon_id',
        'title',
        'description',
        'city',
        'address',
        'contract_type',
        'salary',
        'experience',
        'skills',
        'work_days',
        'work_hours',
        'status',
    ];

    protected $casts = [
        'skills' => 'array',
        'work_days' => 'array',
    ];

    public function owner()
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function salon()
    {
        return $this->belongsTo(Salon::class);
    }

    public function demandes()
    {
        return $this->hasMany(DemandeOffer::class);
    }
}
