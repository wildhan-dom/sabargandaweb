<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\DashboardController;
use App\Http\Controllers\AuthController;

// Route publik (tidak butuh token)
Route::post('/login', [AuthController::class, 'login']);

// Route yang dilindungi middleware Sanctum (butuh token)
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    
    // Anda juga bisa memindahkan route dashboard ke dalam sini 
    // agar hanya bisa dilihat oleh user yang sudah login
    Route::get('/dashboard', [DashboardController::class, 'index']);
});