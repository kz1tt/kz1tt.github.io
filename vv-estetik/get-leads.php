<?php
// Серверное чтение и управление заявками/НОК для admin.html (защищено паролем)
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$payload = json_decode($raw, true);
if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON']);
    exit;
}

$dataFile = __DIR__ . '/js/data.js';
$expectedPin = 'vvestetik2026';
if (is_file($dataFile)) {
    $current = file_get_contents($dataFile);
    if ($current !== false && preg_match('/"adminPin"\s*:\s*"([^"]+)"/', $current, $m)) {
        $expectedPin = $m[1];
    }
}

$providedPin = isset($payload['pin']) ? (string)$payload['pin'] : '';
if ($providedPin === '' || !hash_equals($expectedPin, $providedPin)) {
    http_response_code(403);
    echo json_encode(['ok' => false, 'error' => 'Forbidden']);
    exit;
}

$dataDir   = __DIR__ . '/data';
$leadsFile = $dataDir . '/leads.json';
$nokFile   = $dataDir . '/nok.json';

function readJsonList($file) {
    if (!is_file($file)) return [];
    $d = json_decode((string)@file_get_contents($file), true);
    return is_array($d) ? $d : [];
}

$action = isset($payload['action']) ? (string)$payload['action'] : 'list';

if ($action === 'updateStatus' && isset($payload['id'], $payload['status'])) {
    $leads = readJsonList($leadsFile);
    foreach ($leads as &$l) {
        if ((string)($l['id'] ?? '') === (string)$payload['id']) {
            $l['status'] = strip_tags((string)$payload['status']);
            break;
        }
    }
    unset($l);
    @file_put_contents($leadsFile, json_encode($leads, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
    echo json_encode(['ok' => true, 'leads' => $leads]);
    exit;
}

echo json_encode([
    'ok'    => true,
    'leads' => readJsonList($leadsFile),
    'nok'   => readJsonList($nokFile),
]);
