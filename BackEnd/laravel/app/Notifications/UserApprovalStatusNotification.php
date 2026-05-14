<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class UserApprovalStatusNotification extends Notification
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
        return ['database', 'mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $status = $this->normalizedStatus();
        $reason = trim((string) ($this->payload['reason'] ?? ''));
        $actionUrl = (string) ($this->payload['action_url'] ?? '/');
        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');

        if ($status === 'approved') {
            return (new MailMessage())
                ->subject('Votre compte a ete approuve')
                ->greeting('Bonjour,')
                ->line('Votre compte a ete approuve par l\'administration.')
                ->line('Vous pouvez maintenant acceder a votre espace et utiliser la plateforme.')
                ->action('Acceder a mon compte', $frontendUrl.$actionUrl)
                ->line('Merci pour votre patience.');
        }

        $mail = (new MailMessage())
            ->subject('Votre compte a ete refuse')
            ->greeting('Bonjour,')
            ->line('Votre compte a ete refuse apres verification.');

        if ($reason !== '') {
            $mail->line("Motif du refus : {$reason}");
        }

        return $mail
            ->line('Merci de corriger votre profil puis de le soumettre a nouveau pour validation.')
            ->action('Modifier mon profil', $frontendUrl.$actionUrl);
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $status = $this->normalizedStatus();
        $reason = trim((string) ($this->payload['reason'] ?? ''));

        return [
            'type' => "account_approval_{$status}",
            'title' => $status === 'approved' ? 'Compte approuve' : 'Compte refuse',
            'message' => $status === 'approved'
                ? 'Votre compte a ete approuve. Vous pouvez acceder a votre espace.'
                : ($reason !== ''
                    ? "Votre compte a ete refuse. Motif : {$reason}"
                    : 'Votre compte a ete refuse. Merci de mettre a jour votre profil.'),
            'status' => $status,
            'reason' => $reason !== '' ? $reason : null,
            'action_url' => (string) ($this->payload['action_url'] ?? '/'),
        ];
    }

    private function normalizedStatus(): string
    {
        $status = strtolower(trim((string) ($this->payload['status'] ?? 'rejected')));

        return $status === 'approved' ? 'approved' : 'rejected';
    }
}
