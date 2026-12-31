<?php

function respond(int $code, array $data): void
{
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function register($db, array $input): void
{
    $name = trim((string) ($input['name'] ?? ''));
    $email = strtolower(trim((string) ($input['email'] ?? '')));
    $password = (string) ($input['password'] ?? '');

    if ($name === '' || strlen($name) > 100 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
        respond(422, ['message' => 'Isi nama, email yang valid, dan password minimal 8 karakter.']);
    }

    $db->users->createIndex(['email' => 1], ['unique' => true]);
    if ($db->users->findOne(['email' => $email])) {
        respond(409, ['message' => 'Email sudah terdaftar.']);
    }

    $db->users->insertOne([
        'name' => $name,
        'email' => $email,
        'password' => password_hash($password, PASSWORD_DEFAULT),
        'role' => 'user',
        'createdAt' => new MongoDB\BSON\UTCDateTime(),
    ]);
    respond(201, ['message' => 'Akun berhasil dibuat.']);
}

function login($db, array $input): void
{
    $email = strtolower(trim((string) ($input['email'] ?? '')));
    $user = $db->users->findOne(['email' => $email]);

    if (!$user || isset($user['deletedAt']) || !password_verify((string) ($input['password'] ?? ''), $user['password'])) {
        respond(401, ['message' => 'Email atau password salah.']);
    }

    if (!($user['active'] ?? true)) {
        respond(403, ['message' => 'Akun kamu dinonaktifkan. Hubungi admin.']);
    }

    session_regenerate_id(true);
    if (!empty($input['remember'])) {
        setcookie(session_name(), session_id(), ['expires' => time() + 2592000, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
    }
    $_SESSION['userId'] = (string) $user['_id'];
    $_SESSION['role'] = $user['role'];
    respond(200, ['name' => $user['name'], 'role' => $user['role']]);
}

function me($db): void
{
    $user = $db->users->findOne(['_id' => requireLogin()]);
    respond(200, ['name' => $user['name'], 'role' => $user['role']]);
}

function logout(): void
{
    $_SESSION = [];
    session_destroy();
    respond(200, ['message' => 'Berhasil logout.']);
}
