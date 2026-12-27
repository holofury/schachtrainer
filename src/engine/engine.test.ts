import { createRequire } from 'node:module'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { newGame, playMove, replay } from '../domain/game'
import { Engine, type Transport } from './engine'
import { chooseMove, pickMove } from './opponent'
import { valueFor } from './score'

function fakeTransport() {
  const sent: string[] = []
  let line: (text: string) => void = () => undefined
  let error: (error: Error) => void = () => undefined
  const transport: Transport = {
    send: (command) => sent.push(command),
    onLine: (listener) => (line = listener),
    onError: (listener) => (error = listener),
    close: () => undefined,
  }
  return { sent, transport, line: (text: string) => line(text), error: (e: Error) => error(e) }
}

describe('Warteschlange', () => {
  it('ordnet eine verspätete Antwort nicht der nächsten Suche zu', async () => {
    const fake = fakeTransport()
    const engine = new Engine(fake.transport)
    const controller = new AbortController()
    const first = engine.search({ moves: [], depth: 5, signal: controller.signal })
    const second = engine.search({ moves: ['e2e4'], depth: 5 })
    controller.abort()
    await expect(first).rejects.toThrow('abgebrochen')
    expect(fake.sent.at(-1)).toBe('stop')
    fake.line('bestmove a2a3')
    expect(fake.sent.at(-2)).toBe('position startpos moves e2e4')
    fake.line('bestmove e7e5')
    expect((await second).bestMove).toBe('e7e5')
  })

  it('startet eine wartende, abgebrochene Suche nicht', async () => {
    const fake = fakeTransport()
    const engine = new Engine(fake.transport)
    const controller = new AbortController()
    const first = engine.search({ moves: [], depth: 5 })
    const second = engine.search({ moves: ['e2e4'], depth: 5, signal: controller.signal })
    controller.abort()
    await expect(second).rejects.toThrow('abgebrochen')
    fake.line('bestmove a2a3')
    await first
    expect(fake.sent.filter((command) => command.startsWith('go'))).toHaveLength(1)
  })

  it('meldet einen Absturz an alle offenen Suchen', async () => {
    const fake = fakeTransport()
    const engine = new Engine(fake.transport)
    const searches = [1, 2].map(() => engine.search({ moves: [], depth: 5 }))
    fake.error(new Error('kaputt'))
    for (const search of searches) await expect(search).rejects.toThrow('kaputt')
    expect(engine.failed).toBe(true)
  })
})

describe('Zugauswahl', () => {
  const lines = [-10, -40, -900].map((value, index) => ({
    rank: index + 1, depth: 6, score: { kind: 'cp' as const, value: -value }, moves: [`zug${index}`],
  }))

  it('nimmt ohne Streuung den besten Zug für die eigene Farbe', () => {
    expect(pickMove(lines, 'b', 0, Math.random)).toBe('zug0')
    expect(pickMove(lines, 'w', 0, Math.random)).toBe('zug2')
  })

  it('wählt schwächere Züge seltener', () => {
    const counts = new Map<string, number>()
    for (let i = 0; i < 1000; i++) {
      const move = pickMove(lines, 'b', 60, () => (i + 0.5) / 1000)!
      counts.set(move, (counts.get(move) ?? 0) + 1)
    }
    expect(counts.get('zug0')).toBeGreaterThan(counts.get('zug1')!)
    expect(counts.get('zug1')).toBeGreaterThan(100)
    expect(counts.has('zug2')).toBe(false)
  })
})

describe('mit echtem Stockfish', () => {
  let engine: Engine
  beforeAll(() => {
    type Native = { processCommand(command: string): void; terminate(): void }
    const load = createRequire(import.meta.url)('stockfish') as (
      kind: string, onLine: (line: string) => void,
    ) => Native
    let line: (text: string) => void = () => undefined
    const native = load('lite-single', (text) => line(text))
    engine = new Engine({
      send: (command) => native.processCommand(command),
      onLine: (listener) => (line = listener),
      onError: () => undefined,
      close: () => native.terminate(),
    })
  })
  afterAll(() => engine.dispose())

  it.each(['w', 'b'])('sieht die weiße Mehrdame, wenn %s am Zug ist', async (turn) => {
    const startFen = `4k3/pppppppp/8/8/8/8/PPPPPPPP/3QK3 ${turn} - - 0 1`
    const { lines } = await engine.search({ startFen, moves: [], depth: 8 })
    expect(valueFor(lines[0]!.score, 'w')).toBeGreaterThan(400)
  })

  it('findet das Matt für Schwarz mit richtigem Gewinner', async () => {
    const { bestMove, lines } = await engine.search({ moves: ['f2f3', 'e7e5', 'g2g4'], depth: 6 })
    expect(bestMove).toBe('d8h4')
    expect(lines[0]!.score).toEqual({ kind: 'mate', winner: 'b', moves: 1 })
  })

  it('spielt eine vollständige Partie nur mit legalen Zügen', async () => {
    let game = newGame('w', 'leicht')
    while (!game.end && game.moves.length < 600) {
      const color = replay(game).turn()
      const uci = await chooseMove(engine, game, color, color === 'w' ? 'mittel' : 'leicht')
      const next = playMove(game, uci!)
      expect(next, `illegaler Zug ${uci}`).not.toBeNull()
      game = next!
    }
    expect(game.end).not.toBeNull()
  })
})
