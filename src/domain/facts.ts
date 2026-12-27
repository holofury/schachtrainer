import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'

/** Faustwerte. Der König zählt nicht, weil er nie geschlagen wird. */
export const PIECE_VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

export interface Threat {
  piece: PieceSymbol
  square: Square
  attacker: PieceSymbol
  from: Square
  /** Materialgewinn der schlagenden Seite nach allen lohnenden Rückschlägen auf dem Feld */
  gain: number
}

/** Überprüfbare Aussagen über einen Zug oder eine Stellung. Texte entstehen in src/explain. */
export type Fact =
  | { kind: 'matt-moeglich'; from: Square }
  | { kind: 'matt-droht'; from: Square; to: Square }
  | { kind: 'matt-verpasst'; san: string }
  | { kind: 'in-gefahr'; threat: Threat }
  | { kind: 'kann-gewinnen'; threat: Threat }
  | { kind: 'gewinn-verpasst'; threat: Threat }
  | { kind: 'material-gewonnen'; piece: PieceSymbol }
  | { kind: 'guter-tausch'; got: PieceSymbol; loss: number }
  | { kind: 'gleicher-tausch' }
  | { kind: 'gerettet'; piece: PieceSymbol }
  | { kind: 'schach' }
  | { kind: 'rochade' }
  | { kind: 'entwickelt'; piece: PieceSymbol }
  | { kind: 'zentrum' }
  | { kind: 'dame-frueh' }
  | { kind: 'entwickeln' }
  | { kind: 'rochieren' }
  | { kind: 'nichts-erkannt' }

function withTurn(chess: Chess, turn: Color): Chess {
  if (chess.turn() === turn) return new Chess(chess.fen(), { skipValidation: true })
  const parts = chess.fen().split(' ')
  parts[1] = turn
  parts[3] = '-'
  return new Chess(parts.join(' '), { skipValidation: true })
}

function captureOn(chess: Chess, square: Square): Move | null {
  const captures = chess
    .moves({ verbose: true })
    .filter((move) => move.to === square && move.captured && move.captured !== 'k')
    .sort((a, b) => PIECE_VALUE[a.piece] - PIECE_VALUE[b.piece])
  // Der König schlägt zuletzt. chess.js erlaubt das nur, wenn das Feld ungedeckt ist.
  return captures.find((move) => move.piece !== 'k') ?? captures[0] ?? null
}

/** Gewinn der Seite am Zug, wenn sie auf dem Feld zu schlagen beginnt. Nur legale Züge zählen. */
function exchangeGain(chess: Chess, square: Square): { gain: number; move: Move } | null {
  const move = captureOn(chess, square)
  if (!move) return null
  const captured = PIECE_VALUE[move.captured!]
  chess.move(move)
  const reply = exchangeGain(chess, square)
  chess.undo()
  return { gain: captured - Math.max(0, reply?.gain ?? 0), move }
}

/** Figuren, die die angegebene Seite mit Gewinn schlagen kann, die lohnendste zuerst. */
export function threatsBy(chess: Chess, attacker: Color): Threat[] {
  const position = withTurn(chess, attacker)
  const threats: Threat[] = []
  for (const row of position.board()) {
    for (const cell of row) {
      if (!cell || cell.color === attacker || cell.type === 'k') continue
      const result = exchangeGain(position, cell.square)
      if (!result || result.gain <= 0) continue
      threats.push({
        piece: cell.type,
        square: cell.square,
        attacker: result.move.piece,
        from: result.move.from,
        gain: result.gain,
      })
    }
  }
  return threats.sort((a, b) => b.gain - a.gain)
}

export function mateInOne(chess: Chess, side: Color): Move | null {
  // Steht die andere Seite im Schach, wäre die umgedrehte Stellung unmöglich.
  if (chess.turn() !== side && chess.isCheck()) return null
  return (
    withTurn(chess, side)
      .moves({ verbose: true })
      .find((move) => move.san.endsWith('#')) ?? null
  )
}

const other = (color: Color): Color => (color === 'w' ? 'b' : 'w')
const homeRank = (color: Color) => (color === 'w' ? '1' : '8')

/** Kommentar zum gerade gespielten Zug, das Wichtigste zuerst. Höchstens zwei Aussagen. */
export function describeMove(before: Chess, move: Move, moveNumber: number): Fact[] {
  const after = new Chess(move.after, { skipValidation: true })
  const me = move.color
  if (after.isGameOver()) return []

  const facts: Fact[] = []
  const missedMate = mateInOne(before, me)
  if (missedMate) facts.push({ kind: 'matt-verpasst', san: missedMate.san })

  const danger = mateInOne(after, other(me))
  if (danger) facts.push({ kind: 'matt-droht', from: danger.from, to: danger.to })
  if (facts.length > 0) return facts

  const got = move.captured ? PIECE_VALUE[move.captured] : 0
  const worst = threatsBy(after, other(me))[0]
  const loss = worst?.gain ?? 0

  if (worst && loss > got) return [{ kind: 'in-gefahr', threat: worst }]

  const chance = threatsBy(before, me)[0]
  if (chance && chance.gain >= 3 && chance.gain > got - loss) {
    return [{ kind: 'gewinn-verpasst', threat: chance }]
  }

  if (move.captured) {
    if (loss === 0) return [{ kind: 'material-gewonnen', piece: move.captured }]
    if (got > loss) return [{ kind: 'guter-tausch', got: move.captured, loss }]
    return [{ kind: 'gleicher-tausch' }]
  }

  const wasInDanger = threatsBy(before, other(me)).some((threat) => threat.square === move.from)
  if (wasInDanger) return [{ kind: 'gerettet', piece: move.piece }]
  if (move.isKingsideCastle() || move.isQueensideCastle()) return [{ kind: 'rochade' }]
  if (after.isCheck()) return [{ kind: 'schach' }]
  if (moveNumber <= 12) {
    const fromHome = move.from[1] === homeRank(me)
    if ((move.piece === 'n' || move.piece === 'b') && fromHome) {
      return [{ kind: 'entwickelt', piece: move.piece }]
    }
    if (move.piece === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(move.to)) {
      return [{ kind: 'zentrum' }]
    }
    if (move.piece === 'q' && fromHome && moveNumber <= 5) return [{ kind: 'dame-frueh' }]
  }
  return [{ kind: 'nichts-erkannt' }]
}

/** Worauf die Seite am Zug achten sollte, das Wichtigste zuerst. */
export function advise(chess: Chess, moveNumber: number): Fact {
  const me = chess.turn()
  const mate = mateInOne(chess, me)
  if (mate) return { kind: 'matt-moeglich', from: mate.from }
  if (chess.isCheck()) return { kind: 'schach' }
  const danger = mateInOne(chess, other(me))
  if (danger) return { kind: 'matt-droht', from: danger.from, to: danger.to }

  const threat = threatsBy(chess, other(me))[0]
  const chance = threatsBy(chess, me)[0]
  if (chance && chance.gain >= (threat?.gain ?? 0)) return { kind: 'kann-gewinnen', threat: chance }
  if (threat) return { kind: 'in-gefahr', threat }

  if (moveNumber <= 12) {
    const moves = chess.moves({ verbose: true })
    if (moves.some((move) => move.isKingsideCastle() || move.isQueensideCastle())) {
      return { kind: 'rochieren' }
    }
    const waiting = moves.some(
      (move) => (move.piece === 'n' || move.piece === 'b') && move.from[1] === homeRank(me),
    )
    if (waiting) return { kind: 'entwickeln' }
  }
  return { kind: 'nichts-erkannt' }
}
