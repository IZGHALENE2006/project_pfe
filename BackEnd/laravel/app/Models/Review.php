<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Review extends Model
{
    protected $fillable = [
        'client_id',
        'target_type',
        'target_id',
        'rating',
        'comment',
        'photo',
    ];

    protected $casts = [
        'rating' => 'integer',
    ];

    public function client()
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public function salon()
    {
        return $this->belongsTo(Salon::class, 'target_id')
            ->where('target_type', 'salon');
    }

    public function freelancer()
    {
        return $this->belongsTo(Freelancer::class, 'target_id')
            ->where('target_type', 'freelancer');
    }
}
