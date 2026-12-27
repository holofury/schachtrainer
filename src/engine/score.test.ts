import { describe, expect, it } from 'vitest'
import { toWhiteScore, valueFor } from './score'
import { parseBestMove, parseInfo } from './uci'

describe('Bewertungsvorzeichen', () => {
  it('rechnet auf die Sicht von Weiß um', () => {
    expect(toWhiteScore('cp', 120, 'w')).toEqual({ kind: 'cp', value: 120 })
    expect(toWhiteScore('cp', 120, 'b')).toEqual({ kind: 'cp', value: -120 })
    expect(toWhiteScore('cp', 0, 'b')).toEqual({ kind: 'cp', value: 0 })
  })

  it('nennt bei Matt immer den richtigen Gewinner', () => {
    expect(toWhiteScore('mate', 2, 'b')).toEqual({ kind: 'mate', winner: 'b', moves: 2 })
    expect(toWhiteScore('mate', -2, 'b')).toEqual({ kind: 'mate', winner: 'w', moves: 2 })
    expect(toWhiteScore('mate', 0, 'w')).toEqual({ kind: 'mate', winner: 'b', moves: 0 })
  })

  it('ordnet Bewertungen für beide Farben', () => {
    const fast = toWhiteScore('mate', 1, 'b')
    const slow = toWhiteScore('mate', 5, 'b')
    const plus = toWhiteScore('cp', 900, 'b')
    expect(valueFor(fast, 'b')).toBeGreaterThan(valueFor(slow, 'b'))
    expect(valueFor(slow, 'b')).toBeGreaterThan(valueFor(plus, 'b'))
    expect(valueFor(plus, 'b')).toBe(900)
    expect(valueFor(fast, 'w')).toBeLessThan(valueFor(slow, 'w'))
  })
})

describe('UCI-Zeilen', () => {
  it('liest Rang, Tiefe, Bewertung und Züge', () => {
    expect(
      parseInfo('info depth 8 seldepth 10 multipv 2 score cp -31 nodes 99 pv e7e5 g1f3', 'b'),
    ).toEqual({ rank: 2, depth: 8, score: { kind: 'cp', value: 31 }, moves: ['e7e5', 'g1f3'] })
  })

  it('überspringt Schranken und Zeilen ohne Zugfolge', () => {
    expect(parseInfo('info depth 8 score cp 10 lowerbound nodes 1 pv e2e4', 'w')).toBeNull()
    expect(parseInfo('info string NNUE evaluation', 'w')).toBeNull()
  })

  it('erkennt fehlende Züge', () => {
    expect(parseBestMove('bestmove e2e4 ponder e7e5')).toBe('e2e4')
    expect(parseBestMove('bestmove (none)')).toBeNull()
    expect(parseBestMove('readyok')).toBeUndefined()
  })
})
