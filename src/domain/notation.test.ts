import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { toGermanSan } from './notation'

describe('deutsche Notation', () => {
  it.each([
    ['Nf3', 'Sf3'],
    ['Qxh7#', 'Dxh7#'],
    ['Rad1+', 'Tad1+'],
    ['Bb5', 'Lb5'],
    ['Ke2', 'Ke2'],
    ['bxc3', 'bxc3'],
    ['e8=Q+', 'e8=D+'],
    ['bxa8=N', 'bxa8=S'],
    ['O-O-O', 'O-O-O'],
  ])('%s wird %s', (san, expected) => expect(toGermanSan(san)).toBe(expected))

  it('liefert für verschiedene Züge einer Stellung verschiedene Texte', () => {
    const moves = new Chess('r3k2r/pPppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1').moves()
    expect(new Set(moves.map(toGermanSan)).size).toBe(moves.length)
  })
})
