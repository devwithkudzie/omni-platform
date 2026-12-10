<?php

namespace OmniContact\Controllers;

use OmniContact\Auth\AdminSecurity;
use OmniContact\Auth\Auth;
use OmniContact\Database\Connection;
use OmniContact\Http\Request;
use OmniContact\Http\Response;

// Administration › Settings: each admin manages their own name, password and
// two-factor sign-in. Changing the password or two-factor ends the account's
// other sessions; this session continues with the new token returned.
final class AccountController
{
    public static function show(array $params, array $config): void
    {
        Response::json(['admin' => Auth::admin($config)]);
    }

    public static function update(array $params, array $config): void
    {
        $admin = Auth::admin($config);
        $name = trim((string) (Request::json()['name'] ?? ''));

        if ($name === '' || mb_strlen($name) > 120) {
            Response::error('VALIDATION_ERROR', 'Enter your name (up to 120 characters).', 422);
            return;
        }

        $pdo = Connection::make($config);
        $pdo->prepare('UPDATE admins SET name = ? WHERE id = ?')->execute([$name, $admin['id']]);
        Response::json(['admin' => Auth::publicFields(AuthController::reload($pdo, $admin['id']))]);
    }

    public static function password(array $params, array $config): void
    {
        $admin = Auth::admin($config);
        $input = Request::json();
        $pdo = Connection::make($config);
        $row = AuthController::reload($pdo, $admin['id']);
        AdminSecurity::assertNotLocked($row);

        if (!password_verify((string) ($input['currentPassword'] ?? ''), $row['password_hash'])) {
            AdminSecurity::recordFailure($pdo, $admin['id']);
            Response::error('INVALID_CREDENTIALS', 'Your current password is not right.', 422);
            return;
        }

        $problem = AdminSecurity::passwordProblem((string) ($input['newPassword'] ?? ''), $row, $row['password_hash']);
        if ($problem) {
            Response::error('VALIDATION_ERROR', $problem, 422);
            return;
        }

        $pdo->prepare(
            'UPDATE admins SET password_hash = ?, password_changed_at = NOW(), failed_attempts = 0, token_version = token_version + 1 WHERE id = ?'
        )->execute([password_hash($input['newPassword'], PASSWORD_DEFAULT), $admin['id']]);

        self::respondWithSession($pdo, $admin['id'], $config);
    }

    public static function mfaSetup(array $params, array $config): void
    {
        $admin = Auth::admin($config);
        Response::json(AuthController::startMfaSetup(Connection::make($config), $admin, $config));
    }

    public static function mfaConfirm(array $params, array $config): void
    {
        $admin = Auth::admin($config);
        $pdo = Connection::make($config);
        if (AuthController::confirmMfa($pdo, $admin, (string) (Request::json()['code'] ?? ''), $config)) {
            self::respondWithSession($pdo, $admin['id'], $config);
        }
    }

    // Turning two-factor off needs the password, and isn't allowed when a super
    // admin requires it for this account.
    public static function mfaDisable(array $params, array $config): void
    {
        $admin = Auth::admin($config);
        $pdo = Connection::make($config);
        $row = AuthController::reload($pdo, $admin['id']);

        if ((int) $row['mfa_required'] === 1) {
            Response::error('FORBIDDEN', 'Two-factor sign-in is required for your account.', 403);
            return;
        }
        if (!password_verify((string) (Request::json()['password'] ?? ''), $row['password_hash'])) {
            AdminSecurity::recordFailure($pdo, $admin['id']);
            Response::error('INVALID_CREDENTIALS', 'Your password is not right.', 422);
            return;
        }

        $pdo->prepare(
            'UPDATE admins SET mfa_enabled = 0, mfa_secret = NULL, mfa_pending_secret = NULL, mfa_last_step = NULL, token_version = token_version + 1 WHERE id = ?'
        )->execute([$admin['id']]);

        self::respondWithSession($pdo, $admin['id'], $config);
    }

    private static function respondWithSession(\PDO $pdo, int $id, array $config): void
    {
        $row = AuthController::reload($pdo, $id);
        Response::json([
            'token' => AuthController::sessionToken($row, $config, true),
            'admin' => Auth::publicFields($row),
        ]);
    }
}
