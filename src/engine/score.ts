import type { Color } from 'chess.js'

/** Bewertung, immer aus Sicht von Weiß. Positive Werte sind gut für Weiß. */
export type Score =
  | { kind: 'cp'; value: number }
  | { kind: 'mate'; winner: Color; moves: number }

/**
 * Einzige Stelle, an der Bewertungen umgerechnet werden: Stockfish bewertet
 * aus Sicht der Seite am Zug. "mate 0" heißt, dass die Seite am Zug matt ist.
 */
export function toWhiteScore(kind: 'cp' | 'mate', raw: number, sideToMove: Color): Score {
  if (kind === 'mate') {
    const other: Color = sideToMove === 'w' ? 'b' : 'w'
    return { kind: 'mate', winner: raw > 0 ? sideToMove : other, moves: Math.abs(raw) }
  }
  return { kind: 'cp', value: sideToMove === 'w' || raw === 0 ? raw : -raw }
}

const MATE_VALUE = 100_000

/** Vergleichbare Zahl aus Sicht der angegebenen Farbe. Ein schnelleres Matt zählt mehr. */
export function valueFor(score: Score, color: Color): number {
  if (score.kind === 'mate') {
    const value = MATE_VALUE - score.moves
    return score.winner === color ? value : -value
  }
  return color === 'w' ? score.value : 0 - score.value
}
