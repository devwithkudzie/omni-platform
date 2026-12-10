<?php

namespace OmniContact\Support;

// Saves an uploaded image safely: type checked from the file's content (never
// its name), extension chosen from that type, size limited, and the folder
// protected so nothing in it can ever run as a script.
final class ImageUpload
{
    public const MAX_BYTES = 5 * 1024 * 1024;
    private const TYPES = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];

    // Returns ['path' => absolute file, 'name' => file name, 'width', 'height']
    // or ['error' => message].
    public static function save(array $file, string $dir): array
    {
        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            $tooBig = in_array($file['error'] ?? 0, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true);
            return ['error' => $tooBig ? 'That image is too large. Use one under 5 MB.' : 'No image was uploaded.'];
        }
        if (($file['size'] ?? 0) > self::MAX_BYTES) {
            return ['error' => 'That image is too large. Use one under 5 MB.'];
        }

        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        $size = @getimagesize($file['tmp_name']);
        if (!isset(self::TYPES[$mime]) || !$size) {
            return ['error' => 'Use a JPG, PNG, WebP or GIF image.'];
        }

        if (!is_dir($dir) && !mkdir($dir, 0755, true)) {
            return ['error' => 'The image could not be saved.'];
        }
        self::protect($dir);

        $name = date('Ymd') . '-' . bin2hex(random_bytes(8)) . '.' . self::TYPES[$mime];
        $target = rtrim($dir, '/') . '/' . $name;
        if (!move_uploaded_file($file['tmp_name'], $target)) {
            return ['error' => 'The image could not be saved.'];
        }
        @chmod($target, 0644);

        return ['path' => $target, 'name' => $name, 'width' => (int) $size[0], 'height' => (int) $size[1]];
    }

    // Belt and braces: even a misnamed file in an upload folder must never run.
    private static function protect(string $dir): void
    {
        $htaccess = rtrim($dir, '/') . '/.htaccess';
        if (!is_file($htaccess)) {
            @file_put_contents($htaccess, "Options -Indexes -ExecCGI\nRemoveHandler .php .phtml .phar .php5 .php7 .phps .cgi .pl .py\n<FilesMatch \"\\.(php\\d?|phtml|phar|phps|cgi|pl|py|sh|htaccess)$\">\n  Require all denied\n</FilesMatch>\n");
        }
    }
}
