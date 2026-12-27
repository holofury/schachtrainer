import type { PieceSymbol, Square } from 'chess.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { advise, describeMove, threatsBy } from '../domain/facts'
import { legalDestinations, needsPromotion } from '../domain/game'
import type { Explanation } from '../explain/explainer'
import { PIECES } from '../explain/pieces'
import { ruleExplainer } from '../explain/rules'
import { Board, type Mark } from './Board'
import { lessonChess } from '../domain/lesson'
import { MoveList } from './MoveList'
import { NewGameForm } from './NewGameForm'
import { PromotionDialog } from './PromotionDialog'
import { STRENGTH_LABEL, colorLabel, describeEnd } from './texts'
import { useGame } from './useGame'

const NO_MOVES = new Map<string, string[]>()
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

export function PlayPage() {
  const {
    loading, game, chess, computerToMove, engineError, storageError,
    start, move, undo, resign, retryEngine,
  } = useGame()
  const [choosing, setChoosing] = useState(false)
  const [confirmResign, setConfirmResign] = useState(false)
  const [promotion, setPromotion] = useState<{ from: string; to: string } | null>(null)
  const [revision, setRevision] = useState(0)
  const [showDanger, setShowDanger] = useState(true)
  const [piece, setPiece] = useState<PieceSymbol | null>(null)
  const [comment, setComment] = useState<{ key: string; items: Explanation[] } | null>(null)
  const [tip, setTip] = useState<{ key: string; item: Explanation } | null>(null)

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

  const position = game ? `${game.id} ${game.moves.length}` : ''
  const ownMoves = game ? history.filter((item) => item.color === game.playerColor) : []
  const lastOwn = ownMoves.at(-1)
  const commentKey = game && lastOwn ? `${game.id} ${ownMoves.length} ${lastOwn.lan}` : ''

  // Kommentar zum letzten eigenen Zug. Er bleibt stehen, während der Computer antwortet.
  useEffect(() => {
    if (!lastOwn) return
    let active = true
    const facts = describeMove(lessonChess(lastOwn.before), lastOwn, ownMoves.length)
    ruleExplainer.move(facts).then((items) => active && setComment({ key: commentKey, items }))
    return () => {
      active = false
    }
    // Der Schlüssel beschreibt Partie, Zugnummer und Zug vollständig.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commentKey])

  const showTip = () => {
    if (!chess) return
    const fact = advise(chess, ownMoves.length + 1)
    void ruleExplainer.advice(fact).then((item) => setTip({ key: position, item }))
  }

  const activeTip = tip?.key === position ? tip.item : null
  const comments = comment?.key === commentKey ? comment.items : []

  const marks = useMemo(() => {
    const entries: [string, Mark][] = []
    if (chess && playerToMove && showDanger) {
      const opponent = chess.turn() === 'w' ? 'b' : 'w'
      for (const threat of threatsBy(chess, opponent)) entries.push([threat.square, 'danger'])
    }
    for (const square of activeTip?.squares ?? []) entries.push([square, 'marked'])
    return new Map(entries)
  }, [chess, playerToMove, showDanger, activeTip])

  const onSelect = useCallback(
    (square: string) => {
      // Beim Tippen auf ein leeres Zielfeld bleibt die Erklärung stehen.
      const found = chess?.get(square as Square)
      if (found) setPiece(found.type)
    },
    [chess],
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

  const canUndo = ownMoves.length > 0 && game?.end?.reason !== 'aufgabe' && game?.end?.reason !== 'abgebrochen'

  let status = ''
  if (game && chess && !end) {
    if (playerToMove) status = chess.isCheck() ? 'Schach! Dein König wird angegriffen.' : 'Du bist am Zug.'
    else if (!engineError) status = 'Der Computer überlegt …'
  }

  return (
    <>
      <main className="with-board">
        <section className="board-area" aria-label="Schachbrett">
          <Board
            fen={chess?.fen() ?? START_FEN}
            turn={chess?.turn() ?? 'w'}
            orientation={game?.playerColor ?? 'w'}
            inCheck={chess?.isCheck() ?? false}
            lastMove={lastMove}
            dests={dests}
            revision={revision}
            marks={marks}
            onMove={onMove}
            onSelect={onSelect}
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
              {comments.length > 0 && !end && (
                <div className="comment" data-testid="comment">
                  <p className="hint">Zu deinem letzten Zug:</p>
                  {comments.map((item) => (
                    <p key={item.text} className={`feedback ${item.tone}`}>{item.text}</p>
                  ))}
                </div>
              )}
              {activeTip && (
                <p className="feedback neutral" data-testid="tip">{activeTip.text}</p>
              )}
              <div className="actions">
                {playerToMove && <button type="button" onClick={showTip}>Tipp</button>}
                {canUndo && <button type="button" onClick={undo}>Zug zurücknehmen</button>}
              </div>
              <p className="hint" data-testid="piece">
                {piece ? (
                  <>
                    <strong>{PIECES[piece].name}:</strong> {PIECES[piece].how}{' '}
                    <a href={`#/kapitel/${PIECES[piece].unit}`}>Zum Kapitel</a>
                  </>
                ) : (
                  'Tippe eine Figur an, um zu lesen, wie sie zieht.'
                )}
              </p>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={showDanger}
                  onChange={(event) => setShowDanger(event.target.checked)}
                />
                Gefährdete eigene Figuren rot markieren
              </label>
              <p className="hint">
                Du spielst {colorLabel(game.playerColor)}. Gegner: {STRENGTH_LABEL[game.strength]}.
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
    </>
  )
}
