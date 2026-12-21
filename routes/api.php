<?php

use App\Http\Controllers\API\DashboardController;
use App\Http\Controllers\API\InventarisControllerApi;
use App\Http\Controllers\API\MaintenanceControllerApi;
use App\Http\Controllers\API\UnitControllerApi;
use App\Http\Controllers\AuthController;
use App\Http\Middleware\EnsureMobileRole;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

// Endpoint login (dibatasi SPV/Supervisor & Owner di AuthController)
Route::post('/login', [AuthController::class, 'login']);

// Proxy media public agar foto aman dari CORS saat dites di Flutter Web (Chrome)
Route::get('/media/{path}', function (string $path) {
    $cleanPath = ltrim(str_replace('\\', '/', $path), '/');

    if (
        str_contains($cleanPath, '..')
        || ! preg_match('#^(units|maintenances|inventaris)/#', $cleanPath)
        || ! Storage::disk('public')->exists($cleanPath)
    ) {
        abort(404);
    }

    return response()->file(Storage::disk('public')->path($cleanPath));
})->where('path', '.*')->name('api.media');

// Unduh PDF lewat Temporary Signed URL (berlaku 5 menit, tanpa perlu header token di browser)
Route::get('/maintenances/{maintenance}/pdf-download', [MaintenanceControllerApi::class, 'downloadPdf'])
    ->middleware('signed')
    ->name('api.maintenances.pdf.download');

// Route terproteksi Sanctum + khusus SPV / Supervisor / Owner
Route::middleware(['auth:sanctum', EnsureMobileRole::class])->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);

    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Maintenance (lihat, filter, approval, dan PDF)
    Route::get('/maintenances/search', [MaintenanceControllerApi::class, 'search']);
    Route::get('/maintenances', [MaintenanceControllerApi::class, 'index']);
    Route::get('/maintenances/{maintenance}', [MaintenanceControllerApi::class, 'show']);
    Route::patch('/maintenances/{maintenance}/approval', [MaintenanceControllerApi::class, 'approval']);
    Route::get('/maintenances/{maintenance}/pdf-url', [MaintenanceControllerApi::class, 'pdfUrl']);
    Route::get('/maintenances/{maintenance}/pdf', [MaintenanceControllerApi::class, 'downloadPdf']);

    // Manajemen Unit (read-only)
    Route::get('/units', [UnitControllerApi::class, 'index']);
    Route::get('/units/{unit}', [UnitControllerApi::class, 'show']);

    // Inventaris (Owner read-only, SPV/Supervisor audit kondisi & keterangan)
    Route::get('/inventaris', [InventarisControllerApi::class, 'index']);
    Route::get('/inventaris/{inventaris}', [InventarisControllerApi::class, 'show']);
    Route::patch('/inventaris/{inventaris}', [InventarisControllerApi::class, 'audit']);
});