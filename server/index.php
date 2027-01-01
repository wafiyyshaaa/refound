<?php

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/ItemController.php';
require_once __DIR__ . '/controllers/ClaimController.php';
require_once __DIR__ . '/controllers/UserController.php';

header('Content-Type: application/json');
ini_set('session.gc_maxlifetime', '2592000'); // 30 hari, untuk "Ingat saya"
session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax']);

date_default_timezone_set('Asia/Jakarta');

// Method HTTP yang diizinkan untuk tiap action
$routes = [
    'items' => ['GET'], 'my-items' => ['GET'], 'my-claims' => ['GET'], 'me' => ['GET'], 'admin-data' => ['GET'],
    'register' => ['POST'], 'login' => ['POST'], 'logout' => ['POST'], 'item-create' => ['POST'], 'claim-create' => ['POST'],
    'item-update' => ['PUT'], 'item-returned' => ['PATCH'], 'item-delete' => ['DELETE'], 'admin-action' => ['PATCH', 'DELETE'],
];
$method = $_SERVER['REQUEST_METHOD'];
$action = (string) ($_GET['action'] ?? '');
if (!isset($routes[$action])) {
    respond(404, ['message' => 'Endpoint tidak ditemukan.']);
}
if (!in_array($method, $routes[$action], true)) {
    header('Allow: ' . implode(', ', $routes[$action]));
    respond(405, ['message' => 'Method tidak diizinkan.']);
}
// Selain GET wajib JSON
if ($method !== 'GET' && !str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
    respond(415, ['message' => 'Kirim data dalam bentuk JSON.']);
}
$input = json_decode(file_get_contents('php://input'), true);
$input = is_array($input) ? $input : [];
if ($action === 'admin-action' && ($method === 'DELETE') !== (($input['value'] ?? '') === 'delete')) {
    respond(405, ['message' => 'Method tidak sesuai dengan aksi.']);
}

try {
    $db = Database::connect();

    // Akun yang dihapus/dinonaktifkan langsung kehilangan sesinya
    if (!empty($_SESSION['userId'])) {
        $u = $db->users->findOne(['_id' => new MongoDB\BSON\ObjectId($_SESSION['userId'])]);
        if (!$u || !($u['active'] ?? true) || isset($u['deletedAt'])) {
            $_SESSION = [];
        }
    }

    match ($action) {
        'register' => register($db, $input),
        'login' => login($db, $input),
        'me' => me($db),
        'logout' => logout(),
        'items' => listItems($db, ['verificationStatus' => 'approved', 'deletedAt' => null]),
        'my-items' => listItems($db, ['userId' => requireLogin(), 'deletedAt' => null], true),
        'item-create' => createItem($db, $input),
        'item-update' => updateItem($db, $input),
        'item-returned' => returnItem($db, $input),
        'item-delete' => deleteItem($db, $input),
        'claim-create' => createClaim($db, $input),
        'my-claims' => myClaims($db),
        'admin-data' => adminData($db),
        'admin-action' => adminAction($db, $input),
    };
} catch (Exception $e) {
    error_log($e->getMessage());
    respond(500, ['message' => 'Server bermasalah. Cek apakah MongoDB sudah jalan.']);
}
