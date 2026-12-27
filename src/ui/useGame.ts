import type { Color } from 'chess.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { endGame, newGame, playMove, replay, takeBack, type GameRecord, type Strength } from '../domain/game'
import { getEngine } from '../engine/browser'
import { chooseMove } from '../engine/opponent'
import { loadLatestGame, requestPersistence, saveGame } from '../storage/db'

const MIN_THINKING_MS = 500

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function useGame() {
  const [loading, setLoading] = useState(true)
  const [game, setGame] = useState<GameRecord | null>(null)
  const [engineError, setEngineError] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    loadLatestGame()
      .then((saved) => {
        if (!active || !saved) return
        replay(saved) // Wirft bei beschädigten Daten, dann beginnt eine neue Partie.
        setGame(saved)
      })
      .catch(() => active && setStorageError(true))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const update = useCallback((next: GameRecord) => {
    setGame(next)
    saveGame(next).then(
      () => setStorageError(false),
      () => setStorageError(true),
    )
  }, [])

  const chess = useMemo(() => (game ? replay(game) : null), [game])
  const computerToMove = !!game && !!chess && !game.end && chess.turn() !== game.playerColor

  useEffect(() => {
    if (!game || !computerToMove) return
    const controller = new AbortController()
    const color: Color = game.playerColor === 'w' ? 'b' : 'w'
    Promise.resolve()
      .then(() =>
        Promise.all([
          chooseMove(getEngine(), game, color, game.strength, controller.signal),
          pause(MIN_THINKING_MS),
        ]),
      )
      .then(([uci]) => {
        if (controller.signal.aborted) return
        const next = uci ? playMove(game, uci) : null
        if (next) update(next)
        else setEngineError(true)
      })
      .catch(() => {
        if (!controller.signal.aborted) setEngineError(true)
      })
    return () => controller.abort()
  }, [game, computerToMove, attempt, update])

  const start = useCallback(
    (color: Color, strength: Strength) => {
      // Der Abbruch wird vor der neuen Partie gespeichert, damit diese die neueste bleibt.
      if (game && !game.end) {
        saveGame(endGame(game, 'abgebrochen')).catch(() => setStorageError(true))
      }
      setEngineError(false)
      update(newGame(color, strength, Math.max(Date.now(), (game?.updatedAt ?? 0) + 1)))
      void requestPersistence().catch(() => undefined)
    },
    [game, update],
  )

  const move = useCallback(
    (uci: string) => {
      const next = game ? playMove(game, uci) : null
      if (next) update(next)
      return next !== null
    },
    [game, update],
  )

  const undo = useCallback(() => {
    const previous = game ? takeBack(game) : null
    if (!previous) return
    setEngineError(false)
    update(previous)
  }, [game, update])

  const resign = useCallback(() => {
    if (game) update(endGame(game, 'aufgabe'))
  }, [game, update])

  const retryEngine = useCallback(() => {
    setEngineError(false)
    setAttempt((value) => value + 1)
  }, [])

  return {
    loading, game, chess, computerToMove, engineError, storageError,
    start, move, undo, resign, retryEngine,
  }
}
