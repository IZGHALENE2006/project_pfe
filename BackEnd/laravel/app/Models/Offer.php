<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Offer extends Model
{
    protected $fillable = [
        'owner_id',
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
        return $this->belongsTo(Owner::class, 'owner_id');
    }

    public function demandes()
    {
        return $this->hasMany(DemandeOffer::class);
    }
}
