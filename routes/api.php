<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\AdminContentController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});

Route::prefix('admin')->group(function () {
    Route::post('/login', [AdminAuthController::class, 'login'])->middleware('throttle:5,1');

    Route::middleware(['auth:sanctum', \App\Http\Middleware\EnsureAdminToken::class])->group(function () {
        Route::post('/logout', [AdminAuthController::class, 'logout']);

        Route::get('/destinations', [AdminContentController::class, 'destinations']);
        Route::post('/destinations', [AdminContentController::class, 'storeDestination']);
        Route::put('/destinations/{destination}', [AdminContentController::class, 'updateDestination']);
        Route::patch('/destinations/{destination}', [AdminContentController::class, 'updateDestination']);
        Route::delete('/destinations/{destination}', [AdminContentController::class, 'destroyDestination']);

        Route::get('/tours', [AdminContentController::class, 'tours']);
        Route::post('/tours', [AdminContentController::class, 'storeTour']);
        Route::put('/tours/{tourPackage}', [AdminContentController::class, 'updateTour']);
        Route::patch('/tours/{tourPackage}', [AdminContentController::class, 'updateTour']);
        Route::delete('/tours/{tourPackage}', [AdminContentController::class, 'destroyTour']);

        Route::get('/reservations', [AdminContentController::class, 'reservations']);
        Route::patch('/reservations/{reservation}', [AdminContentController::class, 'updateReservationStatus']);

        Route::get('/inquiries', [AdminContentController::class, 'inquiries']);
        Route::delete('/inquiries/{contactInquiry}', [AdminContentController::class, 'destroyInquiry']);
    });
});
