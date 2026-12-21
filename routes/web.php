<?php

use App\Http\Controllers\CatalogController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InventarisController;
use App\Http\Controllers\MaintenanceController;
use App\Http\Controllers\UnitController;
use App\Http\Controllers\UserController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

// '/' menyesuaikan domain: admin.localhost -> /login atau /dashboard, selain itu -> Katalog
Route::get('/', function (Request $request) {
    $adminDomain = strtolower((string) config('app.admin_domain', 'admin.localhost'));

    if (strtolower($request->getHost()) === $adminDomain) {
        return Auth::check()
            ? redirect('/dashboard')
            : redirect('/login');
    }

    return app(CatalogController::class)->index($request);
})->name('home');

// Katalog Publik (hanya bisa diakses di non-admin via RestrictByDomain)
Route::get('/katalog', [CatalogController::class, 'index'])->name('catalog.index');
Route::get('/katalog/{unit}', [CatalogController::class, 'show'])->name('catalog.show');

// Panel Internal (hanya bisa diakses di admin.localhost via RestrictByDomain)
Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::resource('users', UserController::class);
    Route::resource('units', UnitController::class)->except(['show']);

    // Modul 2: Maintenance & Export PDF
    Route::get('/maintenances/{maintenance}/pdf', [MaintenanceController::class, 'exportPdf'])
        ->name('maintenances.pdf');
    Route::resource('maintenances', MaintenanceController::class);

    Route::resource('inventaris', InventarisController::class)
        ->parameters(['inventaris' => 'inventaris']);
});

require __DIR__.'/settings.php';