import { Chess, type Square } from 'chess.js'

interface Position {
  /** Figurenstellung und Seite am Zug. Fehlende FEN-Felder ergänzt normalizeFen. */
  fen: string
}

export interface InfoStep extends Position {
  type: 'info'
  text: string
  /** Zeigt alle Zielfelder der Figur auf diesem Feld. */
  showMoves?: string
  squares?: string[]
  arrows?: string[]
}

interface Exercise extends Position {
  prompt: string
  success: string
  hint?: string
}

export interface SquareStep extends Exercise {
  type: 'square'
  answer: string
}

export interface TargetsStep extends Exercise {
  type: 'targets'
  piece: string
}

export interface CollectStep extends Exercise {
  type: 'collect'
  piece: string
  stars: string[]
  moves: number
}

export interface MoveStep extends Exercise {
  type: 'move'
  /** Richtige Züge in UCI-Schreibweise. Alternativ gilt bei goal "matt" jeder Mattzug. */
  accept?: string[]
  goal?: 'matt'
  /** Eigene Rückmeldung zu typischen falschen Zügen */
  wrong?: Record<string, string>
}

export type PositionFact =
  | 'matt'
  | 'patt'
  | 'schach'
  | 'rochade'
  | 'keine-rochade'
  | 'kein-en-passant'

export interface ChoiceStep extends Exercise {
  type: 'choice'
  options: string[]
  correct: number
  /** Aussage über die Stellung, die der Inhaltstest nachprüft */
  fact?: PositionFact
}

export type Step = InfoStep | SquareStep | TargetsStep | CollectStep | MoveStep | ChoiceStep

export interface Unit {
  id: string
  title: string
  steps: Step[]
}

export interface Lesson {
  id: string
  title: string
  units: Unit[]
}

export function normalizeFen(short: string): string {
  const defaults = ['', 'w', '-', '-', '0', '1']
  const parts = short.split(' ')
  return defaults.map((value, index) => parts[index] ?? value).join(' ')
}

/** Lektionen zeigen auch Stellungen ohne Könige, deshalb ohne FEN-Prüfung. */
export function lessonChess(fen: string): Chess {
  return new Chess(normalizeFen(fen), { skipValidation: true })
}

export function targetSquares(fen: string, from: string): string[] {
  const moves = lessonChess(fen).moves({ square: from as Square, verbose: true })
  return [...new Set(moves.map((move) => move.to))].sort()
}

/** Zug ohne Gegenzug: Danach ist wieder dieselbe Seite dran. */
export function moveWithoutReply(fen: string, from: string, to: string): string {
  const chess = lessonChess(fen)
  const side = chess.turn()
  chess.move({ from, to, promotion: 'q' })
  const parts = chess.fen().split(' ')
  parts[1] = side
  parts[3] = '-'
  return parts.join(' ')
}

/** Kürzester Weg, der alle Sterne einsammelt, oder null, wenn er länger als limit ist. */
export function solveCollect(step: CollectStep, limit = step.moves): string[] | null {
  type Node = { fen: string; at: string; left: string[]; path: string[] }
  let level: Node[] = [
    { fen: normalizeFen(step.fen), at: step.piece, left: step.stars, path: [] },
  ]
  const seen = new Set<string>()
  for (let depth = 0; depth < limit; depth++) {
    const next: Node[] = []
    for (const node of level) {
      for (const to of targetSquares(node.fen, node.at)) {
        const left = node.left.filter((star) => star !== to)
        const path = [...node.path, node.at + to]
        if (left.length === 0) return path
        const fen = moveWithoutReply(node.fen, node.at, to)
        const key = `${fen} ${left.join()}`
        if (seen.has(key)) continue
        seen.add(key)
        next.push({ fen, at: to, left, path })
      }
    }
    level = next
  }
  return null
}

export function solutionMoves(step: MoveStep): string[] {
  if (step.goal !== 'matt') return step.accept ?? []
  const chess = lessonChess(step.fen)
  return chess
    .moves({ verbose: true })
    .filter((move) => move.san.endsWith('#'))
    .map((move) => move.lan)
}
