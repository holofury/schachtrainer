import type { Color } from 'chess.js'
import type { Strength } from '../domain/game'
import { valueFor } from './score'
import type { Engine } from './engine'
import type { EngineLine } from './uci'

/**
 * Vorläufige Spielstärke für Etappe 1. Etappe 2 ersetzt sie durch acht Stufen
 * mit menschlicheren Fehlern.
 *
 * spread: Verlust in Hundertstelbauern, bei dem ein Zug noch etwa 37 % des
 * Gewichts des besten Zuges hat. 0 heißt: immer der beste Zug.
 */
const SETTINGS: Record<Strength, { depth: number; candidates: number; spread: number }> = {
  leicht: { depth: 6, candidates: 12, spread: 180 },
  mittel: { depth: 8, candidates: 6, spread: 60 },
  stark: { depth: 12, candidates: 1, spread: 0 },
}

export function pickMove(
  lines: EngineLine[],
  color: Color,
  spread: number,
  random: () => number,
): string | null {
  const options = lines
    .filter((line) => line.moves.length > 0)
    .map((line) => ({ move: line.moves[0]!, value: valueFor(line.score, color) }))
  if (options.length === 0) return null
  const best = Math.max(...options.map((option) => option.value))
  if (spread <= 0) return options.find((option) => option.value === best)!.move
  const weights = options.map((option) => Math.exp((option.value - best) / spread))
  let target = random() * weights.reduce((sum, weight) => sum + weight, 0)
  for (const [index, weight] of weights.entries()) {
    target -= weight
    if (target < 0) return options[index]!.move
  }
  return options.find((option) => option.value === best)!.move
}

export async function chooseMove(
  engine: Engine,
  position: { startFen?: string; moves: string[] },
  color: Color,
  strength: Strength,
  signal?: AbortSignal,
  random: () => number = Math.random,
): Promise<string | null> {
  const { depth, candidates, spread } = SETTINGS[strength]
  const result = await engine.search({ ...position, depth, candidates, signal })
  return pickMove(result.lines, color, spread, random) ?? result.bestMove
}
