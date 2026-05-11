<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class OwnerReservationCreatedNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly array $payload
    ) {
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $clientName = trim((string) ($this->payload['client_name'] ?? 'Client'));
        $targetName = trim((string) ($this->payload['target_name'] ?? 'Reservation'));
        $salonName = trim((string) ($this->payload['salon_name'] ?? 'Salon'));
        $date = trim((string) ($this->payload['date'] ?? ''));
        $time = trim((string) ($this->payload['time'] ?? ''));

        return [
            'type' => 'reservation_created',
            'title' => 'New Reservation',
            'message' => "{$clientName} requested {$targetName} at {$salonName} on {$date} {$time}.",
            'reservation_id' => $this->payload['reservation_id'] ?? null,
            'status' => $this->payload['status'] ?? 'pending',
            'action_url' => '/my-profile/reservations',
            'salon_name' => $salonName,
            'target_name' => $targetName,
            'client_name' => $clientName,
            'date' => $date,
            'time' => $time,
        ];
    }
}

