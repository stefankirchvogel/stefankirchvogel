<?php
/**
 * Nimmt das Kontaktformular (src/components/sk/ContactForm.astro) entgegen und
 * schickt die Anfrage als strukturierte Text-Mail.
 *
 * Antwortet mit JSON, wenn das Formular per JavaScript sendet (Accept: application/json),
 * sonst mit einer Weiterleitung auf /danke bzw. einer kurzen Fehlerseite.
 */

declare(strict_types=1);

// ── Einstellungen ────────────────────────────────────────────────────────────
// Absender muss ein echtes Postfach der eigenen Domain sein, sonst landet die Mail im Spam.
const EMPFAENGER = 'stefan@kirchvogel.tech';
const ABSENDER = 'stefan@kirchvogel.tech';
const ABSENDER_NAME = 'Kontaktformular kirchvogel.tech';
const DANKE_SEITE = '/danke';
const KONTAKT_SEITE = '/kontakt';

const MAX_ANLIEGEN = 2000;
const MAX_ZEILE = 200;

// Spamschutz
const MIN_DAUER_MS = 3000; // Schneller kann kein Mensch das Formular ausfüllen.
const MAX_LINKS = 2;       // Mehr Links im Anliegen sind fast immer Werbespam.
const OPTIONEN = [
    'wie' => ['Egal', 'Video-Call', 'Telefon', 'Vor Ort in Köln'],
    'wann' => ['Jederzeit', 'Vormittags', 'Nachmittags'],
];

// ── Hilfsfunktionen ──────────────────────────────────────────────────────────
$willJson = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function antworte(bool $ok, int $status, string $meldung = ''): never
{
    global $willJson;
    http_response_code($status);

    if ($willJson) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'meldung' => $meldung], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($ok) {
        header('Location: ' . DANKE_SEITE, true, 303);
        exit;
    }

    header('Content-Type: text/html; charset=utf-8');
    $text = htmlspecialchars($meldung, ENT_QUOTES, 'UTF-8');
    $mail = htmlspecialchars(EMPFAENGER, ENT_QUOTES, 'UTF-8');
    echo "<!DOCTYPE html><html lang=\"de\"><meta charset=\"utf-8\"><meta name=\"robots\" content=\"noindex\">"
        . "<title>Anfrage nicht gesendet</title><p>{$text}</p>"
        . "<p>Bitte schreiben Sie mir an <a href=\"mailto:{$mail}\">{$mail}</a> oder "
        . "<a href=\"" . KONTAKT_SEITE . "\">gehen Sie zurück zum Formular</a>.</p></html>";
    exit;
}

/** Einzeiliger Wert: ohne Zeilenumbrüche (verhindert eingeschleuste Mail-Header) und gekürzt. */
function zeile(string $name): string
{
    $wert = trim(preg_replace('/[\r\n\t]+/', ' ', (string) ($_POST[$name] ?? '')));
    return mb_substr($wert, 0, MAX_ZEILE);
}

/** Zählt Links wie https://…, http://…, www.… und BBCode-[url]. */
function anzahlLinks(string $text): int
{
    // "www." nur ohne vorangehendes "/", sonst zählt https://www.… doppelt.
    return preg_match_all('~https?://|(?<![/\w])www\.|\[url~i', $text);
}

// ── Anfrage prüfen ───────────────────────────────────────────────────────────
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    antworte(false, 405, 'Diese Adresse nimmt nur Formularanfragen entgegen.');
}

// Honeypot: Das Feld ist für Menschen unsichtbar. Ist es ausgefüllt, war es ein Bot.
// Wir melden trotzdem Erfolg, damit der Bot nichts daraus lernt.
if (trim((string) ($_POST['fax'] ?? '')) !== '') {
    antworte(true, 200);
}

// Zeitsperre: Das Formular-Skript misst, wie lange die Seite bis zum Absenden offen war.
// Fehlt der Wert, kam die Anfrage ohne JavaScript; dann greifen nur die übrigen Prüfungen.
// Kein vorgetäuschter Erfolg: Ein sehr schneller Mensch kann einfach noch einmal senden.
$dauer = $_POST['dauer'] ?? null;
if ($dauer !== null && (!ctype_digit((string) $dauer) || (int) $dauer < MIN_DAUER_MS)) {
    antworte(false, 422, 'Das ging etwas zu schnell. Bitte senden Sie das Formular noch einmal ab.');
}

$name = zeile('name');
$email = zeile('email');
$unternehmen = zeile('unternehmen');
$website = zeile('website');
$wie = zeile('wie');
$wann = zeile('wann');
$anliegen = trim(str_replace("\r\n", "\n", (string) ($_POST['anliegen'] ?? '')));

if ($name === '') {
    antworte(false, 422, 'Bitte geben Sie Ihren Namen ein.');
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    antworte(false, 422, 'Bitte prüfen Sie die E-Mail-Adresse.');
}
if (mb_strlen($anliegen) > MAX_ANLIEGEN) {
    antworte(false, 422, 'Bitte kürzen Sie Ihren Text auf höchstens 2.000 Zeichen.');
}

// Linkfilter: Links in Name oder Unternehmen sind typisch für Spam-Bots, ebenso viele Links im Anliegen.
// Die Meldung sagt, was zu ändern ist, damit ein Mensch die Anfrage korrigieren kann.
if (anzahlLinks($name . ' ' . $unternehmen) > 0) {
    antworte(false, 422, 'Bitte geben Sie bei Name und Unternehmen keine Links an.');
}
if (anzahlLinks($anliegen) > MAX_LINKS) {
    antworte(false, 422, 'Bitte nennen Sie im Anliegen höchstens ' . MAX_LINKS . ' Links.');
}
if (!in_array($wie, OPTIONEN['wie'], true)) {
    $wie = OPTIONEN['wie'][0];
}
if (!in_array($wann, OPTIONEN['wann'], true)) {
    $wann = OPTIONEN['wann'][0];
}

// ── Mail zusammenbauen ───────────────────────────────────────────────────────
$leer = '–';
$zeitpunkt = (new DateTimeImmutable('now', new DateTimeZone('Europe/Berlin')))->format('d.m.Y, H:i');

$betreff = 'Kontaktanfrage: ' . $name . ($unternehmen !== '' ? " ({$unternehmen})" : '');

$text = implode("\n", [
    'Neue Anfrage über das Kontaktformular auf kirchvogel.tech',
    '',
    'Name:         ' . $name,
    'E-Mail:       ' . $email,
    'Unternehmen:  ' . ($unternehmen !== '' ? $unternehmen : $leer),
    'Website:      ' . ($website !== '' ? $website : $leer),
    '',
    'Gespräch:     ' . $wie,
    'Zeit:         ' . $wann,
    '',
    'Anliegen:',
    $anliegen !== '' ? $anliegen : $leer,
    '',
    '──',
    'Gesendet am ' . $zeitpunkt . ' Uhr. Mit „Antworten“ schreiben Sie direkt an ' . $email . '.',
]);

$header = implode("\r\n", [
    'From: ' . mb_encode_mimeheader(ABSENDER_NAME, 'UTF-8', 'Q') . ' <' . ABSENDER . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
]);

$gesendet = mail(
    EMPFAENGER,
    mb_encode_mimeheader($betreff, 'UTF-8', 'Q'),
    $text,
    $header,
    '-f' . ABSENDER
);

if (!$gesendet) {
    antworte(false, 500, 'Ihre Anfrage konnte gerade nicht gesendet werden.');
}

antworte(true, 200);
