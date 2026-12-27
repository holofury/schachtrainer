import type { Color } from 'chess.js'
import { useState } from 'react'
import type { Strength } from '../domain/game'

const STRENGTHS: { value: Strength; label: string; hint: string }[] = [
  { value: 'leicht', label: 'Leicht', hint: 'Der Computer macht oft Fehler.' },
  { value: 'mittel', label: 'Mittel', hint: 'Der Computer macht eher kleine Fehler.' },
  { value: 'stark', label: 'Stark', hint: 'Für Anfänger kaum zu schlagen.' },
]

type ColorChoice = Color | 'zufall'

const COLORS: { value: ColorChoice; label: string }[] = [
  { value: 'w', label: 'Weiß' },
  { value: 'b', label: 'Schwarz' },
  { value: 'zufall', label: 'Zufall' },
]

interface Props {
  /** Läuft noch eine Partie, wird sie beim Start abgebrochen. */
  replacesGame: boolean
  onStart(color: Color, strength: Strength): void
  onCancel?(): void
}

export function NewGameForm({ replacesGame, onStart, onCancel }: Props) {
  const [color, setColor] = useState<ColorChoice>('w')
  const [strength, setStrength] = useState<Strength>('leicht')

  return (
    <form
      className="panel"
      onSubmit={(event) => {
        event.preventDefault()
        onStart(color === 'zufall' ? (Math.random() < 0.5 ? 'w' : 'b') : color, strength)
      }}
    >
      <h2>Neue Partie</h2>
      <fieldset>
        <legend>Deine Farbe</legend>
        <div className="choices">
          {COLORS.map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio" name="color" checked={color === value}
                onChange={() => setColor(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <p className="hint">Weiß macht den ersten Zug.</p>
      </fieldset>
      <fieldset>
        <legend>Gegner</legend>
        <div className="choices">
          {STRENGTHS.map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio" name="strength" checked={strength === value}
                onChange={() => setStrength(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <p className="hint">
          {STRENGTHS.find((item) => item.value === strength)!.hint}
        </p>
      </fieldset>
      {replacesGame && <p className="hint">Deine laufende Partie wird dabei abgebrochen.</p>}
      <div className="actions">
        <button type="submit" className="primary">Partie starten</button>
        {onCancel && <button type="button" onClick={onCancel}>Zurück</button>}
      </div>
    </form>
  )
}
