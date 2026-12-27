import type { Fact } from '../domain/facts'

export interface Explanation {
  tone: 'gut' | 'achtung' | 'neutral'
  text: string
  /** Felder, die auf dem Brett hervorgehoben werden */
  squares: string[]
}

/**
 * Macht aus überprüften Fakten verständlichen Text. Eine spätere Umsetzung,
 * etwa über eine KI-API, muss nur diese Schnittstelle erfüllen.
 */
export interface Explainer {
  /** Rückmeldung zu einem gespielten Zug */
  move(facts: Fact[]): Promise<Explanation[]>
  /** Denkanstoß für die Seite am Zug */
  advice(fact: Fact): Promise<Explanation>
}
