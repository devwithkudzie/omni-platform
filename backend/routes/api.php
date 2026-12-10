<?php

use OmniContact\Controllers\AccountController;
use OmniContact\Controllers\AuthController;
use OmniContact\Controllers\ContactController;
use OmniContact\Controllers\CopyController;
use OmniContact\Controllers\MediaController;
use OmniContact\Controllers\PostController;
use OmniContact\Controllers\SocialController;
use OmniContact\Controllers\UserController;
use OmniContact\Http\Response;

return [
    [
        'method' => 'GET',
        'pattern' => '#^/api/health$#',
        'handler' => static function (array $params, array $config): void {
            Response::json([
                'status' => 'ok',
                'service' => 'omnicontact-backend',
            ]);
        },
    ],
    [
        'method' => 'GET',
        'pattern' => '#^/api/v1/health$#',
        'handler' => static function (array $params, array $config): void {
            Response::json([
                'status' => 'ok',
                'service' => 'omnicontact-cms-api',
            ]);
        },
    ],
    [
        'method' => 'POST',
        'pattern' => '#^/api/v1/auth/login$#',
        'handler' => [AuthController::class, 'login'],
    ],
    [
        'method' => 'GET',
        'pattern' => '#^/api/v1/auth/me$#',
        'handler' => [AuthController::class, 'me'],
    ],
    // Sign-in steps after the password (temporary password, two-factor).
    ['method' => 'POST', 'pattern' => '#^/api/v1/auth/first-password$#', 'handler' => [AuthController::class, 'firstPassword']],
    ['method' => 'POST', 'pattern' => '#^/api/v1/auth/mfa/setup$#', 'handler' => [AuthController::class, 'mfaSetup']],
    ['method' => 'POST', 'pattern' => '#^/api/v1/auth/mfa/confirm$#', 'handler' => [AuthController::class, 'mfaConfirm']],
    ['method' => 'POST', 'pattern' => '#^/api/v1/auth/mfa/verify$#', 'handler' => [AuthController::class, 'mfaVerify']],
    // Administration › Settings (the signed-in admin's own account).
    ['method' => 'GET', 'pattern' => '#^/api/v1/account$#', 'handler' => [AccountController::class, 'show']],
    ['method' => 'PUT', 'pattern' => '#^/api/v1/account$#', 'handler' => [AccountController::class, 'update']],
    ['method' => 'POST', 'pattern' => '#^/api/v1/account/password$#', 'handler' => [AccountController::class, 'password']],
    ['method' => 'POST', 'pattern' => '#^/api/v1/account/mfa/setup$#', 'handler' => [AccountController::class, 'mfaSetup']],
    ['method' => 'POST', 'pattern' => '#^/api/v1/account/mfa/confirm$#', 'handler' => [AccountController::class, 'mfaConfirm']],
    ['method' => 'POST', 'pattern' => '#^/api/v1/account/mfa/disable$#', 'handler' => [AccountController::class, 'mfaDisable']],
    [
        'method' => 'GET',
        'pattern' => '#^/api/v1/public/posts$#',
        'handler' => [PostController::class, 'publicIndex'],
    ],
    [
        'method' => 'GET',
        'pattern' => '#^/api/v1/public/posts/(?P<slug>[a-z0-9-]+)$#',
        'handler' => [PostController::class, 'publicShow'],
    ],
    [
        'method' => 'GET',
        'pattern' => '#^/api/v1/admin/posts$#',
        'handler' => [PostController::class, 'adminIndex'],
    ],
    [
        'method' => 'POST',
        'pattern' => '#^/api/v1/admin/posts$#',
        'handler' => [PostController::class, 'adminCreate'],
    ],
    [
        'method' => 'PUT',
        'pattern' => '#^/api/v1/admin/posts/(?P<id>\d+)$#',
        'handler' => [PostController::class, 'adminUpdate'],
    ],
    [
        'method' => 'DELETE',
        'pattern' => '#^/api/v1/admin/posts/(?P<id>\d+)$#',
        'handler' => [PostController::class, 'adminDelete'],
    ],
    [
        'method' => 'POST',
        'pattern' => '#^/api/v1/admin/posts/(?P<id>\d+)/approval$#',
        'handler' => [PostController::class, 'adminApproval'],
    ],
    [
        'method' => 'GET',
        'pattern' => '#^/api/v1/public/copy$#',
        'handler' => [CopyController::class, 'publicIndex'],
    ],
    [
        'method' => 'GET',
        'pattern' => '#^/api/v1/admin/copy$#',
        'handler' => [CopyController::class, 'adminIndex'],
    ],
    [
        'method' => 'PUT',
        'pattern' => '#^/api/v1/admin/copy$#',
        'handler' => [CopyController::class, 'adminSave'],
    ],
    ['method' => 'POST', 'pattern' => '#^/api/v1/admin/copy/image$#', 'handler' => [CopyController::class, 'uploadImage']],
    [
        'method' => 'POST',
        'pattern' => '#^/api/v1/admin/media$#',
        'handler' => [MediaController::class, 'upload'],
    ],
    [
        'method' => 'GET',
        'pattern' => '#^/api/v1/admin/users$#',
        'handler' => [UserController::class, 'index'],
    ],
    [
        'method' => 'POST',
        'pattern' => '#^/api/v1/admin/users$#',
        'handler' => [UserController::class, 'create'],
    ],
    [
        'method' => 'PUT',
        'pattern' => '#^/api/v1/admin/users/(?P<id>\d+)$#',
        'handler' => [UserController::class, 'update'],
    ],
    [
        'method' => 'DELETE',
        'pattern' => '#^/api/v1/admin/users/(?P<id>\d+)$#',
        'handler' => [UserController::class, 'delete'],
    ],
    ['method' => 'POST', 'pattern' => '#^/api/v1/admin/users/(?P<id>\d+)/reset-password$#', 'handler' => [UserController::class, 'resetPassword']],
    ['method' => 'POST', 'pattern' => '#^/api/v1/admin/users/(?P<id>\d+)/reset-mfa$#', 'handler' => [UserController::class, 'resetMfa']],
    [
        'method' => 'GET',
        'pattern' => '#^/api/v1/admin/social/dashboard$#',
        'handler' => [SocialController::class, 'dashboard'],
    ],
    [
        'method' => 'POST',
        'pattern' => '#^/api/v1/admin/social/check-names$#',
        'handler' => [SocialController::class, 'checkNames'],
    ],
    [
        'method' => 'GET',
        'pattern' => '#^/api/home-content$#',
        'handler' => static function (array $params, array $config): void {
            Response::json([
                'hero_title' => 'AI-Powered Customer Operations',
                'hero_subtitle' => 'Omnicontact helps organizations modernize their customer operations by combining intelligent automation, omnichannel support, and data-driven insights to deliver faster, more consistent service at a lower cost.',
            ]);
        },
    ],
    // The cPanel .htaccess only forwards /api/v1/* to PHP, so forms post to
    // the v1 paths; the unversioned ones stay for local dev and old builds.
    [
        'method' => 'POST',
        'pattern' => '#^/api(?:/v1)?/contact$#',
        'handler' => [ContactController::class, 'submit'],
    ],
    [
        'method' => 'POST',
        'pattern' => '#^/api(?:/v1)?/assessment$#',
        'handler' => [ContactController::class, 'submit'],
    ],
];
