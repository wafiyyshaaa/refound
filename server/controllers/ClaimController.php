<?php

function oid($id): MongoDB\BSON\ObjectId
{
    if (!is_string($id) || !preg_match('/^[a-f0-9]{24}$/', $id)) {
        respond(422, ['message' => 'ID tidak valid.']);
    }
    return new MongoDB\BSON\ObjectId($id);
}

function createClaim($db, array $input): void
{
    $userId = requireLogin();
    $itemId = oid($input['itemId'] ?? '');
    $proof = trim((string) ($input['proofDescription'] ?? ''));
    if (strlen($proof) < 10 || strlen($proof) > 1000) {
        respond(422, ['message' => 'Keterangan harus 10-1000 karakter.']);
    }
    $item = $db->items->findOne(['_id' => $itemId, 'status' => 'Tersedia', 'verificationStatus' => 'approved', 'deletedAt' => null]);
    if (!$item || (string) $item['userId'] === (string) $userId) {
        respond(409, ['message' => 'Barang ini tidak bisa kamu klaim.']);
    }
    if ($db->claims->findOne(['itemId' => $itemId, 'userId' => $userId, 'status' => 'pending'])) {
        respond(409, ['message' => 'Klaim kamu masih diproses.']);
    }
    $db->claims->insertOne([
        'itemId' => $itemId,
        'userId' => $userId,
        'proofDescription' => $proof,
        'status' => 'pending',
        'adminNote' => '',
        'createdAt' => new MongoDB\BSON\UTCDateTime(),
    ]);
    respond(201, ['message' => 'Klaim terkirim.']);
}

function claimRow($db, $claim, bool $admin): array
{
    $item = $db->items->findOne(['_id' => $claim['itemId']]);
    $row = [
        'id' => (string) $claim['_id'],
        'name' => $item['name'] ?? '(barang dihapus)',
        'proof' => $claim['proofDescription'],
        'status' => $claim['status'],
        'type' => $item['type'] ?? 'found',
        'note' => $claim['adminNote'],
    ];
    if ($admin) {
        $user = $db->users->findOne(['_id' => $claim['userId']]);
        $row['claimant'] = $user['email'] ?? '-';
    } elseif ($claim['status'] === 'approved') {
        $row['phone'] = $item['phone'] ?? ''; // nomor pelapor hanya setelah disetujui
    }
    return $row;
}

function myClaims($db): void
{
    $rows = [];
    foreach ($db->claims->find(['userId' => requireLogin(), 'deletedAt' => null], ['sort' => ['createdAt' => -1]]) as $claim) {
        $rows[] = claimRow($db, $claim, false);
    }
    respond(200, $rows);
}
