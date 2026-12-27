import type { PieceSymbol } from 'chess.js'

interface PieceText {
  name: string
  /** Mit Artikel im Nominativ, Akkusativ und mit Possessivwort */
  der: string
  den: string
  dein: string
  deinen: string
  how: string
  unit: string
}

export const PIECES: Record<PieceSymbol, PieceText> = {
  p: {
    name: 'Bauer', der: 'der Bauer', den: 'den Bauern', dein: 'dein Bauer', deinen: 'deinen Bauern',
    how: 'Zieht ein Feld vorwärts, vom Startfeld aus auch zwei. Schlägt schräg nach vorn. Wert 1.',
    unit: 'bauer',
  },
  n: {
    name: 'Springer', der: 'der Springer', den: 'den Springer', dein: 'dein Springer',
    deinen: 'deinen Springer',
    how: 'Zieht im L: zwei Felder gerade, eins zur Seite. Darf über Figuren springen. Wert 3.',
    unit: 'springer',
  },
  b: {
    name: 'Läufer', der: 'der Läufer', den: 'den Läufer', dein: 'dein Läufer',
    deinen: 'deinen Läufer',
    how: 'Zieht schräg, so weit der Weg frei ist. Bleibt immer auf seiner Feldfarbe. Wert 3.',
    unit: 'laeufer',
  },
  r: {
    name: 'Turm', der: 'der Turm', den: 'den Turm', dein: 'dein Turm', deinen: 'deinen Turm',
    how: 'Zieht gerade in alle vier Richtungen, so weit der Weg frei ist. Wert 5.',
    unit: 'turm',
  },
  q: {
    name: 'Dame', der: 'die Dame', den: 'die Dame', dein: 'deine Dame', deinen: 'deine Dame',
    how: 'Zieht gerade und schräg, so weit der Weg frei ist. Wert 9.',
    unit: 'dame',
  },
  k: {
    name: 'König', der: 'der König', den: 'den König', dein: 'dein König', deinen: 'deinen König',
    how: 'Zieht ein Feld in jede Richtung, aber nie auf ein angegriffenes Feld.',
    unit: 'koenig',
  },
}
