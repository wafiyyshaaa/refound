<?php
// Server lokal: hanya folder client dan API yang boleh diakses (.env tetap tertutup)
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));

if ($path === '/') {
    header('Location: /client/index.html');
    exit;
}
if ($path === '/server/index.php' || (str_starts_with($path, '/client/') && !str_contains($path, '..'))) {
    return false;
}
http_response_code(404);
echo 'Tidak ditemukan';
