<?php

namespace OmniContact\Controllers;

use OmniContact\Auth\AdminSecurity;
use OmniContact\Auth\Auth;
use OmniContact\Database\Connection;
use OmniContact\Http\Request;
use OmniContact\Http\Response;

// Administration › Users (super admins only). New users get a temporary
// password, shown once to the super admin, which must be changed at first
// sign-in; two-factor sign-in is required for them by default.
final class UserController
{
    private const ROLES = ['super_admin', 'manager', 'author'];
    private const COLUMNS = 'id, email, name, role, responsibilities, created_by, created_at, must_change_password, mfa_required, mfa_enabled, password_changed_at, locked_until';

    public static function index(array $params, array $config): void
    {
        self::authorize($config);

        $pdo = Connection::make($config);
        $stmt = $pdo->query('SELECT ' . self::COLUMNS . ' FROM admins ORDER BY created_at DESC');

        Response::json(['users' => array_map([self::class, 'normalize'], $stmt->fetchAll())]);
    }

    public static function create(array $params, array $config): void
    {
        $admin = self::authorize($config);
        $input = Request::json();
        $email = trim($input['email'] ?? '');
        $name = trim($input['name'] ?? '');
        $role = self::role($input['role'] ?? 'manager');
        $mfaRequired = array_key_exists('mfaRequired', $input) ? (bool) $input['mfaRequired'] : true;

        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('VALIDATION_ERROR', 'A valid email is required.', 422);
            return;
        }
        if ($name === '') {
            Response::error('VALIDATION_ERROR', 'Enter the person\'s name.', 422);
            return;
        }

        $temporary = AdminSecurity::temporaryPassword();
        $pdo = Connection::make($config);

        try {
            $pdo->prepare(
                'INSERT INTO admins (email, name, role, password_hash, responsibilities, created_by, created_at, must_change_password, mfa_required)
                 VALUES (?, ?, ?, ?, ?, ?, NOW(), 1, ?)'
            )->execute([
                $email,
                $name,
                $role,
                password_hash($temporary, PASSWORD_DEFAULT),
                self::responsibilities($input['responsibilities'] ?? null),
                $admin['id'],
                $mfaRequired ? 1 : 0,
            ]);
        } catch (\PDOException $e) {
            self::saveFailed($e);
            return;
        }

