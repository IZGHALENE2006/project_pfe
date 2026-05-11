<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OpeningHour extends Model
{
    protected $fillable = [
        'salon_id',
        'day',
        'open_time',
        'close_time',
    ];

    public function salon()
    {
        return $this->belongsTo(Salon::class);
    }
}