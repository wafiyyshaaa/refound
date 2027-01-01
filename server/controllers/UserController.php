<?php

// Role dicek langsung ke database, bukan hanya dari session
function requireAdmin($db): MongoDB\BSON\ObjectId
{
    $id = requireLogin();
    if (($db->users->findOne(['_id' => $id])['role'] ?? '') !== 'admin') {
        respond(403, ['message' => 'Khusus admin.']);
    }
    return $id;
}

function adminData($db): void
{
    requireAdmin($db);
    $data = ['items' => [], 'claims' => [], 'users' => []];
    foreach ($db->items->find(['deletedAt' => null], ['sort' => ['createdAt' => -1]]) as $i) {
        $data['items'][] = ['id' => (string) $i['_id'], 'name' => $i['name'], 'type' => $i['type'], 'location' => $i['location'],
            'description' => $i['description'], 'status' => $i['status'], 'verification' => $i['verificationStatus'],
            'reporter' => isset($i['reporterName']) ? "{$i['reporterName']}, {$i['major']} ({$i['faculty']}), semester {$i['semester']}" : '-'];
    }
    foreach ($db->claims->find(['deletedAt' => null], ['sort' => ['createdAt' => -1]]) as $c) {
        $data['claims'][] = claimRow($db, $c, true);
    }
    foreach ($db->users->find(['deletedAt' => null]) as $u) {
        $data['users'][] = ['id' => (string) $u['_id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role'], 'active' => $u['active'] ?? true];
    }
    respond(200, $data);
}

function adminAction($db, array $input): void
{
    $me = requireAdmin($db);
    $id = oid($input['id'] ?? '');
    $value = (string) ($input['value'] ?? '');
    $deleted = ['$set' => ['deletedAt' => new MongoDB\BSON\UTCDateTime()]];
    $target = (string) ($input['target'] ?? '');

    if ($target === 'item' && in_array($value, ['approved', 'rejected'], true)) {
        $db->items->updateOne(['_id' => $id], ['$set' => ['verificationStatus' => $value]]);
    } elseif ($target === 'item' && $value === 'delete') {
        $db->items->updateOne(['_id' => $id], $deleted);
        $db->claims->updateMany(['itemId' => $id], $deleted);
    } elseif ($target === 'claim' && in_array($value, ['approved', 'rejected'], true)) {
        $claim = $db->claims->findOne(['_id' => $id, 'status' => 'pending', 'deletedAt' => null]);
        if (!$claim) {
            respond(409, ['message' => 'Klaim sudah diproses.']);
        }
        // Barang hilang: disetujui belum berarti kembali, pemilik yang menandai
        $item = $db->items->findOne(['_id' => $claim['itemId']]);
        if ($value === 'approved') {
            $available = ['_id' => $claim['itemId'], 'status' => 'Tersedia', 'deletedAt' => null];
            if (!$db->items->findOne($available)) {
                respond(409, ['message' => 'Barang sudah tidak tersedia.']);
            }
            if ($item['type'] === 'found') {
                $db->items->updateOne($available, ['$set' => ['status' => 'Dikembalikan']]);
                $db->claims->updateMany(['itemId' => $claim['itemId'], '_id' => ['$ne' => $id]], ['$set' => ['status' => 'rejected']]);
            }
        }
        $db->claims->updateOne(['_id' => $id], ['$set' => ['status' => $value, 'adminNote' => trim((string) ($input['note'] ?? ''))]]);
    } elseif ($target === 'user' && in_array($value, ['user', 'admin'], true) && (string) $id !== (string) $me) {
        $db->users->updateOne(['_id' => $id], ['$set' => ['role' => $value]]);
    } elseif ($target === 'user' && in_array($value, ['activate', 'deactivate'], true) && (string) $id !== (string) $me) {
        $db->users->updateOne(['_id' => $id], ['$set' => ['active' => $value === 'activate']]);
    } elseif ($target === 'user' && $value === 'delete' && (string) $id !== (string) $me) {
        // Soft delete akun beserta laporan dan klaimnya
        foreach ($db->items->find(['userId' => $id]) as $item) {
            $db->claims->updateMany(['itemId' => $item['_id']], $deleted);
        }
        $db->items->updateMany(['userId' => $id], $deleted);
        $db->claims->updateMany(['userId' => $id], $deleted);
        $db->users->updateOne(['_id' => $id], $deleted);
    } else {
        respond(422, ['message' => 'Aksi tidak valid.']);
    }
    respond(200, ['message' => 'Berhasil.']);
}
