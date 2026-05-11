<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ProviderReviewReceivedNotification extends Notification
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
        $targetName = trim((string) ($this->payload['target_name'] ?? 'Provider'));
        $targetType = trim((string) ($this->payload['target_type'] ?? 'provider'));
        $rating = max(1, min(5, (int) ($this->payload['rating'] ?? 5)));
        $isUpdate = (bool) ($this->payload['is_update'] ?? false);
        $verb = $isUpdate ? 'updated' : 'left';

        return [
            'type' => 'review_received',
            'title' => $isUpdate ? 'Review Updated' : 'New Review',
            'message' => "{$clientName} {$verb} a {$rating}-star review for {$targetName}.",
            'review_id' => $this->payload['review_id'] ?? null,
            'target_type' => $targetType,
            'target_id' => $this->payload['target_id'] ?? null,
            'target_name' => $targetName,
            'client_name' => $clientName,
            'rating' => $rating,
            'comment' => $this->payload['comment'] ?? null,
            'action_url' => (string) ($this->payload['action_url'] ?? '/my-profile'),
        ];
    }
}
