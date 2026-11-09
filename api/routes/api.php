<?php

use App\Http\Controllers\BalanceController;
use App\Http\Controllers\CategoryStatsController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\GroupController;
use App\Http\Controllers\MemberController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('health', function () {
    DB::connection()->getPdo();

    return ['status' => 'ok'];
});

Route::apiResource('groups', GroupController::class);
Route::apiResource('groups.members', MemberController::class)->shallow();
Route::apiResource('groups.expenses', ExpenseController::class)->shallow();

Route::get('groups/{group}/balances', BalanceController::class);
Route::get('groups/{group}/stats/categories', CategoryStatsController::class);
