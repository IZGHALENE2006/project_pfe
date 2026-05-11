<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DemandeOffer extends Model
{
    protected $table = 'demande_offers';

    protected $fillable = [
        'offer_id',
        'freelancer_id',
        'message',
        'status',
    ];

    public function offer()
    {
        return $this->belongsTo(Offer::class);
    }

    public function freelancer()
    {
        return $this->belongsTo(Freelancer::class, 'freelancer_id');
    }
}
