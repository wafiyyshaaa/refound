<?php

function requireLogin(): MongoDB\BSON\ObjectId
{
    if (empty($_SESSION['userId'])) {
        respond(401, ['message' => 'Silakan login dulu.']);
    }
    return new MongoDB\BSON\ObjectId($_SESSION['userId']);
}

function itemFields(array $input): array
{
    $data = [];
    foreach (['name', 'category', 'location', 'date', 'time', 'phone', 'description'] as $key) {
        $data[$key] = trim((string) ($input[$key] ?? ''));
        if ($data[$key] === '') {
            respond(422, ['message' => 'Semua isian wajib diisi.']);
        }
    }
    return $data;
}

function saveImage(string $dataUrl): string
{
    if ($dataUrl === '') {
        return '';
    }
    $bytes = base64_decode(substr($dataUrl, strpos($dataUrl, ',') + 1), true);
    $info = $bytes ? getimagesizefromstring($bytes) : false;
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png'][$info['mime'] ?? ''] ?? null;
    if (!$ext || strlen($bytes) > 5 * 1024 * 1024) {
        respond(422, ['message' => 'Foto harus JPG/PNG maksimal 5 MB.']);
    }
    $folder = __DIR__ . '/../../client/uploads';
    if (!is_dir($folder)) {
        mkdir($folder, 0755, true);
    }
    $file = bin2hex(random_bytes(12)) . '.' . $ext;
    file_put_contents("$folder/$file", $bytes);
    return "../uploads/$file";
}

// Read. Nomor HP hanya dikirim ke pemilik laporan.
function listItems($db, array $filter, bool $mine = false): void
{
    $options = ['sort' => ['createdAt' => -1]];
    if (!$mine) {
        $options['projection'] = ['phone' => 0, 'userId' => 0];
    }
    $items = [];
    foreach ($db->items->find($filter, $options) as $doc) {
        $item = $doc->getArrayCopy();
        $item['id'] = (string) $item['_id'];
        unset($item['_id'], $item['userId'], $item['createdAt']);
        $items[] = $item;
    }
    respond(200, $items);
}

function createItem($db, array $input): void
{
    $userId = requireLogin();
    $type = ($input['type'] ?? '') === 'found' ? 'found' : 'lost';
    $data = itemFields($input);
    $image = saveImage((string) ($input['image'] ?? ''));
    if ($type === 'found' && $image === '') {
        respond(422, ['message' => 'Barang temuan wajib pakai foto.']);
    }
    $db->items->insertOne($data + [
        'userId' => $userId,
        'type' => $type,
        'image' => $image,
        'status' => $type === 'found' ? 'Tersedia' : 'Dicari',
        'verificationStatus' => 'pending',
        'createdAt' => new MongoDB\BSON\UTCDateTime(),
    ]);
    respond(201, ['message' => 'Laporan tersimpan.']);
}

// Update dan Delete hanya untuk laporan milik sendiri
function ownFilter(array $input): array
{
    $userId = requireLogin();
    $id = (string) ($input['id'] ?? '');
    if (!preg_match('/^[a-f0-9]{24}$/', $id)) {
        respond(422, ['message' => 'ID tidak valid.']);
    }
    return ['_id' => new MongoDB\BSON\ObjectId($id), 'userId' => $userId];
}

function updateItem($db, array $input): void
{
    $filter = ownFilter($input);
    $data = itemFields($input) + ['verificationStatus' => 'pending'];
    $result = $db->items->updateOne($filter, ['$set' => $data]);
    respond($result->getMatchedCount() ? 200 : 404, ['message' => $result->getMatchedCount() ? 'Laporan diperbarui.' : 'Laporan tidak ditemukan.']);
}

function deleteItem($db, array $input): void
{
    $result = $db->items->deleteOne(ownFilter($input));
    respond($result->getDeletedCount() ? 200 : 404, ['message' => $result->getDeletedCount() ? 'Laporan dihapus.' : 'Laporan tidak ditemukan.']);
}
