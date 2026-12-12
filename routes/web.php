<?php

use App\Http\Controllers\ArmyListController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'Welcome')->name('home');

Route::get('builder', [ArmyListController::class, 'create'])->name('armies.create');

Route::middleware(['auth', 'verified'])->group(function () {
    // Login and e-mail verification land on /dashboard; the builder is the home screen.
    Route::redirect('dashboard', '/builder')->name('dashboard');

    Route::resource('armies', ArmyListController::class)
        ->only(['store', 'edit', 'update', 'destroy'])
        ->parameters(['armies' => 'armyList']);
});

require __DIR__.'/settings.php';
