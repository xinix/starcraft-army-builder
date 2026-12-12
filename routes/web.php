<?php

use App\Http\Controllers\ArmyListController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'Welcome')->name('home');

Route::get('builder', [ArmyListController::class, 'create'])->name('armies.create');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [ArmyListController::class, 'index'])->name('dashboard');

    Route::resource('armies', ArmyListController::class)
        ->only(['store', 'edit', 'update', 'destroy'])
        ->parameters(['armies' => 'armyList']);
});

require __DIR__.'/settings.php';
