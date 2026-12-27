import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { endGame, newGame, playMove } from '../domain/game'
import { loadLatestGame, saveGame } from './db'

it('lädt die zuletzt geänderte Partie vollständig', async () => {
  expect(await loadLatestGame()).toBeNull()
  const old = newGame('w', 'leicht', 10)
  const recent = playMove(newGame('b', 'mittel', 20), 'e2e4', 30)!
  await saveGame(recent)
  await saveGame(endGame(old, 'abgebrochen', 15))
  expect(await loadLatestGame()).toEqual(recent)
})
