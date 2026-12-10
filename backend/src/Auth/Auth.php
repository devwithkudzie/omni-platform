<?php

namespace OmniContact\Auth;

use OmniContact\Database\Connection;
use OmniContact\Http\Request;
use OmniContact\Http\Response;
use PDO;

final class Auth
{
    private const ADMIN_COLUMNS = 'id, email, name, role, responsibilities, created_at, must_change_password, mfa_required, mfa_enabled, token_version';

    // The signed-in admin for a fully signed-in session, or stops the request.
    // A session ends when the password or two-factor is reset (token version),
    // and is refused while the account still has to set its password or
    // two-factor sign-in.
    public static function admin(array $config): array
    {
        $payload = self::payload($config);

        if (!empty($payload['stage'])) {
            self::deny();
        }

        $admin = self::load($config, (int) $payload['sub']);

        if ((int) ($payload['tv'] ?? 0) !== (int) $admin['token_version']) {
            self::deny();
        }

        if ((int) $admin['must_change_password'] === 1
            || ((int) $admin['mfa_required'] === 1 && (int) $admin['mfa_enabled'] !== 1)
            || ((int) $admin['mfa_enabled'] === 1 && empty($payload['mfa']))) {
            Response::error('SETUP_REQUIRED', 'Please sign in again to finish setting up your account.', 401);
            exit;
        }

        return self::publicFields($admin);
    }

    // The admin behind a login step token (stage: change_password, mfa_setup or mfa).
    public static function challenge(array $config, string $token, array $stages): array
    {
        $payload = TokenService::verify($token, $config['jwt_secret']);
        if (!$payload || !in_array($payload['stage'] ?? '', $stages, true)) {
            Response::error('SESSION_EXPIRED', 'This sign-in has expired. Please sign in again.', 401);
            exit;
        }

        $admin = self::load($config, (int) $payload['sub']);
        if ((int) ($payload['tv'] ?? 0) !== (int) $admin['token_version']) {
            Response::error('SESSION_EXPIRED', 'This sign-in has expired. Please sign in again.', 401);
            exit;
        }
        $admin['_remember'] = !empty($payload['rm']);

        return $admin;
    }

    public static function publicFields(array $admin): array
    {
        return [
            'id' => (int) $admin['id'],
            'email' => $admin['email'],
            'name' => $admin['name'],
            'role' => $admin['role'],
            'responsibilities' => $admin['responsibilities'] ?? null,
            'created_at' => $admin['created_at'] ?? null,
            'mfaEnabled' => (int) ($admin['mfa_enabled'] ?? 0) === 1,
            'mfaRequired' => (int) ($admin['mfa_required'] ?? 0) === 1,
        ];
    }

    private static function payload(array $config): array
    {
        $token = Request::bearerToken();
        $payload = $token ? TokenService::verify($token, $config['jwt_secret']) : null;
        if (!$payload) {
            self::deny();
        }

        return $payload;
    }

    private static function load(array $config, int $id): array
    {
        $pdo = Connection::make($config);
        AdminSecurity::ensureSchema($pdo);
        $stmt = $pdo->prepare('SELECT ' . self::ADMIN_COLUMNS . ' FROM admins WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $admin = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$admin) {
            self::deny();
        }

        $admin['id'] = (int) $admin['id'];
        return $admin;
    }

    private static function deny(): void
    {
        Response::error('UNAUTHENTICATED', 'A valid admin token is required.', 401);
        exit;
    }
}
