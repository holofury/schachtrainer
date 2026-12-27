import type { Move } from 'chess.js'
import { useEffect, useRef } from 'react'
import { toGermanSan } from '../domain/notation'

/** Zugliste. Beginnt Schwarz (eigene Startstellung), bleibt das erste Feld leer. */
export function MoveList({ moves }: { moves: Move[] }) {
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const element = list.current
    if (element) element.scrollTop = element.scrollHeight
  }, [moves.length])

  const cells: (Move | null)[] = moves[0]?.color === 'b' ? [null, ...moves] : moves
  const rows: (Move | null | undefined)[][] = []
  for (let index = 0; index < cells.length; index += 2) rows.push(cells.slice(index, index + 2))

  if (rows.length === 0) return <p className="hint">Noch keine Züge.</p>
  return (
    <ol ref={list} className="moves" data-testid="moves" tabIndex={0} aria-label="Zugliste">
      {rows.map(([white, black], index) => (
        <li key={index}>
          <span>{index + 1}.</span>
          <span>{white ? toGermanSan(white.san) : '…'}</span>
          <span>{black ? toGermanSan(black.san) : ''}</span>
        </li>
      ))}
    </ol>
  )
}
