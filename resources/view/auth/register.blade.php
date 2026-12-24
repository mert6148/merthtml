@extends('layouts.app')

@section('title', 'Create your account')
@section('meta_description', 'Create an Elsewhere Travel account to plan your next trip.')

@section('content')
    <section class="page-heading">
        <div class="container">
            <span class="eyebrow">YOUR NEXT JOURNEY STARTS HERE</span>
            <h1>Create your <em>account.</em></h1>
            <p>Save a little space for your next favorite place. Your details stay private and are only used to manage your account.</p>
        </div>
    </section>

    <section class="section contact-section">
        <div class="container">
            <div class="contact-form-wrap auth-form-wrap">
                <form class="contact-form" method="POST" action="{{ route('register.store') }}">
                    @csrf

                    <div class="form-row">
                        <label for="name">Name</label>
                        <input id="name" name="name" type="text" value="{{ old('name') }}" autocomplete="name" minlength="2" maxlength="255" required autofocus>
                        @error('name')<span class="field-error">{{ $message }}</span>@enderror
                    </div>

                    <div class="form-row">
                        <label for="email">Email address</label>
                        <input id="email" name="email" type="email" value="{{ old('email') }}" autocomplete="email" maxlength="255" required>
                        @error('email')<span class="field-error">{{ $message }}</span>@enderror
                    </div>

                    <div class="form-row">
                        <label for="password">Password</label>
                        <input id="password" name="password" type="password" autocomplete="new-password" minlength="12" required>
                        <span class="optional-label">Use at least 12 characters.</span>
                        @error('password')<span class="field-error">{{ $message }}</span>@enderror
                    </div>

                    <div class="form-row">
                        <label for="password_confirmation">Confirm password</label>
                        <input id="password_confirmation" name="password_confirmation" type="password" autocomplete="new-password" minlength="12" required>
                    </div>

                    <button class="button button-dark" type="submit">Create account <span aria-hidden="true">↗</span></button>
                </form>
            </div>
        </div>
    </section>
@endsection
