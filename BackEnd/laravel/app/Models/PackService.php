<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PackService extends Model
{
    protected $fillable = [
        'pack_id',
        'service_id',
    ];

    public function pack()
    {
        return $this->belongsTo(Pack::class);
    }

    public function service()
    {
        return $this->belongsTo(Service::class);
    }
}
