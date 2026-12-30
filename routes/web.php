<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;

Route::view('/', 'welcome')->name('home');
Route::redirect('/index', '/')->name('index');
Route::redirect('/welcome', '/')->name('welcome');

Route::view('/register', 'auth.register')->name('register');

Route::fallback(function () {
    abort(404);
});
