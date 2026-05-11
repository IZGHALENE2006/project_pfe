<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    protected $fillable = [
        'salon_id',
        'name',
        'price',
        'duration',
        'description',
    ];

    public function salon()
    {
        return $this->belongsTo(Salon::class);
    }

    public function packs()
    {
        return $this->belongsToMany(
            Pack::class,
            'pack_services',
            'service_id',
            'pack_id'
        );
    }

    public function reservations()
    {
        return $this->hasMany(Reservation::class, 'target_id')
            ->where('target_type', 'service');
    }
}
