<?php

namespace OmniContact\Controllers;

use OmniContact\Auth\AdminSecurity;
use OmniContact\Auth\Auth;
use OmniContact\Auth\TokenService;
use OmniContact\Database\Connection;
use OmniContact\Http\Request;
use OmniContact\Http\Response;
use PDO;

// Sign-in, step by step:
//   1. email + password                       POST /auth/login
//   2. new password (temporary password)     POST /auth/first-password
//   3. set up two-factor (QR code)            POST /auth/mfa/setup + /auth/mfa/confirm
//      or enter the 6-digit code              POST /auth/mfa/verify
// Each step that isn't the last returns { stage, challenge }: a short-lived
// token that only works for the next step. The last returns { token, admin }.
final class AuthController
{
    private const CHALLENGE_TTL = 900;

    public static function login(array $params, array $config): void
    {
        $input = Request::json();
        $email = trim($input['email'] ?? '');
        $password = $input['password'] ?? '';
        $remember = (bool) ($input['remember'] ?? true);

        if ($email === '' || $password === '') {
            Response::error('VALIDATION_ERROR', 'Email and password are required.', 422);
            return;
        }

        $pdo = Connection::make($config);
        AdminSecurity::ensureSchema($pdo);
        $stmt = $pdo->prepare('SELECT * FROM admins WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $admin = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($admin) {
            AdminSecurity::assertNotLocked($admin);
        }

        if (!$admin || !password_verify($password, $admin['password_hash'])) {
            if ($admin) {
                AdminSecurity::recordFailure($pdo, (int) $admin['id']);
            }
            Response::error('INVALID_CREDENTIALS', 'Invalid email or password.', 401);
            return;
        }

        AdminSecurity::clearFailures($pdo, (int) $admin['id']);
        self::nextStep($admin, $config, $remember);
    }

    // Step 2: replace the temporary password.
    public static function firstPassword(array $params, array $config): void
    {
        $input = Request::json();
        $admin = Auth::challenge($config, (string) ($input['challenge'] ?? ''), ['change_password']);
        $pdo = Connection::make($config);

        $hash = self::passwordHash($pdo, (int) $admin['id']);
        $problem = AdminSecurity::passwordProblem((string) ($input['newPassword'] ?? ''), $admin, $hash);
        if ($problem) {
            Response::error('VALIDATION_ERROR', $problem, 422);
            return;
        }

        $pdo->prepare(
            'UPDATE admins SET password_hash = ?, must_change_password = 0, password_changed_at = NOW(), token_version = token_version + 1 WHERE id = ?'
        )->execute([password_hash($input['newPassword'], PASSWORD_DEFAULT), $admin['id']]);

        self::nextStep(self::reload($pdo, (int) $admin['id']), $config, $admin['_remember']);
    }

    // Step 3a: create a two-factor secret to scan.
    public static function mfaSetup(array $params, array $config): void
    {
        $input = Request::json();
        $admin = Auth::challenge($config, (string) ($input['challenge'] ?? ''), ['mfa_setup']);
        Response::json(self::startMfaSetup(Connection::make($config), $admin, $config));
    }

    // Step 3b: confirm the first code from the app; two-factor is then on.
    public static function mfaConfirm(array $params, array $config): void
    {
        $input = Request::json();
        $admin = Auth::challenge($config, (string) ($input['challenge'] ?? ''), ['mfa_setup']);
        $pdo = Connection::make($config);

        if (!self::confirmMfa($pdo, $admin, (string) ($input['code'] ?? ''), $config)) {
            return;
        }

        self::issueSession(self::reload($pdo, (int) $admin['id']), $config, $admin['_remember']);
    }

    // Step 3 (two-factor already on): check the 6-digit code.
    public static function mfaVerify(array $params, array $config): void
    {
        $input = Request::json();
        $admin = Auth::challenge($config, (string) ($input['challenge'] ?? ''), ['mfa']);
        $pdo = Connection::make($config);
        $row = self::reload($pdo, (int) $admin['id']);
        AdminSecurity::assertNotLocked($row);

        $secret = AdminSecurity::decrypt($row['mfa_secret'], $config['jwt_secret']);
        $step = $secret ? AdminSecurity::verifyTotp($secret, (string) ($input['code'] ?? ''), $row['mfa_last_step'] !== null ? (int) $row['mfa_last_step'] : null) : null;
        if ($step === null) {
            AdminSecurity::recordFailure($pdo, (int) $admin['id']);
            Response::error('INVALID_CODE', 'That code is not right. Check your authenticator app and try again.', 401);
            return;
        }

        $pdo->prepare('UPDATE admins SET mfa_last_step = ?, failed_attempts = 0, locked_until = NULL WHERE id = ?')->execute([$step, $admin['id']]);
        self::issueSession($row, $config, $admin['_remember']);
    }

