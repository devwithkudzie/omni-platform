<?php

namespace OmniContact\Http;

final class Request
{
    public static function json(): array
    {
        $raw = file_get_contents('php://input');

        if ($raw === false || trim($raw) === '') {
            return [];
        }

        $payload = json_decode($raw, true);
        return is_array($payload) ? $payload : [];
    }

    public static function bearerToken(): ?string
    {
        // Some cPanel PHP setups drop the Authorization header; the site's
        // .htaccess passes it on, and after its internal rewrite to the API it
        // arrives as REDIRECT_HTTP_AUTHORIZATION.
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

        if (!$header && function_exists('apache_request_headers')) {
            $headers = apache_request_headers();
            $header = $headers['Authorization'] ?? $headers['authorization'] ?? '';
        }

        if (!preg_match('/^Bearer\s+(.+)$/i', $header, $matches)) {
            return null;
        }

        return trim($matches[1]);
    }
}
