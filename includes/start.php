<?php
/** NeuroNet2 - gemeinsamer Start jeder Seite: Wartungsmodus, Seitenkopf und Seitenfuss. */

if (file_exists(dirname(__DIR__) . '/app_offline.htm')) {
    http_response_code(503);
    readfile(dirname(__DIR__) . '/app_offline.htm');
    exit;
}

const NN2_VERSION = '1.1.0';

function h(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
}

/** Cache-Buster für statische Dateien. */
function asset(string $pfad): string
{
    $datei = dirname(__DIR__) . '/' . $pfad;
    return h($pfad . '?v=' . (is_file($datei) ? filemtime($datei) : NN2_VERSION));
}

/** Seitenkopf. $seite: Dateiname für die Canonical-Adresse (leer = Startseite), $tracker: Besucherstatistik einbinden. */
function kopf(string $titel, string $beschreibung, string $seite = '', bool $tracker = false): void
{
    ?>
<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= h($titel) ?></title>
<meta name="description" content="<?= h($beschreibung) ?>">
<link rel="canonical" href="https://masdrive.ch/neuronet2/<?= h($seite) ?>">
<meta property="og:type" content="website">
<meta property="og:title" content="<?= h($titel) ?>">
<meta property="og:description" content="<?= h($beschreibung) ?>">
<meta property="og:url" content="https://masdrive.ch/neuronet2/<?= h($seite) ?>">
<link rel="icon" href="<?= asset('favicon.ico') ?>">
<link rel="apple-touch-icon" sizes="180x180" href="assets/icons/apple-touch-icon.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="NeuroNet2">
<meta name="theme-color" content="#0b1220">
<link rel="stylesheet" href="<?= asset('assets/app.css') ?>">
<?php if ($tracker): ?>
<script defer src="https://masdrive.ch/analytics/tracker.js" data-site="67F7BCCB"></script>
<?php endif; ?>
</head>
<body>
<div class="wrap">
<?php
}

function fuss(): void
{
    ?>
  <footer class="fuss">NeuroNet2 <?= h(NN2_VERSION) ?> · Martin Allemann · <a href="https://www.masdrive.ch" target="_blank" rel="noopener">masdrive.ch</a></footer>
</div>
</body>
</html>
<?php
}
