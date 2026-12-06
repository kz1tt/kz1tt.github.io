<?php
// Обработчик заявок и анкет НОК для российского PHP-хостинга (REG.RU / Timeweb / Beget)
// 1) Сохраняет все заявки на сервере (data/leads.json, data/nok.json) для админки
// 2) Отправляет письмо через авторизованный SMTP (или fallback mail() с -f)
// 3) При наличии токена дублирует заявку в Telegram
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

// === НАСТРОЙКИ ПОЧТЫ И TELEGRAM ===
$CLINIC_EMAIL = 'vv.estetik@mail.ru';

// Почтовый ящик на домене (создаётся в ISPmanager -> Почта -> Почтовые ящики)
$FROM_EMAIL = 'noreply@vv-estetik.ru';
$FROM_NAME  = 'ВВ Эстетик';

// Авторизованный SMTP (работает стабильно с Mail.ru без попадания в спам/отклонения)
$SMTP_HOST = 'mail.hosting.reg.ru';
$SMTP_PORT = 465; // SSL
$SMTP_USER = 'noreply@vv-estetik.ru';
$SMTP_PASS = '';  // Заполняется после создания ящика в ISPmanager

// Опционально: уведомления в Telegram
$TELEGRAM_BOT_TOKEN = '';
$TELEGRAM_CHAT_ID   = '';

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid JSON']);
    exit;
}

$type    = isset($data['type']) ? strip_tags((string)$data['type']) : 'booking';
$name    = isset($data['name']) ? trim(strip_tags((string)$data['name'])) : '';
$phone   = isset($data['phone']) ? trim(strip_tags((string)$data['phone'])) : '';
$doctor  = isset($data['doctor']) ? trim(strip_tags((string)$data['doctor'])) : '';
$service = isset($data['service']) ? trim(strip_tags((string)$data['service'])) : '';
$comment = isset($data['comment']) ? trim(strip_tags((string)$data['comment'])) : '';
$average = isset($data['average']) ? trim(strip_tags((string)$data['average'])) : '';
$nowStr  = date('d.m.Y, H:i:s');

// === 1. Сохраняем заявку на сервере (чтобы ни одна заявка не потерялась и была видна в admin.html) ===
$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0750, true);
}
if (!is_file($dataDir . '/.htaccess')) {
    @file_put_contents($dataDir . '/.htaccess', "Require all denied\nDeny from all\n");
}

