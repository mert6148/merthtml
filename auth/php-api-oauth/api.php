<?php

namespace App\Http\Controllers;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response as ClientResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use JsonException;

class ApiController extends Controller
{
    public function getData(Request $request): JsonResponse
    {
        $accessToken = $request->bearerToken();
        if ($accessToken === null || trim($accessToken) === '') {
            return $this->error('Unauthorized', 401);
        }

        $url = config('services.oauth.data_url');
        if (!$this->isConfiguredUrl($url)) {
            Log::error('OAuth data provider URL is not configured.');

            return $this->error('API service is not configured', 503);
        }

        try {
            $upstream = Http::acceptJson()
                ->withToken($accessToken)
                ->connectTimeout(3)
                ->timeout(10)
                ->withOptions(['allow_redirects' => false])
                ->get($url);
        } catch (ConnectionException) {
            Log::warning('OAuth data provider is unavailable.');

            return $this->error('Upstream API is unavailable', 502);
        }

        return $this->forwardJson($upstream, 'Upstream API request failed');
    }

    public function refreshToken(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'refresh_token' => ['required', 'string', 'max:4096'],
        ]);

        $url = config('services.oauth.token_url');
        $clientId = config('services.oauth.client_id');
        $clientSecret = config('services.oauth.client_secret');
        if (
            !$this->isConfiguredUrl($url)
            || !is_string($clientId)
            || $clientId === ''
            || !is_string($clientSecret)
            || $clientSecret === ''
        ) {
            Log::error('OAuth token provider configuration is incomplete.');

            return $this->error('Token service is not configured', 503);
        }

        try {
            $upstream = Http::asForm()
                ->acceptJson()
                ->connectTimeout(3)
                ->timeout(10)
                ->withOptions(['allow_redirects' => false])
                ->post($url, [
                    'grant_type' => 'refresh_token',
                    'refresh_token' => $validated['refresh_token'],
                    'client_id' => $clientId,
                    'client_secret' => $clientSecret,
                ]);
        } catch (ConnectionException) {
            Log::warning('OAuth token provider is unavailable.');

            return $this->error('Token provider is unavailable', 502);
        }

        return $this->forwardJson($upstream, 'Token refresh was rejected');
    }

    private function forwardJson(ClientResponse $upstream, string $failureMessage): JsonResponse
    {
        if (!$upstream->successful()) {
            Log::warning('OAuth upstream request failed.', [
                'status' => $upstream->status(),
            ]);

            $status = $upstream->status();
            $publicStatus = $status >= 400 && $status < 500 ? $status : 502;

            return $this->error($failureMessage, $publicStatus);
        }

        if ($upstream->status() === 204) {
            return response()->json(null, 204);
        }

        try {
            $payload = json_decode($upstream->body(), true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            Log::warning('OAuth upstream returned an invalid JSON response.', [
                'status' => $upstream->status(),
            ]);

            return $this->error('Upstream API returned an invalid response', 502);
        }

        return response()->json($payload, $upstream->status());
    }

    private function isConfiguredUrl(mixed $url): bool
    {
        if (!is_string($url) || filter_var($url, FILTER_VALIDATE_URL) === false) {
            return false;
        }

        $parts = parse_url($url);
        if (
            !is_array($parts)
            || !isset($parts['scheme'], $parts['host'])
            || isset($parts['user'])
            || isset($parts['pass'])
            || isset($parts['fragment'])
        ) {
            return false;
        }

        $scheme = strtolower($parts['scheme']);
        $host = strtolower(trim($parts['host'], '[]'));
        $isLocalHttp = $scheme === 'http'
            && in_array($host, ['localhost', '127.0.0.1', '::1'], true);

        return $scheme === 'https' || $isLocalHttp;
    }

    private function error(string $message, int $status): JsonResponse
    {
        return response()->json(['error' => $message], $status);
    }
}
