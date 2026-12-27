import { createRequire } from 'node:module'
import { Chess } from 'chess.js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Engine } from '../engine/engine'
import { valueFor } from '../engine/score'
import { LESSONS, UNITS } from './course'
import {
  lessonChess, normalizeFen, solutionMoves, solveCollect, targetSquares,
  type ChoiceStep, type MoveStep, type Step,
} from './lesson'

const steps = UNITS.flatMap((unit) =>
  unit.steps.map((step, index) => ({ name: `${unit.id} ${index + 1}`, step })),
)
const ofType = <T extends Step['type']>(type: T) =>
  steps.filter((item): item is { name: string; step: Extract<Step, { type: T }> } => item.step.type === type)

const isRealPosition = (fen: string) => {
  try {
    new Chess(normalizeFen(fen))
    return true
  } catch {
    return false
  }
}
const legal = (fen: string) => lessonChess(fen).moves({ verbose: true }).map((move) => move.lan)

const factHolds = (step: ChoiceStep) => {
  const chess = new Chess(normalizeFen(step.fen))
  const moves = chess.moves({ verbose: true })
  const castles = moves.some((move) => move.isKingsideCastle() || move.isQueensideCastle())
  switch (step.fact) {
    case 'matt': return chess.isCheckmate()
    case 'patt': return chess.isStalemate()
    case 'schach': return chess.isCheck() && !chess.isCheckmate()
    case 'rochade': return castles
    case 'keine-rochade': return !castles && chess.getCastlingRights('w').k
    case 'kein-en-passant': return !moves.some((move) => move.isEnPassant())
    default: return true
  }
}

describe('Lektionsinhalte', () => {
  it('hat eindeutige Kennungen und mindestens fünf Übungen je Lektion', () => {
    expect(new Set(UNITS.map((unit) => unit.id)).size).toBe(UNITS.length)
    for (const lesson of LESSONS) {
      const exercises = lesson.units.flatMap((unit) => unit.steps).filter((step) => step.type !== 'info')
      expect(exercises.length, lesson.id).toBeGreaterThanOrEqual(5)
    }
  })

  it.each(steps)('$name hat lesbare Felder', ({ step }) => {
    expect(() => lessonChess(step.fen)).not.toThrow()
    const names = step.type === 'info' ? [...(step.squares ?? []), ...(step.arrows ?? []).flatMap((a) => [a.slice(0, 2), a.slice(2)])] : []
    for (const name of names) expect(name).toMatch(/^[a-h][1-8]$/)
    if (step.type === 'info' && step.showMoves) expect(targetSquares(step.fen, step.showMoves).length).toBeGreaterThan(0)
  })

  it.each(ofType('targets'))('$name hat Zielfelder', ({ step }) => {
    expect(targetSquares(step.fen, step.piece).length).toBeGreaterThan(0)
  })

  it.each(ofType('collect'))('$name braucht genau die angegebene Zugzahl', ({ step }) => {
    expect(solveCollect(step)).toHaveLength(step.moves)
  })

  it.each(ofType('move'))('$name hat legale Lösungen und legale Fehlzüge', ({ step }) => {
    const solutions = solutionMoves(step)
    expect(solutions.length).toBeGreaterThan(0)
    expect(legal(step.fen)).toEqual(expect.arrayContaining(solutions))
    for (const uci of Object.keys(step.wrong ?? {})) {
      expect(legal(step.fen)).toContain(uci)
      expect(solutions).not.toContain(uci)
    }
  })

  it.each(ofType('choice'))('$name stimmt mit der Stellung überein', ({ step }) => {
    expect(step.options[step.correct]).toBeDefined()
    if (step.fact) expect(factHolds(step)).toBe(true)
  })
})

describe('Gegenprüfung mit Stockfish', () => {
  let engine: Engine
  beforeAll(() => {
    let line: (text: string) => void = () => undefined
    const native = createRequire(import.meta.url)('stockfish')('lite-single', (text: string) => line(text))
    engine = new Engine({
      send: (command) => native.processCommand(command),
      onLine: (listener) => (line = listener),
      onError: () => undefined,
      close: () => native.terminate(),
    })
  })
  afterAll(() => engine.dispose())

  const evaluate = async (fen: string, moves: string[]) => {
    const { lines } = await engine.search({ startFen: fen, moves, depth: 12 })
    return lines[0] ? valueFor(lines[0].score, 'w') : null
  }

  const checked = ofType('move').filter(({ step }) => isRealPosition(step.fen))

  it.each(checked)('$name: jede Lösung ist wirklich gut', async ({ step }: { step: MoveStep }) => {
    const fen = normalizeFen(step.fen)
    const best = (await evaluate(fen, []))!
    for (const uci of solutionMoves(step)) {
      const chess = new Chess(fen)
      chess.move(uci)
      if (chess.isCheckmate()) continue
      expect(chess.isGameOver(), uci).toBe(false)
      const value = (await evaluate(fen, [uci]))!
      // Klar gewonnene Stellungen gelten als gleich gut.
      expect(Math.min(best, 500) - Math.min(value, 500), uci).toBeLessThanOrEqual(120)
    }
  })
})
