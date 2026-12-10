<?php

namespace OmniContact\Controllers;

use OmniContact\Auth\Auth;
use OmniContact\Http\Response;
use OmniContact\Support\ImageUpload;
use OmniContact\Support\Url;

final class MediaController
{
    public static function upload(array $params, array $config): void
    {
        Auth::admin($config);

        // Type and extension come from the file's content, never its name.
        $saved = ImageUpload::save($_FILES['image'] ?? [], dirname(__DIR__, 2) . '/public/uploads');
        if (isset($saved['error'])) {
            Response::error('INVALID_FILE', $saved['error'], 422);
            return;
        }
        $filename = $saved['name'];

        Response::json([
            'url' => Url::publicUrl('/uploads/' . $filename, $config),
        ], 201);
    }
}
