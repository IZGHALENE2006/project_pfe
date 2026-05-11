<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ClientReservationStatusUpdatedNotification extends Notification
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
        $salonName = trim((string) ($this->payload['salon_name'] ?? 'Salon'));
        $targetName = trim((string) ($this->payload['target_name'] ?? 'Reservation'));
        $date = trim((string) ($this->payload['date'] ?? ''));
        $time = trim((string) ($this->payload['time'] ?? ''));
        $status = trim((string) ($this->payload['status'] ?? 'pending'));
        $statusLabel = $this->toStatusLabel($status);

        return [
            'type' => 'reservation_status_updated',
            'title' => 'Reservation Status Updated',
            'message' => "Your reservation for {$targetName} at {$salonName} was marked as {$statusLabel}.",
            'reservation_id' => $this->payload['reservation_id'] ?? null,
            'status' => $status,
            'status_label' => $statusLabel,
            'action_url' => '/my-profile/reservations',
            'salon_name' => $salonName,
            'target_name' => $targetName,
            'date' => $date,
            'time' => $time,
        ];
    }

    private function toStatusLabel(string $status): string
    {
        return match (strtolower($status)) {
            'accepted' => 'accepted',
            'cancelled' => 'cancelled',
            'completed' => 'completed',
            default => 'pending',
        };
    }
}

