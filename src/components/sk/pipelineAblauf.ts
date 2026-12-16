// Zeitplan der PipelineAnimation. Server (Endzustand) und Browser (Animation) rechnen mit derselben Funktion.

/** Länge eines Durchlaufs in Millisekunden, danach beginnt er von vorn */
export const DAUER = 15000;
/** Zeitpunkt, der ohne Animation gezeigt wird: Lauf abgeschlossen, alles grün */
export const ENDZUSTAND = 12500;

export const QUELLEN = [
  { name: 'ERP', zeilen: 12480 },
  { name: 'CRM', zeilen: 8310 },
  { name: 'Online-Shop', zeilen: 19650 },
  { name: 'Excel-Listen', zeilen: 2140 },
  { name: 'Werbekonten', zeilen: 5630 },
];

export const LOG = [
  { ab: 900, zeit: '06:00:01', text: '› abrufen · 5 Quellen', ton: 'normal' },
  { ab: 3000, zeit: '06:00:14', text: '✓ 48.210 Zeilen geladen', ton: 'ok' },
  { ab: 4000, zeit: '06:01:02', text: '› bereinigen · 312 Dubletten entfernt', ton: 'normal' },
  { ab: 5100, zeit: '06:01:40', text: '› zusammenführen · Kunden-ID verknüpft', ton: 'normal' },
  { ab: 6200, zeit: '06:02:05', text: '⚠ Excel: Spalte „Region“ fehlt → gemeldet', ton: 'warnung' },
  { ab: 7200, zeit: '06:02:30', text: '✓ prüfen · Kernzahlen vollständig', ton: 'ok' },
  { ab: 11300, zeit: '06:04:00', text: '✓ Lauf abgeschlossen · nächster morgen 06:00', ton: 'ok' },
] as const;

/** Ziele rechts, in den Zeilen 2–4 des Rasters */
export const ZIELE = [
  { name: 'Dashboard', ab: 9800, fertig: '✓ live' },
  { name: 'Berichte', ab: 10300, fertig: '✓ aktualisiert 06:04' },
  { name: 'KI-Anwendung', ab: 10900, fertig: '✓ Daten bereit' },
];
export const ZIEL_WARTET = 'wartet …';

export const STUFEN = [
  { label: 'Abrufen', von: 700, bis: 3800 },
  { label: 'Bereinigen', von: 3800, bis: 5000 },
  { label: 'Zusammenführen', von: 5000, bis: 6600 },
  { label: 'Prüfen', von: 6600, bis: 8300 },
  { label: 'Bereitstellen', von: 8300, bis: 11300 },
];

export const STATUS = {
  wartet: '○ wartet auf 06:00',
  laeuft: '● läuft',
  fertig: '✓ erfolgreich',
} as const;

/** Balkenhöhen im Dashboard in Pixeln, der letzte ist hervorgehoben */
export const BALKEN = [10, 16, 12, 22, 18, 27];
export const LAGER_ZEILEN = 8;
export const PAKETE_JE_ZULAUF = 3;
export const PAKETE_MITTE = 4;
export const PAKETE_JE_AUSGANG = 3;

const GESAMT = QUELLEN.reduce((summe, quelle) => summe + quelle.zeilen, 0);

export interface Paket {
  /** Position auf der Leitung in Prozent */
  links: number;
  sichtbar: boolean;
}

export interface PipelineZustand {
  quellen: boolean[];
  /** Alle Datenpunkte in DOM-Reihenfolge: Zuläufe, Mitte, Ausgänge */
  pakete: Paket[];
  log: boolean[];
  mitteAn: boolean;
  ausgangAn: boolean;
  lagerGefuellt: number;
  datensaetze: string;
  balken: number[];
  ziele: boolean[];
  stufen: ('offen' | 'aktiv' | 'fertig')[];
  uhr: string;
  status: keyof typeof STATUS;
}

const begrenze = (x: number) => Math.max(0, Math.min(1, x));
export const zahl = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
/** Position in einem Kreislauf von `dauer` ms, auch für negative Zeiten */
const kreis = (x: number, dauer: number) => (((x % dauer) + dauer) % dauer) / dauer;

export function pipelineZustand(t: number): PipelineZustand {
  const pakete: Paket[] = [];

  const quellen = QUELLEN.map((_, i) => {
    const start = 700 + i * 380;
    for (let k = 0; k < PAKETE_JE_ZULAUF; k++) {
      const p = (t - start - k * 250) / 1500;
      pakete.push({ links: begrenze(p) * 100, sichtbar: p > 0 && p < 1 });
    }
    return t > start + 2000;
  });

  const mitteLaeuft = t > 5000 && t < 9200;
  for (let k = 0; k < PAKETE_MITTE; k++) {
    pakete.push({ links: kreis(t - 5000 + k * 300, 1200) * 100, sichtbar: mitteLaeuft });
  }

  const ausgangLaeuft = t > 8400 && t < 11600;
  ZIELE.forEach((_, j) => {
    for (let k = 0; k < PAKETE_JE_AUSGANG; k++) {
      pakete.push({ links: kreis(t - 8400 + k * 360 + j * 150, 1100) * 100, sichtbar: ausgangLaeuft });
    }
  });

  const fuellung = begrenze((t - 5400) / 3800);
  const sekunden = Math.min(240, ((t - 700) / 10600) * 240);
  const uhr =
    t < 700 ? '05:59:58' : `06:0${Math.floor(sekunden / 60)}:${String(Math.floor(sekunden % 60)).padStart(2, '0')}`;

  return {
    quellen,
    pakete,
    log: LOG.map((zeile) => t > zeile.ab),
    mitteAn: t > 5000,
    ausgangAn: t > 8400,
    // Eine Zeile gilt als gefüllt, sobald sie zur Hälfte erreicht ist
    lagerGefuellt: Math.max(0, Math.ceil(fuellung * LAGER_ZEILEN - 0.5)),
    datensaetze: zahl(GESAMT * fuellung),
    balken: BALKEN.map((h, i) => Math.max(3, h * begrenze((t - 9000 - i * 160) / 900))),
    ziele: ZIELE.map((ziel) => t > ziel.ab),
    stufen: STUFEN.map((stufe) => (t >= stufe.bis ? 'fertig' : t >= stufe.von ? 'aktiv' : 'offen')),
    uhr,
    status: t < 700 ? 'wartet' : t < 11300 ? 'laeuft' : 'fertig',
  };
}
