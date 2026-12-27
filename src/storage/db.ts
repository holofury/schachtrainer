import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { GameRecord } from '../domain/game'

interface TrainerSchema extends DBSchema {
  games: { key: string; value: GameRecord; indexes: { updatedAt: number } }
}

const NAME = 'schachtrainer'
const VERSION = 1

let connection: Promise<IDBPDatabase<TrainerSchema>> | null = null

function open(): Promise<IDBPDatabase<TrainerSchema>> {
  connection ??= openDB<TrainerSchema>(NAME, VERSION, {
    // Neue Versionen ergänzen hier einen Schritt. Bestehende Schritte nie ändern.
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('games', { keyPath: 'id' }).createIndex('updatedAt', 'updatedAt')
      }
    },
    blocking: (_current, _blocked, event) => (event.target as IDBDatabase).close(),
    terminated: () => {
      connection = null
    },
  }).catch((error: unknown) => {
    connection = null
    throw error
  })
  return connection
}

export async function saveGame(game: GameRecord): Promise<void> {
  await (await open()).put('games', game)
}

export async function loadLatestGame(): Promise<GameRecord | null> {
  const cursor = await (await open())
    .transaction('games')
    .store.index('updatedAt')
    .openCursor(null, 'prev')
  return cursor?.value ?? null
}

/** Bittet den Browser, die Daten bei Platzmangel nicht zu löschen. */
export async function requestPersistence(): Promise<void> {
  if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
    await navigator.storage.persist()
  }
}
