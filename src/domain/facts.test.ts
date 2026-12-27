import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { advise, describeMove, mateInOne, threatsBy, type Fact } from './facts'

const position = (fen: string) => new Chess(fen)

function commentOn(fen: string, uci: string, moveNumber = 20): Fact[] {
  const before = position(fen)
  const move = position(fen).move(uci)
  return describeMove(before, move, moveNumber)
}

describe('Tauschrechnung', () => {
  it('erkennt eine hängende Figur', () => {
    const threats = threatsBy(position('6k1/8/8/4n3/8/8/8/4R1K1 w - - 0 1'), 'w')
    expect(threats).toMatchObject([{ piece: 'n', square: 'e5', attacker: 'r', from: 'e1', gain: 3 }])
  })

  it('meldet eine gedeckte Figur nicht, wenn der Angreifer mehr wert ist', () => {
    expect(threatsBy(position('6k1/8/3p4/4n3/8/8/8/4R1K1 w - - 0 1'), 'w')).toEqual([])
  })

  it('meldet eine gedeckte Figur, wenn der Angreifer weniger wert ist', () => {
    const threats = threatsBy(position('6k1/8/3p4/4r3/8/2B5/8/6K1 w - - 0 1'), 'w')
    expect(threats[0]).toMatchObject({ square: 'e5', gain: 2 })
  })

  it('zählt gefesselte Verteidiger nicht mit', () => {
    // Der Läufer d7 deckt c6, darf wegen des Turms auf d1 aber nicht ziehen.
    const threats = threatsBy(position('3k4/3b4/2n5/8/2R5/8/8/3R2K1 w - - 0 1'), 'w')
    expect(threats.find((threat) => threat.square === 'c6')?.gain).toBe(3)
  })

  it('erkennt Drohungen auch, wenn der Angreifer nicht am Zug ist', () => {
    const threats = threatsBy(position('4r1k1/8/8/8/4N3/8/8/6K1 w - - 0 1'), 'b')
    expect(threats).toMatchObject([{ piece: 'n', square: 'e4' }])
  })
})

describe('Matt in einem Zug', () => {
  it('findet eigenes und drohendes Matt', () => {
    expect(mateInOne(position('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1'), 'w')?.san).toBe('Ra8#')
    const threat = position('rnb1k1nr/pppp1ppp/8/2b1p3/4P2q/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 1')
    expect(mateInOne(threat, 'b')?.to).toBe('f2')
  })
})

describe('Zugkommentar', () => {
  it('warnt, wenn die gezogene Figur verloren geht', () => {
    expect(commentOn('6k1/6p1/8/8/3Q4/8/8/6K1 w - - 0 1', 'd4f6')).toMatchObject([
      { kind: 'in-gefahr', threat: { piece: 'q', square: 'f6' } },
    ])
  })

  it('lobt eine gerettete Figur', () => {
    expect(commentOn('6k1/5ppp/8/3p4/4N3/8/5PPP/6K1 w - - 0 1', 'e4c3')).toEqual([
      { kind: 'gerettet', piece: 'n' },
    ])
  })

  it('unterscheidet Gewinn, guten und gleichen Tausch', () => {
    expect(commentOn('6k1/8/8/4n3/8/8/8/4R1K1 w - - 0 1', 'e1e5')[0]?.kind).toBe('material-gewonnen')
    expect(commentOn('5rk1/5pp1/7p/8/8/B7/5PPP/6K1 w - - 0 1', 'a3f8')[0]).toMatchObject({ kind: 'guter-tausch' })
    expect(commentOn('6k1/5ppp/2p5/3n4/8/1B6/5PPP/6K1 w - - 0 1', 'b3d5')[0]?.kind).toBe('gleicher-tausch')
  })

  it('nennt ein übersehenes Matt und eine verpasste Chance', () => {
    expect(commentOn('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a2')[0]).toEqual({ kind: 'matt-verpasst', san: 'Ra8#' })
    expect(commentOn('6k1/5ppp/8/4n3/8/8/5PPP/4R1K1 w - - 0 1', 'h2h3')[0]?.kind).toBe('gewinn-verpasst')
  })

  it('warnt vor dem Narrenmatt', () => {
    const game = new Chess()
    game.move('f3')
    game.move('e5')
    const before = new Chess(game.fen())
    expect(describeMove(before, game.move('g4'), 2)[0]).toMatchObject({ kind: 'matt-droht', to: 'h4' })
  })

  it('erfindet nichts, wenn es nichts zu sagen gibt', () => {
    expect(commentOn('6k1/5ppp/8/8/8/8/5PPP/6K1 w - - 0 1', 'g1f1')).toEqual([{ kind: 'nichts-erkannt' }])
  })
})

describe('Tipp', () => {
  it('nennt das Wichtigste zuerst', () => {
    expect(advise(position('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1'), 20).kind).toBe('matt-moeglich')
    expect(advise(position('6k1/5ppp/8/3p4/4N3/8/5PPP/6K1 w - - 0 1'), 20).kind).toBe('in-gefahr')
    expect(advise(new Chess(), 1).kind).toBe('entwickeln')
  })
})
