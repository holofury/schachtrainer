import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import type { Key, SquareClasses } from '@lichess-org/chessground/types'
import type { Color } from 'chess.js'
import { useEffect, useRef } from 'react'

const colorName = (color: Color) => (color === 'w' ? 'white' : 'black')

export type Mark = 'marked' | 'right' | 'wrong' | 'star' | 'danger' | 'target'

const NO_MOVES = new Map<string, string[]>()
const NO_MARKS = new Map<string, Mark>()
const NO_ARROWS: string[] = []

interface BoardProps {
  fen: string
  turn: Color
  orientation?: Color
  inCheck?: boolean
  lastMove?: [string, string]
  /** Erlaubte Züge der Person. Leer, wenn sie nicht ziehen soll. */
  dests?: Map<string, string[]>
  marks?: Map<string, Mark>
  /** Pfeile als Feldpaare, z. B. e2e4 */
  arrows?: string[]
  /** Ändert sich der Wert, wird die Stellung neu aufgebaut, z. B. nach einem Abbruch. */
  revision?: number
  onMove?(from: string, to: string): void
  onSelect?(square: string): void
}

export function Board({
  fen, turn, orientation = 'w', inCheck = false, lastMove, dests = NO_MOVES, marks = NO_MARKS,
  arrows = NO_ARROWS, revision = 0, onMove, onSelect,
}: BoardProps) {
  const host = useRef<HTMLDivElement>(null)
  const api = useRef<Api | null>(null)

  useEffect(() => {
    const board = Chessground(host.current!, {
      animation: { duration: 180 },
      premovable: { enabled: false },
      drawable: { enabled: false, visible: true },
      movable: { free: false },
    })
    api.current = board
    return () => {
      board.destroy()
      api.current = null
    }
  }, [])

  useEffect(() => {
    api.current?.set({
      fen,
      orientation: colorName(orientation),
      turnColor: colorName(turn),
      check: inCheck,
      lastMove: lastMove as Key[] | undefined,
      movable: {
        color: dests.size > 0 ? colorName(turn) : undefined,
        dests: dests as Map<Key, Key[]>,
        events: { after: (from, to) => onMove?.(from, to) },
      },
    })
  }, [fen, turn, orientation, inCheck, lastMove, dests, revision, onMove])

  useEffect(() => {
    api.current?.set({
      highlight: { custom: marks as unknown as SquareClasses },
      events: { select: (square) => onSelect?.(square) },
    })
  }, [marks, onSelect])

  useEffect(() => {
    api.current?.setAutoShapes(
      arrows.map((arrow) => ({
        orig: arrow.slice(0, 2) as Key,
        dest: arrow.slice(2, 4) as Key,
        brush: 'green',
      })),
    )
  }, [arrows])

  return <div ref={host} className="board" data-testid="board" data-orientation={orientation} />
}
