<?php
// Приём заявки с формы и отправка на почту компании. Положите рядом с index.html на хостинг с PHP.
const TO   = 'tdbkkz@bk.ru';
const FROM = 'no-reply@ВАШ-ДОМЕН.ru';   // ящик на вашем домене, иначе письма уйдут в спам
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function fail(int $code, string $msg) { http_response_code($code); exit(json_encode(['ok' => false, 'error' => $msg])); }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'method');

// не чаще 5 заявок в час с одного IP
$f = sys_get_temp_dir() . '/bkkz_' . md5($_SERVER['REMOTE_ADDR'] ?? '');
$log = array_filter(@file($f, FILE_IGNORE_NEW_LINES) ?: [], fn($t) => $t > time() - 3600);
if (count($log) >= 5) fail(429, 'rate');
file_put_contents($f, implode("\n", [...$log, time()]));

$in = json_decode(file_get_contents('php://input', false, null, 0, 20000), true);
if (!is_array($in) || ($in['_t'] ?? 0) < 3) fail(400, 'bad');

$clean = fn($v, $n = 300) => trim(mb_substr(preg_replace('/[\x00-\x1f<>]/u', ' ', (string)$v), 0, $n));
$d = [];
foreach (['Компания', 'ИНН', 'Регион', 'Контактное лицо', 'Телефон', 'E-mail', 'Комментарий'] as $k)
    $d[$k] = $clean($in[$k] ?? '', $k === 'Комментарий' ? 1000 : 150);

if (!preg_match('/^\d{10}(\d{2})?$/', $d['ИНН'])) fail(422, 'inn');
if (!filter_var($d['E-mail'], FILTER_VALIDATE_EMAIL)) fail(422, 'email');
if (!$d['Компания'] || !$d['Контактное лицо'] || !preg_match('/\d{5,}/', preg_replace('/\D/', '', $d['Телефон']))) fail(422, 'fields');

$body = "Новая заявка с сайта Карабуэль\n\n";
foreach ($d as $k => $v) $body .= "$k: $v\n";
$body .= "\nIP: " . ($_SERVER['REMOTE_ADDR'] ?? '') . "\nДата: " . date('d.m.Y H:i') . "\n";

$headers = "From: " . FROM . "\r\nReply-To: {$d['E-mail']}\r\nContent-Type: text/plain; charset=UTF-8\r\nX-Mailer: PHP";
$ok = mail(TO, '=?UTF-8?B?' . base64_encode('Заявка с сайта: ' . $d['Компания']) . '?=', $body, $headers);
$ok ? print(json_encode(['ok' => true])) : fail(500, 'mail');
