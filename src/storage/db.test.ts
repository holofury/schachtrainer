import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { expect, it } from 'vitest'
import { endGame, newGame, playMove } from '../domain/game'
import { loadLatestGame, loadProgress, saveGame, saveProgress } from './db'

it('übernimmt Partien aus Version 1 und speichert danach auch den Lernstand', async () => {
  const old = newGame('w', 'leicht', 10)
  const first = await openDB('schachtrainer', 1, {
    upgrade: (db) => {
      db.createObjectStore('games', { keyPath: 'id' }).createIndex('updatedAt', 'updatedAt')
    },
  })
  await first.put('games', old)
  first.close()

  expect(await loadLatestGame()).toEqual(old)
  const recent = playMove(newGame('b', 'mittel', 20), 'e2e4', 30)!
  await saveGame(recent)
  await saveGame(endGame(old, 'abgebrochen', 15))
  expect(await loadLatestGame()).toEqual(recent)

  const progress = { unitId: 'turm', step: 2, mistakes: 1, completedAt: null }
  await saveProgress(progress)
  await saveProgress({ ...progress, step: 3 })
  expect(await loadProgress()).toEqual([{ ...progress, step: 3 }])
})
