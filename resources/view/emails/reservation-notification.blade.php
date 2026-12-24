<h1>New trip request</h1>
<p><strong>Trip:</strong> {{ $reservation->tourPackage->title }}</p>
<p><strong>Name:</strong> {{ $reservation->customer_name }}</p>
<p><strong>Email:</strong> {{ $reservation->email }}</p>
@if ($reservation->phone)<p><strong>Phone:</strong> {{ $reservation->phone }}</p>@endif
<p><strong>Guests:</strong> {{ $reservation->guests }}</p>
<p><strong>Preferred date:</strong> {{ $reservation->preferred_departure_date?->format('F j, Y') ?? 'Not specified' }}</p>
@if ($reservation->note)<p><strong>Note:</strong><br>{!! nl2br(e($reservation->note)) !!}</p>@endif
<p>Request status: {{ ucfirst($reservation->status) }}. This request is not yet a confirmed booking.</p>
