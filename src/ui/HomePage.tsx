import { LESSONS, UNITS, nextUnit, type UnitProgress } from '../domain/course'

export function HomePage({ progress }: { progress: Map<string, UnitProgress> }) {
  const next = nextUnit(progress)
  const done = UNITS.filter((unit) => progress.get(unit.id)?.completedAt).length
  const started = done > 0 || progress.size > 0

  return (
    <main className="home">
      <section className="panel">
        {next ? (
          <>
            <h2>{started ? 'Weiter geht es mit' : 'Willkommen! Du brauchst kein Vorwissen.'}</h2>
            <p>
              {started
                ? next.title
                : 'Du lernst zuerst das Brett und jede Figur kennen, direkt mit kleinen Übungen.'}
            </p>
            <a className="button primary" href={`#/kapitel/${next.id}`}>
              {started ? 'Weiterlernen' : 'Erstes Kapitel starten'}
            </a>
          </>
        ) : (
          <>
            <h2>Du hast alle Kapitel geschafft</h2>
            <p>Probiere das Gelernte in einer Partie aus. Kapitel kannst du jederzeit wiederholen.</p>
            <a className="button primary" href="#/spielen">Partie spielen</a>
          </>
        )}
        <div className="meter">
          <progress max={UNITS.length} value={done} aria-label="Abgeschlossene Kapitel" />
          <span className="hint">{done} von {UNITS.length} Kapiteln</span>
        </div>
      </section>

      {LESSONS.map((lesson, index) => (
        <section key={lesson.id} className="lesson">
          <h2>{index + 1}. {lesson.title}</h2>
          <ul>
            {lesson.units.map((unit) => {
              const entry = progress.get(unit.id)
              return (
                <li key={unit.id}>
                  <a href={`#/kapitel/${unit.id}`} className={unit === next ? 'next' : undefined}>
                    <span>{unit.title}</span>
                    <span className="hint">
                      {entry?.completedAt ? '✓ geschafft' : entry ? 'angefangen' : ''}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </main>
  )
}
