<?php
// Обработчик заявок и анкет НОК для российского PHP-хостинга (REG.RU / Timeweb / Beget)
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

// Настройки получателя (заполняются при переносе на домен клиники)
$CLINIC_EMAIL = 'vv.estetik@mail.ru';
$TELEGRAM_BOT_TOKEN = ''; // Вставьте токен бота при подключении Telegram
$TELEGRAM_CHAT_ID = '';   // Вставьте ID чата/группы клиники

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON']);
    exit;
}

$type = isset($data['type']) ? strip_tags((string)$data['type']) : 'booking';
$name = isset($data['name']) ? trim(strip_tags((string)$data['name'])) : '';
$phone = isset($data['phone']) ? trim(strip_tags((string)$data['phone'])) : '';
$doctor = isset($data['doctor']) ? trim(strip_tags((string)$data['doctor'])) : '';
$service = isset($data['service']) ? trim(strip_tags((string)$data['service'])) : '';
$comment = isset($data['comment']) ? trim(strip_tags((string)$data['comment'])) : '';
$average = isset($data['average']) ? trim(strip_tags((string)$data['average'])) : '';

if ($type === 'nok') {
    $subject = 'ВВ Эстетик: новая анкета НОК (' . $average . '/5)';
    $text = "Новая оценка качества (НОК)\n"
        . "Средний балл: {$average} / 5\n"
        . "Комментарий: " . ($comment ?: '-') . "\n"
        . "Дата: " . date('d.m.Y H:i');
} else {
    $label = $type === 'callback' ? 'Обратный звонок' : 'Запись на приём';
    $subject = 'ВВ Эстетик: ' . $label . ' (' . $phone . ')';
    $text = "Новая заявка с сайта ВВ Эстетик\n"
        . "Тип: {$label}\n"
        . "Имя: {$name}\n"
        . "Телефон: {$phone}\n"
        . ($doctor ? "Врач: {$doctor}\n" : '')
        . ($service ? "Услуга: {$service}\n" : '')
        . "Дата: " . date('d.m.Y H:i');
}

// 1. Отправка на почту клиники
$headers = "MIME-Version: 1.0\r\n"
    . "Content-Type: text/plain; charset=UTF-8\r\n"
    . "From: no-reply@" . preg_replace('/^www\./i', '', ($_SERVER['HTTP_HOST'] ?? 'vv-estetik.ru')) . "\r\n";
@mail($CLINIC_EMAIL, '=?UTF-8?B?' . base64_encode($subject) . '?=', $text, $headers);

// 2. Отправка в Telegram (если указаны токен и chat_id)
if ($TELEGRAM_BOT_TOKEN !== '' && $TELEGRAM_CHAT_ID !== '') {
    $url = "https://api.telegram.org/bot{$TELEGRAM_BOT_TOKEN}/sendMessage";
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 5,
        CURLOPT_POSTFIELDS => [
            'chat_id' => $TELEGRAM_CHAT_ID,
            'text' => $text,
        ],
    ]);
    @curl_exec($ch);
    curl_close($ch);
}

echo json_encode(['ok' => true]);
