<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\FreelancerController;
use App\Http\Controllers\Gallery as GalleryController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\OnboardingController;
use App\Http\Controllers\OfferController;
use App\Http\Controllers\Ownere;
use App\Http\Controllers\Pack as PackController;
use App\Http\Controllers\ReservationController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\Services;
use App\Http\Controllers\UserApprovalController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/auth/google', [AuthController::class, 'googleLogin']);
Route::get('/user/owners', [Ownere::class, 'index']);
Route::get('/user/freelancers', [FreelancerController::class, 'index']);
Route::get('/offers', [OfferController::class, 'publicIndex']);
Route::get('/salons/{salon}/reviews', [ReviewController::class, 'indexSalon']);
Route::get('/freelancers/{freelancer}/reviews', [ReviewController::class, 'indexFreelancer']);
Route::get('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'me']);
    Route::get('/freelancer/profile', [FreelancerController::class, 'me']);
    Route::patch('/freelancer/profile', [FreelancerController::class, 'updateProfile']);
    Route::patch('/user/role', [AuthController::class, 'updateRole']);
    Route::post('/owner/salons', [Ownere::class, 'storeSalon']);
    Route::patch('/owner/salons/{salon}/general-info', [Ownere::class, 'updateSalonGeneralInfo']);
    Route::delete('/owner/salons/{salon}', [Ownere::class, 'deleteSalon']);
    Route::get('/superadmin/approvals/owners', [Ownere::class, 'pendingOwners']);
    Route::patch('/superadmin/approvals/owners/{owner}', [Ownere::class, 'reviewOwner']);
    Route::get('/superadmin/approvals/users', [UserApprovalController::class, 'pendingUsers']);
    Route::patch('/superadmin/approvals/users/{user}', [UserApprovalController::class, 'reviewUser']);
    Route::get('/superadmin/salons', [Ownere::class, 'superadminSalons']);
    Route::patch('/superadmin/salons/{salon}/approval', [Ownere::class, 'reviewSalon']);
    Route::delete('/superadmin/salons/{salon}', [Ownere::class, 'deleteSalonAsSuperAdmin']);
    Route::post('/owner/salons/{salon}/services', [Services::class, 'store']);
    Route::patch('/owner/salons/{salon}/services/{service}', [Services::class, 'update']);
    Route::delete('/owner/salons/{salon}/services/{service}', [Services::class, 'destroy']);
    Route::post('/owner/salons/{salon}/galleries', [GalleryController::class, 'store']);
    Route::delete('/owner/salons/{salon}/galleries/{gallery}', [GalleryController::class, 'destroy']);
    Route::post('/owner/salons/{salon}/packs', [PackController::class, 'store']);
    Route::patch('/owner/salons/{salon}/packs/{pack}', [PackController::class, 'update']);
    Route::delete('/owner/salons/{salon}/packs/{pack}', [PackController::class, 'destroy']);
    Route::get('/owner/offers', [OfferController::class, 'index']);
    Route::get('/owner/offers/{offer}', [OfferController::class, 'show']);
    Route::post('/owner/offers', [OfferController::class, 'store']);
    Route::patch('/owner/offers/{offer}', [OfferController::class, 'update']);
    Route::delete('/owner/offers/{offer}', [OfferController::class, 'destroy']);
    Route::post('/offers/{offer}/demandes', [OfferController::class, 'submitDemande']);
    Route::get('/offers/{offer}/my-demande', [OfferController::class, 'myDemande']);
    Route::delete('/offers/{offer}/demandes/my', [OfferController::class, 'cancelMyDemande']);
    Route::patch('/owner/offers/{offer}/demandes/{demande}/status', [OfferController::class, 'updateDemandeStatus']);
    Route::get('/offers/demandes/my', [OfferController::class, 'myDemandes']);
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllAsRead']);
    Route::patch('/notifications/{notificationId}/read', [NotificationController::class, 'markAsRead']);
    Route::delete('/notifications', [NotificationController::class, 'destroyAll']);
    Route::delete('/notifications/{notificationId}', [NotificationController::class, 'destroy']);
    Route::get('/reservations/my', [ReservationController::class, 'myReservations']);
    Route::patch('/reservations/{reservation}/status', [ReservationController::class, 'updateStatus']);
    Route::post('/salons/{salon}/reservations', [ReservationController::class, 'store']);
    Route::post('/freelancers/{freelancer}/reservations', [ReservationController::class, 'storeFreelancer']);
    Route::post('/salons/{salon}/reviews', [ReviewController::class, 'storeSalon']);
    Route::post('/freelancers/{freelancer}/reviews', [ReviewController::class, 'storeFreelancer']);
    Route::post('/onboarding/freelancer', [OnboardingController::class, 'upsertFreelancer']);
    Route::post('/onboarding/owner', [OnboardingController::class, 'upsertOwner']);
    Route::post('/email/verification-notification', [AuthController::class, 'resendVerificationEmail'])
        ->middleware('throttle:6,1');
    Route::post('/logout', [AuthController::class, 'logout']);
});
