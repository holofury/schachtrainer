import type { Color } from 'chess.js'
import { useEffect, useRef } from 'react'
import type { Promotion } from '../domain/game'

const PIECES: { value: Promotion; label: string; role: string }[] = [
  { value: 'q', label: 'Dame', role: 'queen' },
  { value: 'r', label: 'Turm', role: 'rook' },
  { value: 'b', label: 'Läufer', role: 'bishop' },
  { value: 'n', label: 'Springer', role: 'knight' },
]

interface Props {
  color: Color
  onChoose(piece: Promotion): void
  onCancel(): void
}

export function PromotionDialog({ color, onChoose, onCancel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="promotion"
      aria-labelledby="promotion-title"
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      <h2 id="promotion-title">Bauer umwandeln</h2>
      <p>Dein Bauer hat die letzte Reihe erreicht. Wähle die neue Figur, meist ist es die Dame.</p>
      <div className="promotion-pieces cg-wrap">
        {PIECES.map(({ value, label, role }) => (
          <button key={value} type="button" onClick={() => onChoose(value)}>
            <span
              aria-hidden
              ref={(node) => {
                // chessground gestaltet Figuren über das eigene Element <piece>.
                if (!node || node.firstChild) return
                const piece = document.createElement('piece')
                piece.className = `${role} ${color === 'w' ? 'white' : 'black'}`
                node.append(piece)
              }}
            />
            {label}
          </button>
        ))}
      </div>
      <button type="button" onClick={onCancel}>Zug zurücknehmen</button>
    </dialog>
  )
}
