<h1>We’ve received your trip request</h1>
<p>Hi {{ $reservation->customer_name }},</p>
<p>Thanks for your interest in <strong>{{ $reservation->tourPackage->title }}</strong> in {{ $reservation->tourPackage->destination->name }}.</p>
<p>We’ve saved your request for {{ $reservation->guests }} {{ \Illuminate\Support\Str::plural('guest', $reservation->guests) }}@if ($reservation->preferred_departure_date) with a preferred date of {{ $reservation->preferred_departure_date->format('F j, Y') }}@endif.</p>
<p>Our travel team will contact you to discuss availability. Your trip is not confirmed yet, and no payment has been taken.</p>
