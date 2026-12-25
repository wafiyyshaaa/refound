<?php

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/ItemController.php';
require_once __DIR__ . '/controllers/ClaimController.php';
require_once __DIR__ . '/controllers/UserController.php';

header('Content-Type: application/json');
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax']);

// Hanya terima POST berisi JSON
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
    respond(405, ['message' => 'Gunakan POST dengan JSON.']);
}
$input = json_decode(file_get_contents('php://input'), true);
$input = is_array($input) ? $input : [];

try {
    $db = Database::connect();

    match ($_GET['action'] ?? '') {
        'register' => register($db, $input),
        'login' => login($db, $input),
        'logout' => logout(),
        'items' => listItems($db, ['verificationStatus' => 'approved']),
        'my-items' => listItems($db, ['userId' => requireLogin()], true),
        'item-create' => createItem($db, $input),
        'item-update' => updateItem($db, $input),
        'item-delete' => deleteItem($db, $input),
        'claim-create' => createClaim($db, $input),
        'my-claims' => myClaims($db),
        'admin-data' => adminData($db),
        'admin-action' => adminAction($db, $input),
        default => respond(404, ['message' => 'Endpoint tidak ditemukan.']),
    };
} catch (Exception $e) {
    error_log($e->getMessage());
    respond(500, ['message' => 'Server bermasalah. Cek apakah MongoDB sudah jalan.']);
}
