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
    foreach ($db->items->find([], ['sort' => ['createdAt' => -1]]) as $i) {
        $data['items'][] = ['id' => (string) $i['_id'], 'name' => $i['name'], 'type' => $i['type'], 'location' => $i['location'],
            'description' => $i['description'], 'status' => $i['status'], 'verification' => $i['verificationStatus']];
    }
    foreach ($db->claims->find([], ['sort' => ['createdAt' => -1]]) as $c) {
        $data['claims'][] = claimRow($db, $c, true);
    }
    foreach ($db->users->find() as $u) {
        $data['users'][] = ['id' => (string) $u['_id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role']];
    }
    respond(200, $data);
}

function adminAction($db, array $input): void
{
    $me = requireAdmin($db);
    $id = oid($input['id'] ?? '');
    $value = (string) ($input['value'] ?? '');
    $target = (string) ($input['target'] ?? '');

    if ($target === 'item' && in_array($value, ['approved', 'rejected'], true)) {
        $db->items->updateOne(['_id' => $id], ['$set' => ['verificationStatus' => $value]]);
    } elseif ($target === 'item' && $value === 'delete') {
        $db->items->deleteOne(['_id' => $id]);
        $db->claims->deleteMany(['itemId' => $id]);
    } elseif ($target === 'claim' && in_array($value, ['approved', 'rejected'], true)) {
        $claim = $db->claims->findOne(['_id' => $id, 'status' => 'pending']);
        if (!$claim) {
            respond(409, ['message' => 'Klaim sudah diproses.']);
        }
        if ($value === 'approved') {
            $r = $db->items->updateOne(['_id' => $claim['itemId'], 'status' => 'Tersedia'], ['$set' => ['status' => 'Dikembalikan']]);
            if (!$r->getModifiedCount()) {
                respond(409, ['message' => 'Barang sudah tidak tersedia.']);
            }
            $db->claims->updateMany(['itemId' => $claim['itemId'], '_id' => ['$ne' => $id]], ['$set' => ['status' => 'rejected']]);
        }
        $db->claims->updateOne(['_id' => $id], ['$set' => ['status' => $value, 'adminNote' => trim((string) ($input['note'] ?? ''))]]);
    } elseif ($target === 'user' && in_array($value, ['user', 'admin'], true) && (string) $id !== (string) $me) {
        $db->users->updateOne(['_id' => $id], ['$set' => ['role' => $value]]);
    } else {
        respond(422, ['message' => 'Aksi tidak valid.']);
    }
    respond(200, ['message' => 'Berhasil.']);
}
