import { describe, expect, it } from 'vitest'
import {
  endGame, legalDestinations, needsPromotion, newGame, playMove, replay, takeBack, type GameRecord,
} from './game'

function play(moves: string, startFen?: string): GameRecord {
  let game: GameRecord = { ...newGame('w', 'leicht', 1), startFen }
  for (const uci of moves.split(' ')) {
    const next = playMove(game, uci, 2)
    if (!next) throw new Error(`Zug abgelehnt: ${uci}`)
    game = next
  }
  return game
}

describe('Partie', () => {
  it('lehnt illegale Züge ab, ohne die Partie zu ändern', () => {
    const game = newGame('w', 'leicht')
    expect(playMove(game, 'e2e5')).toBeNull()
    expect(game.moves).toEqual([])
  })

  it('erkennt Matt und den Gewinner', () => {
    expect(play('f2f3 e7e5 g2g4 d8h4').end).toEqual({ winner: 'b', reason: 'matt' })
  })

  it('erkennt Patt', () => {
    expect(play('g5g6', '7k/8/8/6Q1/8/8/8/K7 w - - 0 1').end).toEqual({ winner: null, reason: 'patt' })
  })

  it('erkennt zu wenig Material', () => {
    expect(play('a1a2', 'k7/8/8/8/8/8/q7/K7 w - - 0 1').end?.reason).toBe('material')
  })

  it('erkennt dreifache Wiederholung', () => {
    const lap = 'g1f3 g8f6 f3g1 f6g8'
    expect(play(lap).end).toBeNull()
    expect(play(`${lap} ${lap}`).end?.reason).toBe('wiederholung')
  })

  it('erkennt die 50-Züge-Regel', () => {
    expect(play('a1a2', '7k/8/8/8/8/8/8/K6R w - - 99 80').end?.reason).toBe('fuenfzig')
  })

  it('beherrscht en passant und Rochade', () => {
    expect(replay(play('e2e4 a7a6 e4e5 d7d5 e5d6')).get('d5')).toBeUndefined()
    expect(replay(play('e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1')).get('f1')?.type).toBe('r')
  })

  it('verlangt bei der Umwandlung eine Figur', () => {
    const fen = '7k/P7/8/8/8/8/8/K7 w - - 0 1'
    const game = { ...newGame('w', 'leicht'), startFen: fen }
    expect(needsPromotion(replay(game), 'a7', 'a8')).toBe(true)
    expect(needsPromotion(replay(game), 'a1', 'a2')).toBe(false)
    expect(playMove(game, 'a7a8')).toBeNull()
    expect(replay(playMove(game, 'a7a8n')!).get('a8')?.type).toBe('n')
    expect(legalDestinations(replay(game)).get('a7')).toEqual(['a8'])
  })

  it('nimmt nach dem Ende keine Züge mehr an', () => {
    const over = endGame(newGame('b', 'leicht'), 'aufgabe')
    expect(over.end).toEqual({ winner: 'w', reason: 'aufgabe' })
    expect(playMove(over, 'e2e4')).toBeNull()
  })

  it('nimmt den eigenen Zug mit oder ohne Antwort zurück', () => {
    expect(takeBack(play('e2e4 e7e5'))?.moves).toEqual([])
    expect(takeBack(play('e2e4 e7e5 g1f3'))?.moves).toEqual(['e2e4', 'e7e5'])
    expect(takeBack({ ...play('e2e4 e7e5'), playerColor: 'b' })?.moves).toEqual(['e2e4'])
    expect(takeBack({ ...play('e2e4'), playerColor: 'b' })).toBeNull()
  })

  it('macht ein Matt rückgängig, aber keine Aufgabe', () => {
    const mated = play('f2f3 e7e5 g2g4 d8h4')
    expect(takeBack(mated)).toMatchObject({ moves: ['f2f3', 'e7e5'], end: null })
    expect(takeBack(endGame(play('e2e4'), 'aufgabe'))).toBeNull()
  })
})
