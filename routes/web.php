<?php

use App\Http\Controllers\ArmyListController;
use App\Http\Controllers\ArmyListDuplicateController;
use App\Http\Controllers\ArmyListPrintController;
use App\Http\Controllers\ArmyListShareController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\PlayController;
use App\Http\Controllers\SharedArmyListController;
use App\Http\Controllers\SharedArmyListCopyController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

Route::get('builder', [ArmyListController::class, 'create'])->name('armies.create');
// Print the army in the builder without saving it; the army travels in the query string.
Route::get('builder/print', [ArmyListPrintController::class, 'draft'])->name('armies.draft.print');

// Play mode. The bare page continues the game on this device and is what the service worker keeps for offline use.
Route::get('play', [PlayController::class, 'index'])->name('play');
Route::get('builder/play', [PlayController::class, 'draft'])->name('armies.draft.play');

// The guided first round for new players.
Route::inertia('learn', 'Learn')->name('learn');

// Scan the QR code of a shared army with the camera.
Route::inertia('scan', 'armies/Scan')->name('scan');

// Public, read-only links; a revoked link has no token and returns 404.
Route::get('shared/{armyList:share_token}', [SharedArmyListController::class, 'show'])->name('armies.shared');
Route::get('shared/{armyList:share_token}/qr.svg', [SharedArmyListController::class, 'qr'])->name('armies.shared.qr');
Route::get('shared/{armyList:share_token}/print', [ArmyListPrintController::class, 'shared'])->name('armies.shared.print');
Route::get('shared/{armyList:share_token}/play', [PlayController::class, 'shared'])->name('armies.shared.play');

Route::middleware(['auth', 'verified'])->group(function () {
    // Where Fortify sends you after logging in, registering or verifying your email.
    Route::redirect('dashboard', '/')->name('dashboard');

    Route::resource('armies', ArmyListController::class)
        ->only(['store', 'edit', 'update', 'destroy'])
        ->parameters(['armies' => 'armyList']);

    Route::get('armies/{armyList}/print', [ArmyListPrintController::class, 'show'])->name('armies.print');
    Route::get('armies/{armyList}/play', [PlayController::class, 'show'])->name('armies.play');

    Route::post('armies/{armyList}/duplicate', [ArmyListDuplicateController::class, 'store'])->name('armies.duplicate');
    Route::post('shared/{armyList:share_token}/copy', [SharedArmyListCopyController::class, 'store'])->name('armies.shared.copy');
    Route::post('armies/{armyList}/share', [ArmyListShareController::class, 'store'])->name('armies.share.store');
    Route::delete('armies/{armyList}/share', [ArmyListShareController::class, 'destroy'])->name('armies.share.destroy');
});

require __DIR__.'/settings.php';
