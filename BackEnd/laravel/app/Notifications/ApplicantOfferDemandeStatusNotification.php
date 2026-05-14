<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ApplicantOfferDemandeStatusNotification extends Notification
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
        $status = $this->normalizeStatus((string) ($this->payload['status'] ?? 'pending'));
        $offerTitle = trim((string) ($this->payload['offer_title'] ?? 'your offer'));
        $ownerName = trim((string) ($this->payload['owner_name'] ?? 'Owner'));

        return [
            'type' => "offer_demande_status_{$status}",
            'title' => $status === 'accepted' ? 'Application Accepted' : 'Application Rejected',
            'message' => $this->messageForStatus($status, $ownerName, $offerTitle),
            'offer_id' => $this->payload['offer_id'] ?? null,
            'demande_id' => $this->payload['demande_id'] ?? null,
            'status' => $status,
            'offer_title' => $offerTitle,
            'owner_name' => $ownerName,
            'action_url' => (string) ($this->payload['action_url'] ?? '/my-profile/demandes'),
        ];
    }

    private function normalizeStatus(string $value): string
    {
        $status = strtolower(trim($value));

        return $status === 'accepted' ? 'accepted' : 'rejected';
    }

    private function messageForStatus(string $status, string $ownerName, string $offerTitle): string
    {
        if ($status === 'accepted') {
            return "{$ownerName} accepted your application for {$offerTitle}.";
        }

        return "{$ownerName} rejected your application for {$offerTitle}.";
    }
}
