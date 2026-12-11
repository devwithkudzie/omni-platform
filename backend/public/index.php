<?php

declare(strict_types=1);

// Local PHP dev server only: uploaded pictures are plain files (Apache serves
// them directly on cPanel).
if (PHP_SAPI === 'cli-server') {
    $requested = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    if (str_starts_with($requested, '/uploads/') && !str_contains($requested, '..') && is_file(dirname(__DIR__) . $requested)) {
        return false;
    }
}

spl_autoload_register(static function (string $class): void {
    $prefix = 'OmniContact\\';

    if (!str_starts_with($class, $prefix)) {
        return;
    }

    $relative = str_replace('\\', '/', substr($class, strlen($prefix)));
    $file = dirname(__DIR__) . '/src/' . $relative . '.php';

    if (is_file($file)) {
        require $file;
    }
});

use OmniContact\Http\Cors;
use OmniContact\Http\Response;

// Zoho CRM and mail keys written by the deploy zip (scripts/build-cpanel-public-html.mjs).
// They're env values, which config/app.php reads before the cms constants.
$serverConfig = dirname(__DIR__) . '/config/server.local.php';
if (is_file($serverConfig)) {
    require_once $serverConfig;
}

// Bridge credentials from the legacy CMS bootstrap (DB, mail) when it's present
// alongside this router, so both systems share one source of truth for secrets.
$legacyConfig = dirname(__DIR__) . '/cms/config.php';
if (is_file($legacyConfig)) {
    require_once $legacyConfig;
}

$config = require dirname(__DIR__) . '/config/app.php';
Cors::apply($config['allowed_origins']);

$routes = require dirname(__DIR__) . '/routes/api.php';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

// Never run the CMS on a public server with the development sign-in secret:
// anyone could forge a session with it. Sign-in and admin requests stop here
// until the server defines its own JWT_SECRET (config/server.local.php).
$localHost = in_array(strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]), ['localhost', '127.0.0.1'], true);
if (!$localHost && strlen($config['jwt_secret']) < 32 && preg_match('#^/api/v1/(auth|admin|account)(/|$)#', $path)) {
    Response::error('CMS_NOT_CONFIGURED', 'The CMS sign-in is not set up on this server yet (JWT_SECRET is missing).', 503);
    exit;
}

// Unexpected errors: logged in full on the server, answered with a safe message.
// Database problems say which setting to check (never any password).
set_exception_handler(static function (\Throwable $error): void {
    error_log('[omni-api] ' . get_class($error) . ': ' . $error->getMessage() . ' in ' . $error->getFile() . ':' . $error->getLine());

    if ($error instanceof \PDOException) {
        $code = (string) ($error->errorInfo[1] ?? $error->getCode());
        $hints = [
            '1045' => 'access denied: check DB_USER and DB_PASS, and that the user is added to the database',
            '1044' => 'the database user is not allowed to use this database: add the user to it with All Privileges',
            '1049' => 'unknown database: check DB_NAME',
            '2002' => 'cannot reach the database server: check DB_HOST (usually localhost)',
            '1146' => 'a table is missing: import the database setup SQL',
            '1142' => 'the database user lacks a permission: give it All Privileges',
        ];
        Response::error('DATABASE_ERROR', 'Database problem (' . $code . '): ' . ($hints[$code] ?? 'see the server error log') . '.', 500);
        return;
    }

    Response::error('SERVER_ERROR', 'Something went wrong on the server. Please try again.', 500);
});

foreach ($routes as $route) {
    if ($route['method'] !== $method) {
        continue;
    }

    if (preg_match($route['pattern'], $path, $matches)) {
        $params = array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY);
        $route['handler']($params, $config);
        exit;
    }
}

Response::error('NOT_FOUND', 'The requested endpoint does not exist.', 404);