        Response::json(['id' => (int) $pdo->lastInsertId(), 'temporaryPassword' => $temporary], 201);
    }

    public static function update(array $params, array $config): void
    {
        $admin = self::authorize($config);
        $id = (int) $params['id'];
        $input = Request::json();

        if ($id === (int) $admin['id'] && isset($input['role']) && $input['role'] !== $admin['role']) {
            Response::error('VALIDATION_ERROR', 'You cannot change your own role.', 422);
            return;
        }

        $fields = [];
        $values = [];

        if (array_key_exists('email', $input)) {
            $email = trim($input['email'] ?? '');
            if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                Response::error('VALIDATION_ERROR', 'A valid email is required.', 422);
                return;
            }
            $fields[] = 'email = ?';
            $values[] = $email;
        }

        if (array_key_exists('name', $input)) {
            $fields[] = 'name = ?';
            $values[] = trim($input['name'] ?? '') ?: null;
        }

        if (array_key_exists('role', $input)) {
            $fields[] = 'role = ?';
            $values[] = self::role($input['role']);
        }

        if (array_key_exists('mfaRequired', $input)) {
            $fields[] = 'mfa_required = ?';
            $values[] = $input['mfaRequired'] ? 1 : 0;
        }

        if (array_key_exists('responsibilities', $input)) {
            $fields[] = 'responsibilities = ?';
            $values[] = self::responsibilities($input['responsibilities']);
        }

        if (!$fields) {
            Response::error('VALIDATION_ERROR', 'No fields were provided.', 422);
            return;
        }

        $values[] = $id;
        $pdo = Connection::make($config);

        try {
            $pdo->prepare('UPDATE admins SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($values);
        } catch (\PDOException $e) {
            self::saveFailed($e);
            return;
        }

        Response::json(['success' => true]);
    }

    // New temporary password; signs the user out everywhere and makes them
    // choose a new password at next sign-in.
    public static function resetPassword(array $params, array $config): void
    {
        $admin = self::authorize($config);
        $id = (int) $params['id'];
        if ($id === (int) $admin['id']) {
            Response::error('VALIDATION_ERROR', 'Change your own password in Settings.', 422);
            return;
        }

        $temporary = AdminSecurity::temporaryPassword();
        $pdo = Connection::make($config);
        $stmt = $pdo->prepare(
            'UPDATE admins SET password_hash = ?, must_change_password = 1, failed_attempts = 0, locked_until = NULL, token_version = token_version + 1 WHERE id = ?'
        );
        $stmt->execute([password_hash($temporary, PASSWORD_DEFAULT), $id]);

        if ($stmt->rowCount() === 0) {
            Response::error('NOT_FOUND', 'User not found.', 404);
            return;
        }

        Response::json(['temporaryPassword' => $temporary]);
    }

    // For a lost phone: two-factor is set up again at next sign-in (if required).
    public static function resetMfa(array $params, array $config): void
    {
        self::authorize($config);
        $pdo = Connection::make($config);
        $stmt = $pdo->prepare(
            'UPDATE admins SET mfa_enabled = 0, mfa_secret = NULL, mfa_pending_secret = NULL, mfa_last_step = NULL, token_version = token_version + 1 WHERE id = ?'
        );
        $stmt->execute([(int) $params['id']]);

        if ($stmt->rowCount() === 0) {
            Response::error('NOT_FOUND', 'User not found.', 404);
            return;
        }

        Response::json(['success' => true]);
    }

    public static function delete(array $params, array $config): void
    {
        $admin = self::authorize($config);
        $id = (int) $params['id'];

        if ($id === (int) $admin['id']) {
            Response::error('VALIDATION_ERROR', 'You cannot delete your own account.', 422);
            return;
        }

        $pdo = Connection::make($config);
        $pdo->prepare('DELETE FROM admins WHERE id = ?')->execute([$id]);

        Response::json(['success' => true]);
    }

    // Only a real duplicate (MySQL 1062) is reported as "already exists"; any
    // other database error is logged and reported as such.
    private static function saveFailed(\PDOException $e): void
    {
        if ((int) ($e->errorInfo[1] ?? 0) === 1062) {
            Response::error('DUPLICATE_EMAIL', 'A user with that email already exists.', 409);
            return;
        }
        error_log('[omni-api] user save failed: ' . $e->getMessage());
        Response::error('SAVE_FAILED', 'The user could not be saved (database error ' . ($e->errorInfo[1] ?? $e->getCode()) . ').', 500);
    }

    private static function authorize(array $config): array
    {
        $admin = Auth::admin($config);

        if ($admin['role'] !== 'super_admin') {
            Response::error('FORBIDDEN', 'Only super admins can manage users.', 403);
            exit;
        }

        return $admin;
    }

    private static function role(string $role): string
    {
        return in_array($role, self::ROLES, true) ? $role : 'author';
    }

    private static function responsibilities(mixed $value): ?string
    {
        if ($value === null || $value === '' || !is_array($value)) {
            return null;
        }

        return json_encode(array_values($value), JSON_UNESCAPED_SLASHES);
    }

    private static function normalize(array $user): array
    {
        $decoded = json_decode($user['responsibilities'] ?? '[]', true);

        return [
            'id' => (int) $user['id'],
            'email' => $user['email'],
            'name' => $user['name'],
            'role' => $user['role'],
            'responsibilities' => is_array($decoded) ? $decoded : [],
            'created_by' => $user['created_by'] !== null ? (int) $user['created_by'] : null,
            'created_at' => $user['created_at'],
            'mustChangePassword' => (int) $user['must_change_password'] === 1,
            'mfaRequired' => (int) $user['mfa_required'] === 1,
            'mfaEnabled' => (int) $user['mfa_enabled'] === 1,
            'passwordChangedAt' => $user['password_changed_at'],
            'locked' => !empty($user['locked_until']) && strtotime($user['locked_until']) > time(),
        ];
    }
}
