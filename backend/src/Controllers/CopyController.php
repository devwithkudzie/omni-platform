<?php

namespace OmniContact\Controllers;

use OmniContact\Auth\Auth;
use OmniContact\Database\Connection;
use OmniContact\Http\Request;
use OmniContact\Http\Response;
use OmniContact\Support\ImageUpload;
use PDO;

// Website copy edited in the CMS ("Site Copy"). The website's built-in text is
// the default; each saved edit is stored here by page and field path, together
// with the built-in text it replaced, so the site can ignore an edit if a
// developer later rewrites or moves that field.
final class CopyController
{
    private const EDITOR_ROLES = ['super_admin', 'manager'];
    private const MAX_TEXT = 20000;

    public static function publicIndex(array $params, array $config): void
    {
        $pages = [];

        try {
            $pdo = Connection::make($config);
            $rows = $pdo->query('SELECT page_id, path, text, original FROM site_copy')->fetchAll();
        } catch (\PDOException $e) {
            // Table not created yet (no edits saved): the site uses its built-in text.
            $rows = [];
        }

        foreach ($rows as $row) {
            $pages[$row['page_id']][$row['path']] = ['text' => $row['text'], 'original' => $row['original']];
        }

        // Edits should show up on the next page load, not after a cache expires.
        header('Cache-Control: no-cache, must-revalidate');
        Response::json(['pages' => (object) $pages]);
    }

    public static function adminIndex(array $params, array $config): void
    {
        $admin = Auth::admin($config);
        $pdo = Connection::make($config);
        self::ensureTables($pdo);

        $rows = $pdo->query(
            "SELECT c.page_id, c.path, c.text, c.original, c.updated_at, COALESCE(a.name, a.email) AS updated_by
             FROM site_copy c
             LEFT JOIN admins a ON a.id = c.updated_by"
        )->fetchAll();

        $pages = [];
        foreach ($rows as $row) {
            $pages[$row['page_id']][$row['path']] = [
                'text' => $row['text'],
                'original' => $row['original'],
                'updatedAt' => $row['updated_at'],
                'updatedBy' => $row['updated_by'],
            ];
        }

        Response::json([
            'pages' => (object) $pages,
            'canEdit' => in_array($admin['role'], self::EDITOR_ROLES, true),
        ]);
    }

    // Body: { page: "/industries/education", changes: [{ path, text, original }] }
    // A change with text null resets that field to the built-in text.
    public static function adminSave(array $params, array $config): void
    {
        $admin = Auth::admin($config);

        if (!in_array($admin['role'], self::EDITOR_ROLES, true)) {
            Response::error('FORBIDDEN', 'Only managers and super admins can change website copy.', 403);
            return;
        }

        $input = Request::json();
        $page = (string) ($input['page'] ?? '');
        $changes = $input['changes'] ?? null;

        if (!preg_match('#^/[a-z0-9/_-]{0,190}$#', $page)) {
            Response::error('VALIDATION_ERROR', 'Unknown page.', 422);
            return;
        }

        if (!is_array($changes) || $changes === [] || count($changes) > 500) {
            Response::error('VALIDATION_ERROR', 'Nothing to save.', 422);
            return;
        }

        $clean = [];
        foreach ($changes as $change) {
            $path = is_array($change) ? (string) ($change['path'] ?? '') : '';
            if (!preg_match('/^[A-Za-z0-9_.]{1,255}$/', $path)) {
                Response::error('VALIDATION_ERROR', 'A field could not be identified.', 422);
                return;
            }

            $text = $change['text'] ?? null;
            if ($text !== null) {
                $text = str_replace("\r\n", "\n", (string) $text);
                if (trim($text) === '') {
                    Response::error('VALIDATION_ERROR', 'Text cannot be empty. Use "Reset" to go back to the original.', 422);
                    return;
                }
                if (mb_strlen($text) > self::MAX_TEXT) {
                    Response::error('VALIDATION_ERROR', 'One of the fields is too long.', 422);
                    return;
                }
            }

            $clean[] = ['path' => $path, 'text' => $text, 'original' => (string) ($change['original'] ?? '')];
        }

        $pdo = Connection::make($config);
        self::ensureTables($pdo);

        $find = $pdo->prepare('SELECT text FROM site_copy WHERE copy_key = ? LIMIT 1');
        $upsert = $pdo->prepare(
            'INSERT INTO site_copy (copy_key, page_id, path, text, original, updated_by, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW())
             ON DUPLICATE KEY UPDATE text = VALUES(text), original = VALUES(original),
                 updated_by = VALUES(updated_by), updated_at = VALUES(updated_at)'
        );
        $delete = $pdo->prepare('DELETE FROM site_copy WHERE copy_key = ?');
        $history = $pdo->prepare(
            'INSERT INTO site_copy_history (page_id, path, old_text, new_text, admin_id, changed_at)
             VALUES (?, ?, ?, ?, ?, NOW())'
        );

        $pdo->beginTransaction();
        try {
            foreach ($clean as $change) {
                $key = sha1($page . '|' . $change['path']);
                $find->execute([$key]);
                $old = $find->fetchColumn();
                $old = $old === false ? null : $old;

                if ($change['text'] === null) {
                    if ($old === null) {
                        continue;
                    }
                    $delete->execute([$key]);
                } else {
                    if ($old === $change['text']) {
                        continue;
                    }
                    $upsert->execute([$key, $page, $change['path'], $change['text'], $change['original'], $admin['id']]);
                }

                $history->execute([$page, $change['path'], $old, $change['text'], $admin['id']]);
            }
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            Response::error('SAVE_FAILED', 'The copy could not be saved. Please try again.', 500);
            return;
        }

        Response::json(['saved' => true]);
    }

    // A replacement picture for the website (Site Copy, click an image). Saved to
    // /uploads/cms/ at the site root; the page uses it once the edit is saved.
    public static function uploadImage(array $params, array $config): void
    {
        $admin = Auth::admin($config);
        if (!in_array($admin['role'], self::EDITOR_ROLES, true)) {
            Response::error('FORBIDDEN', 'Only editors and super admins can change website pictures.', 403);
            return;
        }

        $saved = ImageUpload::save($_FILES['image'] ?? [], dirname(__DIR__, 2) . '/uploads/cms');
        if (isset($saved['error'])) {
            Response::error('INVALID_FILE', $saved['error'], 422);
            return;
        }

        Response::json([
            'url' => '/uploads/cms/' . $saved['name'],
            'width' => $saved['width'],
            'height' => $saved['height'],
        ], 201);
    }

    private static function ensureTables(PDO $pdo): void
    {
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS site_copy (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                copy_key CHAR(40) NOT NULL,
                page_id VARCHAR(191) NOT NULL,
                path VARCHAR(255) NOT NULL,
                text MEDIUMTEXT NOT NULL,
                original MEDIUMTEXT NOT NULL,
                updated_by INT UNSIGNED NULL,
                updated_at DATETIME NOT NULL,
                UNIQUE KEY uniq_copy_key (copy_key),
                INDEX idx_page_id (page_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
        $pdo->exec(
            'CREATE TABLE IF NOT EXISTS site_copy_history (
                id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
                page_id VARCHAR(191) NOT NULL,
                path VARCHAR(255) NOT NULL,
                old_text MEDIUMTEXT NULL,
                new_text MEDIUMTEXT NULL,
                admin_id INT UNSIGNED NULL,
                changed_at DATETIME NOT NULL,
                INDEX idx_page_path (page_id, path(100))
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
    }
}
