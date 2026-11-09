<?php

use App\Http\Controllers\BalanceController;
use App\Http\Controllers\CategoryStatsController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\GroupController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\PaymentController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('health', function () {
    DB::connection()->getPdo();

    return ['status' => 'ok'];
});

// Groups are addressed by their private slug. There is deliberately no "list groups" endpoint.
Route::apiResource('groups', GroupController::class)->except('index');

// Children are scoped: /groups/{slug}/expenses/{id} 404s if the expense belongs to another group.
Route::apiResource('groups.members', MemberController::class)->scoped();
Route::apiResource('groups.expenses', ExpenseController::class)->scoped();
Route::apiResource('groups.payments', PaymentController::class)->scoped()->only(['index', 'store', 'destroy']);

Route::get('groups/{group}/balances', BalanceController::class);
Route::get('groups/{group}/stats/categories', CategoryStatsController::class);
