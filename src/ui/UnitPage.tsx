import { useCallback, useRef, useState } from 'react'
import { UNITS, type UnitProgress } from '../domain/course'
import type { Unit } from '../domain/lesson'
import { ExerciseView } from './ExerciseView'

interface Props {
  unit: Unit
  saved: UnitProgress | undefined
  onSave(progress: UnitProgress): Promise<void>
}

/** Ein Kapitel. Beim Wechsel des Kapitels per key neu einhängen. */
export function UnitPage({ unit, saved, onSave }: Props) {
  const [index, setIndex] = useState(() =>
    saved && !saved.completedAt && saved.step < unit.steps.length ? saved.step : 0,
  )
  const [mistakes, setMistakes] = useState(() => (saved?.completedAt ? 0 : (saved?.mistakes ?? 0)))
  const [finished, setFinished] = useState(false)
  const saving = useRef(false)

  const onMistake = useCallback(() => setMistakes((value) => value + 1), [])

  const following = UNITS[UNITS.indexOf(unit) + 1]

  if (finished) {
    return (
      <main className="home">
        <section className="panel" data-testid="finished">
          <h2>Kapitel geschafft: {unit.title}</h2>
          <p>
            {mistakes === 0
              ? 'Du hast alles auf Anhieb gelöst.'
              : `Du hattest ${mistakes === 1 ? 'einen Fehlversuch' : `${mistakes} Fehlversuche`}. Das gehört dazu. Wenn sich etwas noch unsicher anfühlt, wiederhole das Kapitel.`}
          </p>
          <div className="actions">
            {following ? (
              <a className="button primary" href={`#/kapitel/${following.id}`}>
                Weiter: {following.title}
              </a>
            ) : (
              <a className="button primary" href="#/spielen">Partie spielen</a>
            )}
            <button
              type="button"
              onClick={() => {
                setIndex(0)
                setMistakes(0)
                setFinished(false)
              }}
            >
              Wiederholen
            </button>
            <a className="button" href="#/">Übersicht</a>
          </div>
        </section>
      </main>
    )
  }

  // Erst speichern, dann weiter: Was man sieht, übersteht auch sofortiges Schließen.
  const next = async () => {
    if (saving.current) return
    saving.current = true
    const step = index + 1
    const done = step >= unit.steps.length
    await onSave({
      unitId: unit.id,
      step: done ? 0 : step,
      mistakes,
      // Ein einmal geschafftes Kapitel bleibt beim Wiederholen geschafft.
      completedAt: done ? Date.now() : (saved?.completedAt ?? null),
    })
    saving.current = false
    if (done) setFinished(true)
    else setIndex(step)
  }

  return (
    <>
      <div className="unit-head">
        <h2>{unit.title}</h2>
        <span className="hint">Schritt {index + 1} von {unit.steps.length}</span>
      </div>
      <main className="with-board">
        <ExerciseView
          key={index}
          step={unit.steps[index]!}
          isLast={index === unit.steps.length - 1}
          onMistake={onMistake}
          onNext={() => void next()}
        />
      </main>
    </>
  )
}
