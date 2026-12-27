import { useState } from 'react'
import { UNITS } from '../domain/course'
import { HomePage } from './HomePage'
import { PlayPage } from './PlayPage'
import { UnitPage } from './UnitPage'
import { applyTheme, readTheme, type Theme } from './theme'
import { useProgress } from './useProgress'
import { useRoute } from './useRoute'

export function App() {
  const route = useRoute()
  const { progress, failed, save } = useProgress()
  const [theme, setTheme] = useState<Theme>(readTheme)

  const unit = route.page === 'kapitel' ? UNITS.find((item) => item.id === route.unitId) : undefined

  return (
    <div className="app">
      <header>
        <h1>Schachtrainer</h1>
        <nav aria-label="Hauptmenü">
          <a href="#/" aria-current={route.page !== 'spielen' ? 'page' : undefined}>Lernen</a>
          <a href="#/spielen" aria-current={route.page === 'spielen' ? 'page' : undefined}>Spielen</a>
        </nav>
      </header>

      {failed && (
        <p className="notice" role="alert">
          Dein Lernstand konnte nicht gespeichert oder geladen werden. Du kannst weiterlernen, aber
          der Fortschritt geht beim Schließen möglicherweise verloren.
        </p>
      )}

      {route.page === 'spielen' ? (
        <PlayPage />
      ) : !progress ? (
        <p className="loading">Lernstand wird geladen …</p>
      ) : unit ? (
        <UnitPage key={unit.id} unit={unit} saved={progress.get(unit.id)} onSave={save} />
      ) : (
        <HomePage progress={progress} />
      )}

      <footer>
        <label className="theme">
          <span>Farben</span>
          <select
            value={theme}
            onChange={(event) => {
              const next = event.target.value as Theme
              setTheme(next)
              applyTheme(next)
            }}
          >
            <option value="system">Wie Gerät</option>
            <option value="hell">Hell</option>
            <option value="dunkel">Dunkel</option>
          </select>
        </label>
      </footer>
    </div>
  )
}
