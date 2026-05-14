<?php

namespace Tests\Feature;

use App\Models\Owner;
use App\Models\Reservation;
use App\Models\Salon;
use App\Models\Service;
use App\Models\User;
use App\Notifications\ReservationQueueTurnReminderNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ReservationQueueReminderTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_sends_queue_turn_reminder_to_third_client_when_first_is_completed(): void
    {
        Notification::fake();

        [$ownerUser, $service, $firstClient, $secondClient, $thirdClient] = $this->buildSalonReservationContext();

        $reservationDate = now()->addDay()->toDateString();

        $firstReservation = $this->createReservation($firstClient, $service, $reservationDate, '10:00:00');
        $this->createReservation($secondClient, $service, $reservationDate, '10:30:00');
        $thirdReservation = $this->createReservation($thirdClient, $service, $reservationDate, '11:00:00');

        Sanctum::actingAs($ownerUser);

        $response = $this->patchJson("/api/reservations/{$firstReservation->id}/status", [
            'status' => 'completed',
        ]);

        $response->assertOk();

        Notification::assertSentTo(
            $thirdClient,
            ReservationQueueTurnReminderNotification::class,
            function (ReservationQueueTurnReminderNotification $notification, array $channels) use ($thirdReservation, $thirdClient): bool {
                $payload = $notification->toArray($thirdClient);

                return in_array('mail', $channels, true)
                    && in_array('database', $channels, true)
                    && (int) ($payload['reservation_id'] ?? 0) === (int) $thirdReservation->id
                    && (int) ($payload['remaining_before_turn'] ?? 0) === 1;
            }
        );
    }

    public function test_it_sends_queue_turn_reminder_to_third_client_when_second_is_completed(): void
    {
        Notification::fake();

        [$ownerUser, $service, $firstClient, $secondClient, $thirdClient] = $this->buildSalonReservationContext();

        $reservationDate = now()->addDay()->toDateString();

        $this->createReservation($firstClient, $service, $reservationDate, '10:00:00');
        $secondReservation = $this->createReservation($secondClient, $service, $reservationDate, '10:30:00');
        $thirdReservation = $this->createReservation($thirdClient, $service, $reservationDate, '11:00:00');

        Sanctum::actingAs($ownerUser);

        $response = $this->patchJson("/api/reservations/{$secondReservation->id}/status", [
            'status' => 'completed',
        ]);

        $response->assertOk();

        Notification::assertSentTo(
            $thirdClient,
            ReservationQueueTurnReminderNotification::class,
            function (ReservationQueueTurnReminderNotification $notification, array $channels) use ($thirdReservation, $thirdClient): bool {
                $payload = $notification->toArray($thirdClient);

                return in_array('mail', $channels, true)
                    && in_array('database', $channels, true)
                    && (int) ($payload['reservation_id'] ?? 0) === (int) $thirdReservation->id;
            }
        );
    }

    /**
     * @return array{0: User, 1: Service, 2: User, 3: User, 4: User}
     */
    private function buildSalonReservationContext(): array
    {
        $ownerUser = $this->createUser('owner');
        $firstClient = $this->createUser('client');
        $secondClient = $this->createUser('client');
        $thirdClient = $this->createUser('client');

        $owner = Owner::query()->create([
            'user_id' => $ownerUser->id,
        ]);

        $salon = Salon::query()->create([
            'owner_id' => $owner->id,
            'salon_name' => 'Queue Test Salon',
            'city' => 'Casablanca',
            'address' => 'Test Address',
            'description' => 'Queue test',
            'is_open' => true,
        ]);

        $service = Service::query()->create([
            'salon_id' => $salon->id,
            'name' => 'Haircut',
            'price' => 120,
            'duration' => 30,
        ]);

        return [$ownerUser, $service, $firstClient, $secondClient, $thirdClient];
    }

    private function createUser(string $role): User
    {
        return User::query()->create([
            'name' => ucfirst($role).' User '.str()->random(5),
            'email' => strtolower($role).'-'.str()->random(8).'@example.com',
            'password' => Hash::make('password'),
            'role' => $role,
        ]);
    }

    private function createReservation(User $client, Service $service, string $date, string $time): Reservation
    {
        return Reservation::query()->create([
            'client_id' => $client->id,
            'target_type' => 'service',
            'target_id' => $service->id,
            'date' => $date,
            'time' => $time,
            'status' => 'pending',
        ]);
    }
}

