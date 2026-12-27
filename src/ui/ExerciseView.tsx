import { useCallback, useMemo, useState } from 'react'
import { legalDestinations, needsPromotion } from '../domain/game'
import {
  lessonChess, moveWithoutReply, normalizeFen, solutionMoves, solveCollect, targetSquares,
  type CollectStep, type Step,
} from '../domain/lesson'
import { Board, type Mark } from './Board'
import { PromotionDialog } from './PromotionDialog'

interface Props {
  step: Step
  isLast: boolean
  onMistake(): void
  onNext(): void
}

interface Feedback {
  tone: 'gut' | 'achtung'
  text: string
}

/** Nach so vielen Fehlversuchen lässt sich die Lösung anzeigen. */
const TRIES_BEFORE_SOLUTION = 2

const marksFor = (squares: string[], mark: Mark) =>
  squares.map((square): [string, Mark] => [square, mark])

/** Ein Schritt eines Kapitels. Beim Wechsel des Schritts per key neu einhängen. */
export function ExerciseView({ step, isLast, onMistake, onNext }: Props) {
  const [fen, setFen] = useState(() => normalizeFen(step.fen))
  const [solved, setSolved] = useState(step.type === 'info')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [tries, setTries] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [checkedWrong, setCheckedWrong] = useState(false)
  const [trail, setTrail] = useState<string[]>([])
  const [solutionShown, setSolutionShown] = useState(false)
  const [promotion, setPromotion] = useState<{ from: string; to: string } | null>(null)
  const [revision, setRevision] = useState(0)

  const chess = useMemo(() => lessonChess(fen), [fen])

  const succeed = useCallback(() => {
    if (step.type === 'info') return
    setSolved(true)
    setFeedback({ tone: 'gut', text: step.success })
  }, [step])

  const fail = useCallback(
    (text: string) => {
      setTries((value) => value + 1)
      setFeedback({ tone: 'achtung', text })
      onMistake()
    },
    [onMistake],
  )

  const collectAt = step.type === 'collect' ? (trail.at(-1)?.slice(2) ?? step.piece) : null
  const dests = useMemo(() => {
    if (solved || (step.type !== 'move' && step.type !== 'collect')) return undefined
    const all = legalDestinations(chess) as Map<string, string[]>
    if (step.type === 'move') return all
    return new Map([[collectAt!, all.get(collectAt!) ?? []]])
  }, [solved, step, chess, collectAt])

  const answerMove = useCallback(
    (uci: string) => {
      if (step.type !== 'move') return
      if (solutionMoves(step).includes(uci)) {
        const next = lessonChess(step.fen)
        next.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.slice(4) || undefined })
        setFen(next.fen())
        succeed()
      } else {
        fail(step.wrong?.[uci] ?? step.hint ?? 'Das ist noch nicht der gesuchte Zug. Lies die Aufgabe noch einmal.')
        setRevision((value) => value + 1)
      }
    },
    [step, succeed, fail],
  )

  const collect = useCallback(
    (current: CollectStep, from: string, to: string) => {
      const path = [...trail, from + to]
      const complete = current.stars.every((star) => path.some((move) => move.slice(2) === star))
      if (!complete && path.length >= current.moves) {
        setTrail([])
        setFen(normalizeFen(current.fen))
        setRevision((value) => value + 1)
        fail(`Es geht in ${current.moves} Zügen. Die Figur steht wieder am Anfang, versuche einen anderen Weg.`)
        return
      }
      setTrail(path)
      setFen(moveWithoutReply(fen, from, to))
      if (complete) succeed()
      else setFeedback(null)
    },
    [trail, fen, succeed, fail],
  )

  const onMove = useCallback(
    (from: string, to: string) => {
      setSolutionShown(false)
      if (step.type === 'collect') collect(step, from, to)
      else if (needsPromotion(chess, from, to)) setPromotion({ from, to })
      else answerMove(from + to)
    },
    [step, chess, collect, answerMove],
  )

  const onSelect = useCallback(
    (square: string) => {
      if (solved) return
      if (step.type === 'square') {
        if (square === step.answer) {
          setSelected([square])
          succeed()
        } else {
          setSelected([])
          fail(`Das war ${square}. Gesucht ist ein anderes Feld.`)
        }
      }
      if (step.type === 'targets' && square !== step.piece) {
        setCheckedWrong(false)
        setFeedback(null)
        setSelected((current) =>
          current.includes(square) ? current.filter((item) => item !== square) : [...current, square],
        )
      }
    },
    [solved, step, succeed, fail],
  )

  const checkTargets = () => {
    if (step.type !== 'targets') return
    const right = targetSquares(step.fen, step.piece)
    const extra = selected.filter((square) => !right.includes(square)).length
    const missing = right.filter((square) => !selected.includes(square)).length
    if (extra === 0 && missing === 0) return succeed()
    setCheckedWrong(true)
    const parts = [
      extra > 0 && (extra === 1 ? 'Ein rotes Feld ist nicht erreichbar.' : 'Die roten Felder sind nicht erreichbar.'),
      missing > 0 && (missing === 1 ? 'Ein Feld fehlt noch.' : `${missing} Felder fehlen noch.`),
    ]
    fail(parts.filter(Boolean).join(' '))
  }

  const marks = useMemo(() => {
    const entries: [string, Mark][] = []
    if (step.type === 'info') {
      entries.push(...marksFor(step.squares ?? [], 'marked'))
      if (step.showMoves) entries.push(...marksFor(targetSquares(step.fen, step.showMoves), 'target'))
    }
    if (step.type === 'collect') {
      const visited = trail.map((move) => move.slice(2))
      entries.push(...marksFor(step.stars.filter((star) => !visited.includes(star)), 'star'))
    }
    if (step.type === 'square') {
      entries.push(...marksFor(solutionShown ? [step.answer] : selected, solved ? 'right' : 'marked'))
    }
    if (step.type === 'targets') {
      const right = targetSquares(step.fen, step.piece)
      if (solutionShown && !solved) entries.push(...marksFor(right, 'target'))
      for (const square of selected) {
        const mark = solved ? 'right' : checkedWrong && !right.includes(square) ? 'wrong' : 'marked'
        entries.push([square, mark])
      }
    }
    return new Map(entries)
  }, [step, trail, selected, solved, checkedWrong, solutionShown])

  const arrows = useMemo(() => {
    if (step.type === 'info') return step.arrows
    if (!solutionShown || solved) return undefined
    if (step.type === 'move') return solutionMoves(step).slice(0, 1)
    if (step.type === 'collect' && trail.length === 0) return solveCollect(step) ?? undefined
    return undefined
  }, [step, solutionShown, solved, trail])

  return (
    <>
      <section className="board-area" aria-label="Schachbrett">
        <Board
          fen={fen}
          turn={chess.turn()}
          inCheck={chess.isCheck()}
          dests={dests}
          marks={marks}
          arrows={arrows}
          revision={revision}
          onMove={onMove}
          onSelect={onSelect}
        />
      </section>

      <aside>
        <div className="panel" data-testid="step">
          {step.type === 'info' ? (
            <p className="lesson-text">{step.text}</p>
          ) : (
            <h2>{step.prompt}</h2>
          )}

          {step.type === 'choice' && (
            <div className="answers">
              {step.options.map((option, index) => (
                <button
                  key={option}
                  type="button"
                  disabled={solved}
                  className={solved && index === step.correct ? 'primary' : undefined}
                  onClick={() =>
                    index === step.correct
                      ? succeed()
                      : fail(step.hint ?? 'Das stimmt nicht. Sieh dir die Stellung noch einmal an.')
                  }
                >
                  {option}
                </button>
              ))}
            </div>
          )}

          {step.type === 'collect' && !solved && (
            <p className="hint">Zug {trail.length + 1} von {step.moves}</p>
          )}

          <div role="status">
            {feedback && <p className={`feedback ${feedback.tone}`}>{feedback.text}</p>}
          </div>

          <div className="actions">
            {solved && (
              <button type="button" className="primary" onClick={onNext}>
                {isLast ? 'Kapitel abschließen' : 'Weiter'}
              </button>
            )}
            {!solved && step.type === 'targets' && (
              <button
                type="button" className="primary" disabled={selected.length === 0}
                onClick={checkTargets}
              >
                Prüfen
              </button>
            )}
            {!solved && step.type === 'collect' && trail.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTrail([])
                  setFen(normalizeFen(step.fen))
                  setRevision((value) => value + 1)
                }}
              >
                Von vorn
              </button>
            )}
            {!solved && step.type !== 'choice' && tries >= TRIES_BEFORE_SOLUTION && (
              <button type="button" onClick={() => setSolutionShown(true)}>Lösung zeigen</button>
            )}
          </div>
        </div>
      </aside>

      {promotion && (
        <PromotionDialog
          color={chess.turn()}
          onChoose={(piece) => {
            setPromotion(null)
            answerMove(promotion.from + promotion.to + piece)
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