function appendJsonRecord($file, $record, $max = 300) {
    $list = [];
    if (is_file($file)) {
        $decoded = json_decode((string)@file_get_contents($file), true);
        if (is_array($decoded)) {
            $list = $decoded;
        }
    }
    array_unshift($list, $record);
    $list = array_slice($list, 0, $max);
    @file_put_contents($file, json_encode($list, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
}

if ($type === 'nok') {
    appendJsonRecord($dataDir . '/nok.json', [
        'id'        => isset($data['id']) ? $data['id'] : (int)(microtime(true) * 1000),
        'type'      => 'nok',
        'createdAt' => $nowStr,
        'scores'    => isset($data['scores']) && is_array($data['scores']) ? $data['scores'] : [],
        'average'   => $average,
        'comment'   => $comment,
    ]);
    $subject = 'ВВ Эстетик: новая анкета НОК (' . $average . '/5)';
    $text = "Новая оценка качества (НОК)\n"
        . "Средний балл: {$average} / 5\n"
        . "Комментарий: " . ($comment !== '' ? $comment : '-') . "\n"
        . "Дата: {$nowStr}";
} else {
    $label = $type === 'callback' ? 'Обратный звонок' : 'Запись на приём';
    appendJsonRecord($dataDir . '/leads.json', [
        'id'        => isset($data['id']) ? $data['id'] : (int)(microtime(true) * 1000),
        'type'      => $type,
        'createdAt' => $nowStr,
        'name'      => $name,
        'phone'     => $phone,
        'doctor'    => $doctor,
        'service'   => $service !== '' ? $service : $label,
        'status'    => 'Новая',
    ]);
    $subject = 'ВВ Эстетик: ' . $label . ($phone !== '' ? ' (' . $phone . ')' : '');
    $text = "Новая заявка с сайта ВВ Эстетик (vv-estetik.ru)\n"
        . "Тип: {$label}\n"
        . "Имя: {$name}\n"
        . "Телефон: {$phone}\n"
        . ($doctor !== '' ? "Врач: {$doctor}\n" : '')
        . ($service !== '' ? "Услуга / время: {$service}\n" : '')
        . "Дата: {$nowStr}";
}

// === 2. Pure-PHP SMTP отправка через SSL (465) ===
function smtpRead($fp) {
    $resp = '';
    while ($line = fgets($fp, 515)) {
        $resp .= $line;
        if (isset($line[3]) && $line[3] === ' ') {
            break;
        }
    }
    return $resp;
}

function smtpSend($host, $port, $user, $pass, $fromEmail, $fromName, $toEmail, $subject, $body, &$err) {
    $ctx = stream_context_create(['ssl' => ['verify_peer' => false, 'verify_peer_name' => false]]);
    $fp = @stream_socket_client("ssl://{$host}:{$port}", $errno, $errstr, 10, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) {
        $err = "SMTP connect failed: {$errstr} ({$errno})";
        return false;
    }
    stream_set_timeout($fp, 10);

    $expect = function($code) use ($fp, &$err) {
        $r = smtpRead($fp);
        if (strpos($r, (string)$code) !== 0) {
            $err = "SMTP unexpected response (want {$code}): " . trim($r);
            return false;
        }
        return true;
    };

    $cmd = function($line, $code) use ($fp, $expect) {
        fwrite($fp, $line . "\r\n");
        return $expect($code);
    };

    if (!$expect(220)) { fclose($fp); return false; }
    if (!$cmd('EHLO vv-estetik.ru', 250)) { fclose($fp); return false; }
    if (!$cmd('AUTH LOGIN', 334)) { fclose($fp); return false; }
    if (!$cmd(base64_encode($user), 334)) { fclose($fp); return false; }
    if (!$cmd(base64_encode($pass), 235)) { fclose($fp); return false; }
    if (!$cmd("MAIL FROM:<{$fromEmail}>", 250)) { fclose($fp); return false; }
    if (!$cmd("RCPT TO:<{$toEmail}>", 250)) { fclose($fp); return false; }
    if (!$cmd('DATA', 354)) { fclose($fp); return false; }

    $encFrom = '=?UTF-8?B?' . base64_encode($fromName) . '?= <' . $fromEmail . '>';
    $encSubj = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $msgId   = '<' . uniqid('vv', true) . '@vv-estetik.ru>';
    $msg = "Date: " . date('r') . "\r\n"
        . "Message-ID: {$msgId}\r\n"
        . "From: {$encFrom}\r\n"
        . "To: <{$toEmail}>\r\n"
        . "Subject: {$encSubj}\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n"
        . "\r\n"
        . chunk_split(base64_encode($body))
        . "\r\n.";

    fwrite($fp, $msg . "\r\n");
    if (!$expect(250)) { fclose($fp); return false; }
    fwrite($fp, "QUIT\r\n");
    fclose($fp);
    return true;
}

$mailOk = false;
$mailMethod = 'none';
$mailErr = '';

if ($SMTP_PASS !== '') {
    $mailMethod = 'smtp';
    $mailOk = smtpSend($SMTP_HOST, $SMTP_PORT, $SMTP_USER, $SMTP_PASS, $FROM_EMAIL, $FROM_NAME, $CLINIC_EMAIL, $subject, $text, $mailErr);
}

if (!$mailOk) {
    $mailMethod = ($SMTP_PASS !== '') ? 'smtp_fallback_mail' : 'php_mail';
    $encFrom = '=?UTF-8?B?' . base64_encode($FROM_NAME) . '?= <' . $FROM_EMAIL . '>';
    $headers = "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "From: {$encFrom}\r\n"
        . "Reply-To: {$CLINIC_EMAIL}\r\n";
    $mailOk = @mail($CLINIC_EMAIL, '=?UTF-8?B?' . base64_encode($subject) . '?=', $text, $headers, '-f' . $FROM_EMAIL);
    if (!$mailOk && $mailErr === '') {
        $last = error_get_last();
        $mailErr = $last ? $last['message'] : 'mail() returned false';
    }
}

@file_put_contents(
    $dataDir . '/mail.log',
    "[{$nowStr}] method={$mailMethod} ok=" . ($mailOk ? '1' : '0') . " to={$CLINIC_EMAIL} err={$mailErr}\n",
    FILE_APPEND | LOCK_EX
);

// === 3. Отправка в Telegram (если указаны токен и chat_id) ===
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

echo json_encode(['ok' => true, 'mailOk' => $mailOk, 'method' => $mailMethod]);
