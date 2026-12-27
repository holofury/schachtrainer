import type { Color } from 'chess.js'
import type { GameEnd, Strength } from '../domain/game'

export const STRENGTH_LABEL: Record<Strength, string> = {
  einsteiger: 'Einsteiger',
  leicht: 'Leicht',
  mittel: 'Mittel',
  stark: 'Stark',
}

export const colorLabel = (color: Color) => (color === 'w' ? 'Weiß' : 'Schwarz')

/** Ergebnis mit kurzer Erklärung des Fachbegriffs. */
export function describeEnd(end: GameEnd, player: Color): { title: string; detail: string } {
  const won = end.winner === player
  switch (end.reason) {
    case 'matt':
      return {
        title: won ? 'Schachmatt, du hast gewonnen' : 'Schachmatt, der Computer hat gewonnen',
        detail: 'Der König wird angegriffen und kein Zug kann ihn mehr retten.',
      }
    case 'patt':
      return {
        title: 'Unentschieden durch Patt',
        detail:
          'Die Seite am Zug hat keinen erlaubten Zug, ihr König wird aber nicht angegriffen.',
      }
    case 'material':
      return {
        title: 'Unentschieden, zu wenig Figuren',
        detail: 'Mit den übrigen Figuren kann keine Seite mehr mattsetzen.',
      }
    case 'wiederholung':
      return {
        title: 'Unentschieden durch Wiederholung',
        detail: 'Dieselbe Stellung ist dreimal entstanden.',
      }
    case 'fuenfzig':
      return {
        title: 'Unentschieden nach der 50-Züge-Regel',
        detail: 'Seit 50 Zügen wurde weder geschlagen noch ein Bauer gezogen.',
      }
    case 'aufgabe':
      return {
        title: 'Du hast aufgegeben',
        detail: 'Die Partie zählt als Sieg für den Computer.',
      }
    case 'abgebrochen':
      return { title: 'Partie abgebrochen', detail: 'Sie wird nicht gewertet.' }
  }
}
