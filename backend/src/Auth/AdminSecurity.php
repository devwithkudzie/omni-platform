<?php

namespace OmniContact\Auth;

use OmniContact\Http\Response;
use PDO;

// Account security for CMS admins: temporary passwords that must be changed on
// first login, two-factor sign-in with an authenticator app (TOTP, RFC 6238),
// lockout after repeated failures, and a token version that ends every session
// of an account when its password or two-factor is reset.
final class AdminSecurity
{
    public const MIN_PASSWORD_LENGTH = 10;
    private const MAX_FAILURES = 5;
    private const LOCK_MINUTES = 15;
    private const TOTP_PERIOD = 30;
    public const ISSUER = 'Yamurai OmniContact CMS';

    private static bool $schemaChecked = false;

    // Adds the security columns to `admins` the first time they're needed.
    // (Checked through information_schema so it works on MySQL and MariaDB.)
    public static function ensureSchema(PDO $pdo): void
    {
        if (self::$schemaChecked) {
            return;
        }

        $columns = [
            'must_change_password' => 'TINYINT(1) NOT NULL DEFAULT 0',
            'mfa_required' => 'TINYINT(1) NOT NULL DEFAULT 0',
            'mfa_enabled' => 'TINYINT(1) NOT NULL DEFAULT 0',
            'mfa_secret' => 'VARCHAR(255) NULL',
            'mfa_pending_secret' => 'VARCHAR(255) NULL',
            'mfa_last_step' => 'BIGINT NULL',
            'token_version' => 'INT NOT NULL DEFAULT 0',
            'failed_attempts' => 'INT NOT NULL DEFAULT 0',
            'locked_until' => 'DATETIME NULL',
            'password_changed_at' => 'DATETIME NULL',
        ];

        $existing = $pdo->query(
            "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'admins'"
        )->fetchAll(PDO::FETCH_COLUMN);

        foreach ($columns as $name => $definition) {
            if (!in_array($name, $existing, true)) {
                $pdo->exec("ALTER TABLE admins ADD COLUMN {$name} {$definition}");
            }
        }

        self::$schemaChecked = true;
    }

    // ---------- Passwords ----------

    // Easy to read aloud or type: no 0/O, 1/l/I. e.g. "k7Mp-x3Rt-9wQa"
    public static function temporaryPassword(): string
    {
        $alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $groups = [];
        for ($g = 0; $g < 3; $g++) {
            $chunk = '';
            for ($i = 0; $i < 4; $i++) {
                $chunk .= $alphabet[random_int(0, strlen($alphabet) - 1)];
            }
            $groups[] = $chunk;
        }

        return implode('-', $groups);
    }

    // Returns an error message, or null when the new password is acceptable.
    public static function passwordProblem(string $password, array $admin, ?string $currentHash = null): ?string
    {
        if (mb_strlen($password) < self::MIN_PASSWORD_LENGTH) {
            return 'Use at least ' . self::MIN_PASSWORD_LENGTH . ' characters.';
        }
        if (!preg_match('/[A-Za-z]/', $password) || !preg_match('/[0-9]/', $password)) {
            return 'Use a mix of letters and numbers.';
        }
        if (strcasecmp($password, (string) ($admin['email'] ?? '')) === 0) {
            return 'Your password cannot be your email address.';
        }
        if ($currentHash && password_verify($password, $currentHash)) {
            return 'Choose a password different from the current one.';
        }

        return null;
    }

    // ---------- Lockout ----------

    // Stops the request (429) while the account is locked.
    public static function assertNotLocked(array $admin): void
    {
        if (!empty($admin['locked_until']) && strtotime($admin['locked_until']) > time()) {
            Response::error('LOCKED', 'Too many attempts. Please wait ' . self::LOCK_MINUTES . ' minutes and try again.', 429);
            exit;
        }
    }

    // After MAX_FAILURES wrong passwords or codes in a row, lock for LOCK_MINUTES.
    public static function recordFailure(PDO $pdo, int $adminId): void
    {
        $stmt = $pdo->prepare('SELECT failed_attempts FROM admins WHERE id = ?');
        $stmt->execute([$adminId]);
        $failures = (int) $stmt->fetchColumn() + 1;

        if ($failures >= self::MAX_FAILURES) {
            $pdo->prepare('UPDATE admins SET failed_attempts = 0, locked_until = DATE_ADD(NOW(), INTERVAL ' . self::LOCK_MINUTES . ' MINUTE) WHERE id = ?')
                ->execute([$adminId]);
            return;
        }

        $pdo->prepare('UPDATE admins SET failed_attempts = ? WHERE id = ?')->execute([$failures, $adminId]);
    }

