import { useCallback, useMemo, useState } from 'react'
import { legalDestinations, needsPromotion } from '../domain/game'
import { Board } from './Board'
import { MoveList } from './MoveList'
import { NewGameForm } from './NewGameForm'
import { PromotionDialog } from './PromotionDialog'
import { colorLabel, describeEnd } from './texts'
import { applyTheme, readTheme, type Theme } from './theme'
import { useGame } from './useGame'

const NO_MOVES = new Map<string, string[]>()
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export function App() {
  const {
    loading, game, chess, computerToMove, engineError, storageError,
    start, move, resign, retryEngine,
  } = useGame()
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [choosing, setChoosing] = useState(false)
  const [confirmResign, setConfirmResign] = useState(false)
  const [promotion, setPromotion] = useState<{ from: string; to: string } | null>(null)
  const [revision, setRevision] = useState(0)

  const history = useMemo(() => chess?.history({ verbose: true }) ?? [], [chess])
  const lastMove = useMemo<[string, string] | undefined>(() => {
    const last = history.at(-1)
    return last && [last.from, last.to]
  }, [history])
  const playerToMove = !!game && !!chess && !game.end && !computerToMove
  const dests = useMemo(
    () => (playerToMove && chess ? (legalDestinations(chess) as Map<string, string[]>) : NO_MOVES),
    [playerToMove, chess],
  )

  const onMove = useCallback(
    (from: string, to: string) => {
      if (chess && needsPromotion(chess, from, to)) setPromotion({ from, to })
      else if (!move(from + to)) setRevision((value) => value + 1)
    },
    [chess, move],
  )

  if (loading) return <p className="loading">Partie wird geladen …</p>

  const showForm = choosing || !game
  const end = game?.end ? describeEnd(game.end, game.playerColor) : null

  let status = ''
  if (game && chess && !end) {
    if (playerToMove) status = chess.isCheck() ? 'Schach! Dein König wird angegriffen.' : 'Du bist am Zug.'
    else if (!engineError) status = 'Der Computer überlegt …'
  }

  return (
    <div className="app">
      <header>
        <h1>Schachtrainer</h1>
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
      </header>

      <main>
        <section className="board-area" aria-label="Schachbrett">
          <Board
            fen={chess?.fen() ?? START_FEN}
            turn={chess?.turn() ?? 'w'}
            orientation={game?.playerColor ?? 'w'}
            inCheck={chess?.isCheck() ?? false}
            lastMove={lastMove}
            dests={dests}
            revision={revision}
            onMove={onMove}
          />
        </section>

        <aside>
          {storageError && (
            <p className="notice" role="alert">
              Die Partie konnte nicht gespeichert oder geladen werden. Du kannst weiterspielen,
              aber dein Stand geht beim Schließen möglicherweise verloren.
            </p>
          )}

          {showForm ? (
            <NewGameForm
              replacesGame={!!game && !game.end}
              onStart={(color, strength) => {
                setChoosing(false)
                setConfirmResign(false)
                start(color, strength)
              }}
              onCancel={game ? () => setChoosing(false) : undefined}
            />
          ) : (
            <div className="panel">
              <div className="status" role="status" data-testid="status">
                {end ? (
                  <>
                    <h2>{end.title}</h2>
                    <p>{end.detail}</p>
                  </>
                ) : (
                  <h2>{status}</h2>
                )}
              </div>
              {engineError && (
                <div className="notice" role="alert">
                  <p>Der Computer konnte keinen Zug berechnen.</p>
                  <button type="button" onClick={retryEngine}>Erneut versuchen</button>
                </div>
              )}
              <p className="hint">
                Du spielst {colorLabel(game.playerColor)}. Gegner: {game.strength}.
              </p>
              <MoveList moves={history} />
              <p className="hint">
                K = König, D = Dame, T = Turm, L = Läufer, S = Springer. Ohne Buchstabe zieht ein
                Bauer.
              </p>
              {confirmResign && !end ? (
                <div className="actions">
                  <p>Wirklich aufgeben?</p>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      setConfirmResign(false)
                      resign()
                    }}
                  >
                    Ja, aufgeben
                  </button>
                  <button type="button" onClick={() => setConfirmResign(false)}>Weiterspielen</button>
                </div>
              ) : (
                <div className="actions">
                  <button
                    type="button"
                    className={end ? 'primary' : undefined}
                    onClick={() => setChoosing(true)}
                  >
                    Neue Partie
                  </button>
                  {!end && (
                    <button type="button" onClick={() => setConfirmResign(true)}>Aufgeben</button>
                  )}
                </div>
              )}
            </div>
          )}
        </aside>
      </main>

      {promotion && game && (
        <PromotionDialog
          color={game.playerColor}
          onChoose={(piece) => {
            setPromotion(null)
            if (!move(promotion.from + promotion.to + piece)) setRevision((value) => value + 1)
          }}
          onCancel={() => {
            setPromotion(null)
            setRevision((value) => value + 1)
          }}
        />
      )}
    </div>
  )
}
