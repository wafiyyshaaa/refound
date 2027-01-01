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
    foreach (['name', 'category', 'location', 'date', 'time', 'phone', 'description', 'reporterName', 'faculty', 'major', 'semester'] as $key) {
        $data[$key] = trim((string) ($input[$key] ?? ''));
        if ($data[$key] === '') {
            respond(422, ['message' => 'Semua isian wajib diisi.']);
        }
    }
    $date = DateTime::createFromFormat('!Y-m-d', $data['date']);
    $faculties = [
        'Tarbiyah' => ['Pendidikan Agama Islam', 'Pendidikan Bahasa Arab', 'Tadris Bahasa Inggris'],
        'Ushuluddin' => ['Studi Agama-Agama', 'Ilmu Al-Qur’an dan Tafsir', 'Aqidah dan Filsafat Islam'],
        'Syariah' => ['Hukum Ekonomi Syariah', 'Perbandingan Madzhab'],
        'Ekonomi dan Bisnis' => ['Ekonomi Islam', 'Manajemen'],
        'Sains dan Teknologi' => ['Teknik Informatika', 'Teknologi Industri Pertanian', 'Agroteknologi'],
        'Humaniora' => ['Hubungan Internasional', 'Ilmu Komunikasi'],
        'Ilmu Kesehatan' => ['Gizi', 'Farmasi'],
        'Kedokteran' => ['Kedokteran'],
    ];
    $errors = [
        'Fakultas atau prodi tidak sesuai.' => !in_array($data['major'], $faculties[$data['faculty']] ?? [], true),
        'Nama pelapor, fakultas, dan prodi maksimal 100 karakter.' => max(strlen($data['reporterName']), strlen($data['faculty']), strlen($data['major'])) > 100,
        'Semester harus angka 1-14.' => !preg_match('/^([1-9]|1[0-4])$/', $data['semester']),
        'Nama dan lokasi maksimal 100 karakter.' => strlen($data['name']) > 100 || strlen($data['location']) > 100,
        'Kategori tidak valid.' => !in_array($data['category'], ['Elektronik', 'Tas & Dompet', 'Dokumen & Kartu', 'Alat Tulis & Buku', 'Aksesoris', 'Pakaian', 'Makeup', 'Alat Makan', 'Lainnya'], true),
        'Tanggal tidak valid atau di masa depan.' => !$date || $date->format('Y-m-d') !== $data['date'] || $data['date'] > date('Y-m-d'),
        'Jam tidak valid.' => !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $data['time']),
        'Nomor HP harus 9-16 karakter (angka, spasi, atau +).' => !preg_match('/^[0-9+ ]{9,16}$/', $data['phone']),
        'Deskripsi harus 10-1000 karakter.' => strlen($data['description']) < 10 || strlen($data['description']) > 1000,
    ];
    foreach ($errors as $message => $invalid) {
        if ($invalid) {
            respond(422, ['message' => $message]);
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
    return ['_id' => new MongoDB\BSON\ObjectId($id), 'userId' => $userId, 'deletedAt' => null];
}

function updateItem($db, array $input): void
{
    $filter = ownFilter($input);
    $data = itemFields($input) + ['verificationStatus' => 'pending'];
    $result = $db->items->updateOne($filter, ['$set' => $data]);
    respond($result->getMatchedCount() ? 200 : 404, ['message' => $result->getMatchedCount() ? 'Laporan diperbarui.' : 'Laporan tidak ditemukan.']);
}

// Pemilik menandai barang hilangnya sudah diterima kembali
function returnItem($db, array $input): void
{
    $filter = ownFilter($input) + ['type' => 'lost', 'status' => 'Tersedia', 'verificationStatus' => 'approved', 'deletedAt' => null];
    if (!$db->items->updateOne($filter, ['$set' => ['status' => 'Dikembalikan']])->getModifiedCount()) {
        respond(409, ['message' => 'Laporan ini tidak bisa ditandai dikembalikan.']);
    }
    $db->claims->updateMany(['itemId' => $filter['_id'], 'status' => 'pending'], ['$set' => ['status' => 'rejected']]);
    respond(200, ['message' => 'Barang ditandai sudah diterima.']);
}

// Soft delete: data tetap di database, hanya diberi tanda deletedAt
function deleteItem($db, array $input): void
{
    $filter = ownFilter($input);
    $deleted = ['$set' => ['deletedAt' => new MongoDB\BSON\UTCDateTime()]];
    if (!$db->items->updateOne($filter, $deleted)->getMatchedCount()) {
        respond(404, ['message' => 'Laporan tidak ditemukan.']);
    }
    $db->claims->updateMany(['itemId' => $filter['_id']], $deleted);
    respond(200, ['message' => 'Laporan dihapus.']);
}
