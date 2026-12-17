// Zeitplan der AnalyticsAnimation. Server (Endzustand) und Browser (Animation) rechnen mit derselben Funktion.

/** Länge eines Durchlaufs in Millisekunden, danach beginnt er von vorn */
export const DAUER = 15000;
/** Zeitpunkt, der ohne Animation gezeigt wird: Frage gestellt, Antwort gefunden */
export const ENDZUSTAND = 13000;

export const FRAGE = 'Warum ist unser Umsatz im Oktober gesunken?';
export const MONATE = ['Jul', 'Aug', 'Sep', 'Okt'];

/** Umsatz in Tsd. € je Region, Juli bis Oktober. Der letzte Eintrag ist die gesuchte Region. */
export const TABELLE = [
  { name: 'Nord', werte: [412, 405, 418, 426] },
  { name: 'Süd', werte: [388, 392, 380, 384] },
  { name: 'Ost', werte: [296, 301, 305, 302] },
  { name: 'Mitte', werte: [254, 260, 262, 270] },
  { name: 'West', werte: [341, 338, 335, 295] },
];
export const GEFUNDEN = 'West';

/** Veränderung Oktober zum Vormonat in Prozent, sortiert nach Größe */
export const AENDERUNG = [
  { name: 'West', prozent: -11.9 },
  { name: 'Ost', prozent: -1.0 },
  { name: 'Süd', prozent: 1.1 },
  { name: 'Nord', prozent: 2.0 },
  { name: 'Mitte', prozent: 3.1 },
];
const GROESSTE = Math.max(...AENDERUNG.map((a) => Math.abs(a.prozent)));
/** Größte Balkenbreite in Prozent der Spur, ausgehend von der Mitte */
const BALKEN_MAX = 46;

/** Lieferzeit West in Tagen, KW 38–43, als Punkte im SVG (viewBox 240 × 96) */
export const LINIE = [
  { x: 20, y: 63 },
  { x: 60, y: 63 },
  { x: 100, y: 56 },
  { x: 140, y: 49 },
  { x: 180, y: 35 },
  { x: 220, y: 21 },
];
/** Länge des Linienzugs, für stroke-dasharray */
export const LINIE_LAENGE = 220;

/** Arbeitsschritte im Fenster. Frage (darüber) und Antwort (darunter) stehen außerhalb. */
export const STUFEN = [
  { label: 'Daten durchsuchen', von: 2900, bis: 4700 },
  { label: 'Vergleichen', von: 4700, bis: 6700 },
  { label: 'Ursache prüfen', von: 6700, bis: 8500 },
];

export const STATUS = {
  bereit: '○ wartet auf Daten',
  laeuft: '● Auswertung läuft',
  fertig: '✓ ausgewertet',
} as const;

export interface Balken {
  links: number;
  breite: number;
  beschriftet: boolean;
}

export interface AnalyseZustand {
  frage: string;
  /** Index der Zeile, die gerade durchsucht wird, sonst -1 */
  scan: number;
  gefunden: boolean;
  balken: Balken[];
  linieSichtbar: boolean;
  /** stroke-dashoffset des Linienzugs */
  linieVersatz: number;
  punkte: boolean[];
  /** Die drei Teile der Antwort: Kennzahl, Ursache, Empfehlung */
  antwort: boolean[];
  stufen: ('offen' | 'aktiv' | 'fertig')[];
  status: keyof typeof STATUS;
}

const begrenze = (x: number) => Math.max(0, Math.min(1, x));

export const prozent = (p: number) => `${p > 0 ? '+' : '−'}${Math.abs(p).toFixed(1).replace('.', ',')} %`;

export function analyseZustand(t: number): AnalyseZustand {
  const zeichen = Math.max(0, Math.min(FRAGE.length, Math.floor((t - 300) / 55)));
  const linie = begrenze((t - 6800) / 1400);

  return {
    frage: FRAGE.slice(0, zeichen),
    scan: t >= 3000 && t < 4700 ? Math.floor((t - 3000) / 340) : -1,
    gefunden: t >= 4700,
    balken: AENDERUNG.map((a, i) => {
      const g = begrenze((t - 4800 - i * 160) / 900);
      const breite = (Math.abs(a.prozent) / GROESSTE) * BALKEN_MAX * g;
      return { breite, links: a.prozent < 0 ? 50 - breite : 50, beschriftet: g > 0.95 };
    }),
    linieSichtbar: t > 6600,
    linieVersatz: LINIE_LAENGE * (1 - linie),
    punkte: LINIE.map((_, k) => t > 6800 && linie >= k / (LINIE.length - 1) - 0.001),
    antwort: [t > 8600, t > 9400, t > 10200],
    stufen: STUFEN.map((s) => (t >= s.bis ? 'fertig' : t >= s.von ? 'aktiv' : 'offen')),
    status: t < 2900 ? 'bereit' : t < 8500 ? 'laeuft' : 'fertig',
  };
}
