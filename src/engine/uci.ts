import type { Color } from 'chess.js'
import { toWhiteScore, type Score } from './score'

export interface EngineLine {
  /** Rang bei mehreren Kandidatenzügen, beginnend bei 1 */
  rank: number
  depth: number
  score: Score
  /** Zugfolge in UCI-Schreibweise */
  moves: string[]
}

export function parseInfo(text: string, sideToMove: Color): EngineLine | null {
  if (!text.startsWith('info ')) return null
  // Vorläufige Schranken sind keine verlässlichen Bewertungen.
  if (/ (lowerbound|upperbound)\b/.test(text)) return null
  const depth = / depth (\d+)/.exec(text)
  const score = / score (cp|mate) (-?\d+)/.exec(text)
  const pv = / pv (.+)$/.exec(text)
  if (!depth || !score || !pv) return null
  const rank = / multipv (\d+)/.exec(text)
  return {
    rank: rank ? Number(rank[1]) : 1,
    depth: Number(depth[1]),
    score: toWhiteScore(score[1] as 'cp' | 'mate', Number(score[2]), sideToMove),
    moves: pv[1]!.trim().split(/\s+/),
  }
}

/** undefined: keine bestmove-Zeile. null: Es gibt keinen legalen Zug. */
export function parseBestMove(text: string): string | null | undefined {
  const match = /^bestmove (\S+)/.exec(text)
  if (!match) return undefined
  return match[1] === '(none)' ? null : match[1]!
}
