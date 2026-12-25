<?php
// Pakai: php server/make-admin.php email@kampus.ac.id
if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/config/database.php';
$r = Database::connect()->users->updateOne(['email' => strtolower($argv[1] ?? '')], ['$set' => ['role' => 'admin']]);
echo $r->getMatchedCount() ? "Sudah jadi admin.\n" : "Email tidak ditemukan. Register dulu.\n";
