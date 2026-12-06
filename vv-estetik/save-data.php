<?php
// Серверное сохранение изменений из admin.html на PHP-хостинге (REG.RU / Timeweb / Beget)
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$payload = json_decode($raw, true);
if (!is_array($payload) || !isset($payload['data']) || !is_array($payload['data'])) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid payload']);
    exit;
}

$dataFile = __DIR__ . '/js/data.js';
$backupFile = __DIR__ . '/js/data.backup.js';

// Читаем текущий PIN из js/data.js (по умолчанию vvestetik2026)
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
    echo json_encode(['ok' => false, 'error' => 'Неверный пароль администратора']);
    exit;
}

$json = json_encode($payload['data'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
if ($json === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'JSON encode error']);
    exit;
}

$output = "// Полные данные клиники ВВ Эстетик (ООО ЦКС «ВВ Дент»)\nwindow.VV_DEFAULT_DATA = " . $json . ";\n";

if (is_file($dataFile)) {
    @copy($dataFile, $backupFile);
}

$tmpFile = $dataFile . '.tmp';
if (file_put_contents($tmpFile, $output, LOCK_EX) === false || !@rename($tmpFile, $dataFile)) {
    @unlink($tmpFile);
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Нет прав на запись js/data.js']);
    exit;
}

echo json_encode(['ok' => true, 'savedAt' => date('d.m.Y H:i:s')]);
