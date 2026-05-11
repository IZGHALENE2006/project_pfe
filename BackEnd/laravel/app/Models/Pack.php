<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pack extends Model
{
    protected $fillable = [
        'salon_id',
        'name',
        'price',
        'old_price',
        'description',
        'type',
    ];

    protected $casts = [
        'price' => 'float',
        'old_price' => 'float',
    ];

    public function salon()
    {
        return $this->belongsTo(Salon::class);
    }

    public function services()
    {
        return $this->belongsToMany(
            Service::class,
            'pack_services',
            'pack_id',
            'service_id'
        );
    }

    public function reservations()
    {
        return $this->hasMany(Reservation::class, 'target_id')
            ->where('target_type', 'pack');
    }
}
