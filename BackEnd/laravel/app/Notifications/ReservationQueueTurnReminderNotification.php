<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ReservationQueueTurnReminderNotification extends Notification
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
        $channels = ['database'];
        $email = trim((string) ($notifiable->email ?? ''));
        if ($email !== '') {
            $channels[] = 'mail';
        }

        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        $clientName = trim((string) ($notifiable->name ?? 'there'));
        $providerName = trim((string) ($this->payload['salon_name'] ?? 'your provider'));
        $targetName = trim((string) ($this->payload['target_name'] ?? 'your reservation'));
        $date = trim((string) ($this->payload['date'] ?? ''));
        $time = trim((string) ($this->payload['time'] ?? ''));
        $remaining = max((int) ($this->payload['remaining_before_turn'] ?? 1), 1);
        $remainingLabel = $remaining === 1 ? '1 reservation' : "{$remaining} reservations";

        return (new MailMessage())
            ->subject('Your reservation turn is getting close')
            ->greeting("Hello {$clientName},")
            ->line("There is only {$remainingLabel} before your turn for {$targetName} at {$providerName}.")
            ->line("Scheduled date: {$date} at {$time}.")
            ->line('Please stay ready, your turn is coming soon.')
            ->action('View My Reservations', url('/my-profile/reservations'));
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $providerName = trim((string) ($this->payload['salon_name'] ?? 'Provider'));
        $targetName = trim((string) ($this->payload['target_name'] ?? 'Reservation'));
        $date = trim((string) ($this->payload['date'] ?? ''));
        $time = trim((string) ($this->payload['time'] ?? ''));
        $remaining = max((int) ($this->payload['remaining_before_turn'] ?? 1), 1);

        return [
            'type' => 'reservation_queue_turn_reminder',
            'title' => 'Your Turn Is Getting Close',
            'message' => "Only {$remaining} reservation remains before your turn for {$targetName} at {$providerName}.",
            'reservation_id' => $this->payload['reservation_id'] ?? null,
            'remaining_before_turn' => $remaining,
            'salon_name' => $providerName,
            'target_name' => $targetName,
            'date' => $date,
            'time' => $time,
            'action_url' => '/my-profile/reservations',
        ];
    }
}

