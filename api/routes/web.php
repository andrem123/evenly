<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => ['name' => 'Evenly API', 'docs' => 'See README.md; endpoints live under /api']);