    public static function clearFailures(PDO $pdo, int $adminId): void
    {
        $pdo->prepare('UPDATE admins SET failed_attempts = 0, locked_until = NULL WHERE id = ?')->execute([$adminId]);
    }

    // ---------- Two-factor (TOTP) ----------

    public static function newTotpSecret(): string
    {
        return self::base32Encode(random_bytes(20));
    }

    public static function otpauthUrl(string $secret, string $email): string
    {
        $label = rawurlencode(self::ISSUER . ':' . $email);
        return "otpauth://totp/{$label}?secret={$secret}&issuer=" . rawurlencode(self::ISSUER) . '&algorithm=SHA1&digits=6&period=' . self::TOTP_PERIOD;
    }

    // Returns the matched time step (to block reuse), or null. Allows one step of
    // clock drift either way and never accepts a step at or before $lastStep.
    public static function verifyTotp(string $secret, string $code, ?int $lastStep): ?int
    {
        $code = preg_replace('/\s+/', '', $code);
        if (!preg_match('/^\d{6}$/', $code)) {
            return null;
        }

        $key = self::base32Decode($secret);
        $now = intdiv(time(), self::TOTP_PERIOD);
        for ($offset = -1; $offset <= 1; $offset++) {
            $step = $now + $offset;
            if ($lastStep !== null && $step <= $lastStep) {
                continue;
            }
            if (hash_equals(self::totpAt($key, $step), $code)) {
                return $step;
            }
        }

        return null;
    }

    public static function totpAt(string $key, int $step): string
    {
        $hash = hash_hmac('sha1', pack('J', $step), $key, true);
        $offset = ord($hash[19]) & 0x0f;
        $value = ((ord($hash[$offset]) & 0x7f) << 24)
            | (ord($hash[$offset + 1]) << 16)
            | (ord($hash[$offset + 2]) << 8)
            | ord($hash[$offset + 3]);

        return str_pad((string) ($value % 1000000), 6, '0', STR_PAD_LEFT);
    }

    // Secrets are stored encrypted (AES-256-GCM, key derived from the JWT secret).
    public static function encrypt(string $plain, string $jwtSecret): string
    {
        $iv = random_bytes(12);
        $tag = '';
        $cipher = openssl_encrypt($plain, 'aes-256-gcm', self::key($jwtSecret), OPENSSL_RAW_DATA, $iv, $tag);

        return base64_encode($iv . $tag . $cipher);
    }

    public static function decrypt(?string $stored, string $jwtSecret): ?string
    {
        if (!$stored) {
            return null;
        }
        $raw = base64_decode($stored, true);
        if ($raw === false || strlen($raw) < 29) {
            return null;
        }
        $plain = openssl_decrypt(substr($raw, 28), 'aes-256-gcm', self::key($jwtSecret), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16));

        return $plain === false ? null : $plain;
    }

    private static function key(string $jwtSecret): string
    {
        return hash('sha256', 'omni-cms-mfa|' . $jwtSecret, true);
    }

    public static function base32Encode(string $bytes): string
    {
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $bits = '';
        foreach (str_split($bytes) as $byte) {
            $bits .= str_pad(decbin(ord($byte)), 8, '0', STR_PAD_LEFT);
        }
        $out = '';
        foreach (str_split($bits, 5) as $chunk) {
            $out .= $alphabet[bindec(str_pad($chunk, 5, '0'))];
        }

        return $out;
    }

    public static function base32Decode(string $text): string
    {
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $bits = '';
        foreach (str_split(strtoupper(rtrim($text, '='))) as $char) {
            $index = strpos($alphabet, $char);
            if ($index === false) {
                continue;
            }
            $bits .= str_pad(decbin($index), 5, '0', STR_PAD_LEFT);
        }
        $out = '';
        foreach (str_split($bits, 8) as $chunk) {
            if (strlen($chunk) === 8) {
                $out .= chr(bindec($chunk));
            }
        }

        return $out;
    }
}
