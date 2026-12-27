import { Chessground } from '@lichess-org/chessground'
import type { Api } from '@lichess-org/chessground/api'
import type { Key } from '@lichess-org/chessground/types'
import type { Color } from 'chess.js'
import { useEffect, useRef } from 'react'

const colorName = (color: Color) => (color === 'w' ? 'white' : 'black')

interface BoardProps {
  fen: string
  turn: Color
  orientation: Color
  inCheck: boolean
  lastMove?: [string, string]
  /** Legale Züge der Person. Leer, wenn sie nicht am Zug ist. */
  dests: Map<string, string[]>
  /** Ändert sich der Wert, wird die Stellung neu aufgebaut, z. B. nach einem Abbruch. */
  revision: number
  onMove(from: string, to: string): void
}

export function Board(props: BoardProps) {
  const { fen, turn, orientation, inCheck, lastMove, dests, revision, onMove } = props
  const host = useRef<HTMLDivElement>(null)
  const api = useRef<Api | null>(null)

  useEffect(() => {
    const board = Chessground(host.current!, {
      animation: { duration: 180 },
      premovable: { enabled: false },
      drawable: { enabled: false },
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
        events: { after: onMove },
      },
    })
  }, [fen, turn, orientation, inCheck, lastMove, dests, revision, onMove])

  return <div ref={host} className="board" data-testid="board" data-orientation={orientation} />
}
