<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class OwnerOfferDemandeNotification extends Notification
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
        $event = $this->normalizeEvent((string) ($this->payload['event'] ?? 'submitted'));
        $applicantName = trim((string) ($this->payload['applicant_name'] ?? 'Applicant'));
        $offerTitle = trim((string) ($this->payload['offer_title'] ?? 'your offer'));

        return [
            'type' => "offer_demande_{$event}",
            'title' => $this->titleForEvent($event),
            'message' => $this->messageForEvent($event, $applicantName, $offerTitle),
            'offer_id' => $this->payload['offer_id'] ?? null,
            'demande_id' => $this->payload['demande_id'] ?? null,
            'applicant_id' => $this->payload['applicant_id'] ?? null,
            'applicant_name' => $applicantName,
            'applicant_role' => $this->payload['applicant_role'] ?? null,
            'status' => $this->payload['status'] ?? null,
            'action_url' => (string) ($this->payload['action_url'] ?? '/my-profile/offers'),
        ];
    }

    private function normalizeEvent(string $value): string
    {
        $event = strtolower(trim($value));

        return match ($event) {
            'updated', 'cancelled' => $event,
            default => 'submitted',
        };
    }

    private function titleForEvent(string $event): string
    {
        return match ($event) {
            'updated' => 'Application Updated',
            'cancelled' => 'Application Cancelled',
            default => 'New Application',
        };
    }

    private function messageForEvent(string $event, string $applicantName, string $offerTitle): string
    {
        return match ($event) {
            'updated' => "{$applicantName} updated their application for {$offerTitle}.",
            'cancelled' => "{$applicantName} cancelled their application for {$offerTitle}.",
            default => "{$applicantName} submitted a new application for {$offerTitle}.",
        };
    }
}
