import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'

export type Strength = 'einsteiger' | 'leicht' | 'mittel' | 'stark'

export type EndReason =
  | 'matt'
  | 'patt'
  | 'material'
  | 'wiederholung'
  | 'fuenfzig'
  | 'aufgabe'
  | 'abgebrochen'

export interface GameEnd {
  /** null bei Remis und bei abgebrochenen Partien */
  winner: Color | null
  reason: EndReason
}

export interface GameRecord {
  id: string
  createdAt: number
  updatedAt: number
  playerColor: Color
  strength: Strength
  /** Fehlt bei Partien aus der Grundstellung. */
  startFen?: string
  /** Züge in UCI-Schreibweise, z. B. e2e4 oder e7e8q */
  moves: string[]
  end: GameEnd | null
}

export type Promotion = Extract<PieceSymbol, 'q' | 'r' | 'b' | 'n'>

export function newGame(playerColor: Color, strength: Strength, now = Date.now()): GameRecord {
  return {
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
    playerColor,
    strength,
    moves: [],
    end: null,
  }
}

function parseUci(uci: string) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.slice(4) || undefined }
}

/** Spielt alle Züge nach. Wirft einen Fehler, wenn ein Zug nicht legal ist. */
export function replay(game: Pick<GameRecord, 'startFen' | 'moves'>): Chess {
  const chess = game.startFen ? new Chess(game.startFen) : new Chess()
  for (const uci of game.moves) chess.move(parseUci(uci))
  return chess
}

/** Liefert die Partie mit dem zusätzlichen Zug oder null, wenn er nicht legal ist. */
export function playMove(game: GameRecord, uci: string, now = Date.now()): GameRecord | null {
  if (game.end) return null
  const chess = replay(game)
  let move: Move
  try {
    move = chess.move(parseUci(uci))
  } catch {
    return null
  }
  return { ...game, moves: [...game.moves, move.lan], updatedAt: now, end: detectEnd(chess) }
}

export function detectEnd(chess: Chess): GameEnd | null {
  if (chess.isCheckmate()) return { winner: chess.turn() === 'w' ? 'b' : 'w', reason: 'matt' }
  if (chess.isStalemate()) return { winner: null, reason: 'patt' }
  if (chess.isInsufficientMaterial()) return { winner: null, reason: 'material' }
  if (chess.isThreefoldRepetition()) return { winner: null, reason: 'wiederholung' }
  if (chess.isDrawByFiftyMoves()) return { winner: null, reason: 'fuenfzig' }
  return null
}

export function endGame(
  game: GameRecord,
  reason: 'aufgabe' | 'abgebrochen',
  now = Date.now(),
): GameRecord {
  if (game.end) return game
  const opponent: Color = game.playerColor === 'w' ? 'b' : 'w'
  return {
    ...game,
    updatedAt: now,
    end: { winner: reason === 'aufgabe' ? opponent : null, reason },
  }
}

/**
 * Nimmt den letzten eigenen Zug samt Antwort zurück, auch nach Matt oder Remis.
 * Liefert null, wenn es keinen eigenen Zug gibt oder die Partie aufgegeben wurde.
 */
export function takeBack(game: GameRecord, now = Date.now()): GameRecord | null {
  if (game.end?.reason === 'aufgabe' || game.end?.reason === 'abgebrochen') return null
  const history = replay(game).history({ verbose: true })
  const index = history.findLastIndex((move) => move.color === game.playerColor)
  if (index < 0) return null
  return { ...game, moves: game.moves.slice(0, index), end: null, updatedAt: now }
}

export function legalDestinations(chess: Chess): Map<Square, Square[]> {
  const dests = new Map<Square, Square[]>()
  for (const move of chess.moves({ verbose: true })) {
    const list = dests.get(move.from)
    if (!list) dests.set(move.from, [move.to])
    else if (!list.includes(move.to)) list.push(move.to)
  }
  return dests
}

export function needsPromotion(chess: Chess, from: string, to: string): boolean {
  return chess
    .moves({ verbose: true })
    .some((move) => move.from === from && move.to === to && move.promotion !== undefined)
}
