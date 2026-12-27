import { Engine, type Transport } from './engine'

const ENGINE_FILE = 'engine/stockfish-19-lite-single.js'

function workerTransport(): Transport {
  const worker = new Worker(new URL(ENGINE_FILE, document.baseURI))
  return {
    send: (command) => worker.postMessage(command),
    onLine: (listener) => {
      worker.onmessage = (event: MessageEvent) => {
        for (const line of String(event.data).split('\n')) listener(line.trim())
      }
    },
    onError: (listener) => {
      worker.onerror = (event) => listener(new Error(event.message || 'Engine nicht geladen'))
    },
    close: () => worker.terminate(),
  }
}

let shared: Engine | null = null

/** Gemeinsame Engine der App. Nach einem Absturz wird sie neu gestartet. */
export function getEngine(): Engine {
  if (!shared || shared.failed) shared = new Engine(workerTransport())
  return shared
}