    public static function me(array $params, array $config): void
    {
        Response::json(['admin' => Auth::admin($config)]);
    }

    // ---------- shared with AccountController ----------

    public static function startMfaSetup(PDO $pdo, array $admin, array $config): array
    {
        $secret = AdminSecurity::newTotpSecret();
        $pdo->prepare('UPDATE admins SET mfa_pending_secret = ? WHERE id = ?')
            ->execute([AdminSecurity::encrypt($secret, $config['jwt_secret']), $admin['id']]);

        return [
            'secret' => trim(chunk_split($secret, 4, ' ')),
            'otpauthUrl' => AdminSecurity::otpauthUrl($secret, $admin['email']),
            'issuer' => AdminSecurity::ISSUER,
        ];
    }

    // Turns two-factor on when the code matches the pending secret; otherwise
    // sends the error response and returns false.
    public static function confirmMfa(PDO $pdo, array $admin, string $code, array $config): bool
    {
        $row = self::reload($pdo, (int) $admin['id']);
        AdminSecurity::assertNotLocked($row);
        $secret = AdminSecurity::decrypt($row['mfa_pending_secret'], $config['jwt_secret']);
        if (!$secret) {
            Response::error('MFA_NOT_STARTED', 'Start the two-factor setup again.', 422);
            return false;
        }

        $step = AdminSecurity::verifyTotp($secret, $code, null);
        if ($step === null) {
            AdminSecurity::recordFailure($pdo, (int) $admin['id']);
            Response::error('INVALID_CODE', 'That code is not right. Check the time on your phone and try the newest code.', 422);
            return false;
        }

        $pdo->prepare(
            'UPDATE admins SET mfa_secret = mfa_pending_secret, mfa_pending_secret = NULL, mfa_enabled = 1, mfa_last_step = ?,
                failed_attempts = 0, locked_until = NULL, token_version = token_version + 1 WHERE id = ?'
        )->execute([$step, $admin['id']]);

        return true;
    }

    public static function sessionToken(array $row, array $config, bool $remember): string
    {
        return TokenService::issue($row, $config['jwt_secret'], $remember ? 60 * 60 * 24 * 30 : 60 * 60 * 12, [
            'tv' => (int) $row['token_version'],
            'mfa' => (int) $row['mfa_enabled'] === 1,
        ]);
    }

    public static function reload(PDO $pdo, int $id): array
    {
        $stmt = $pdo->prepare('SELECT * FROM admins WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC) ?: [];
    }

    // ---------- helpers ----------

    private static function nextStep(array $row, array $config, bool $remember): void
    {
        if ((int) $row['must_change_password'] === 1) {
            $stage = 'change_password';
        } elseif ((int) $row['mfa_enabled'] === 1) {
            $stage = 'mfa';
        } elseif ((int) $row['mfa_required'] === 1) {
            $stage = 'mfa_setup';
        } else {
            self::issueSession($row, $config, $remember);
            return;
        }

        Response::json([
            'stage' => $stage,
            'challenge' => TokenService::issue($row, $config['jwt_secret'], self::CHALLENGE_TTL, [
                'stage' => $stage,
                'tv' => (int) $row['token_version'],
                'rm' => $remember,
            ]),
            'admin' => ['name' => $row['name'], 'email' => $row['email']],
        ]);
    }

    private static function issueSession(array $row, array $config, bool $remember): void
    {
        Response::json([
            'stage' => 'done',
            'token' => self::sessionToken($row, $config, $remember),
            'admin' => Auth::publicFields($row),
        ]);
    }

    private static function passwordHash(PDO $pdo, int $id): string
    {
        $stmt = $pdo->prepare('SELECT password_hash FROM admins WHERE id = ?');
        $stmt->execute([$id]);
        return (string) $stmt->fetchColumn();
    }
}
