<h1>New message from the Elsewhere website</h1>
<p><strong>From:</strong> {{ $inquiry->name }} ({{ $inquiry->email }})</p>
<p><strong>Subject:</strong> {{ $inquiry->subject }}</p>
<p><strong>Message:</strong></p>
<p>{!! nl2br(e($inquiry->message)) !!}</p>
