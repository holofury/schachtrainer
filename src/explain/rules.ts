import type { Fact } from '../domain/facts'
import { toGermanSan } from '../domain/notation'
import type { Explainer, Explanation } from './explainer'
import { PIECES } from './pieces'

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const say = (
  tone: Explanation['tone'], text: string, squares: string[] = [],
): Explanation => ({ tone, text, squares })

export function explainMove(fact: Fact): Explanation {
  switch (fact.kind) {
    case 'matt-verpasst':
      return say('achtung', `Du hättest mit ${toGermanSan(fact.san)} sofort mattsetzen können.`)
    case 'matt-droht':
      return say(
        'achtung',
        `Vorsicht: Nach diesem Zug kann der Gegner auf ${fact.to} mattsetzen.`,
        [fact.from, fact.to],
      )
    case 'in-gefahr': {
      const { piece, square, attacker, from } = fact.threat
      return say(
        'achtung',
        `Nach diesem Zug kann der Gegner ${PIECES[piece].deinen} auf ${square} mit Gewinn schlagen, und zwar durch ${PIECES[attacker].den} von ${from}.`,
        [square, from],
      )
    }
    case 'gewinn-verpasst': {
      const { piece, square, attacker, from } = fact.threat
      return say(
        'neutral',
        `Es gab eine Chance: ${upper(PIECES[attacker].dein)} auf ${from} konnte ${PIECES[piece].den} auf ${square} mit Gewinn schlagen.`,
      )
    }
    case 'material-gewonnen':
      return say('gut', `Gut: Du hast ${PIECES[fact.piece].den} geschlagen und nichts dafür verloren.`)
    case 'guter-tausch':
      return say('gut', `Ein guter Tausch: Du gewinnst mehr, als du abgeben musst.`)
    case 'gleicher-tausch':
      return say('neutral', 'Ein gleichwertiger Tausch: Beide Seiten geben etwa gleich viel ab.')
    case 'gerettet':
      return say('gut', `Gut aufgepasst: ${upper(PIECES[fact.piece].dein)} war angegriffen und ist jetzt sicher.`)
    case 'schach':
      return say('neutral', 'Schach! Der Gegner muss jetzt darauf reagieren.')
    case 'rochade':
      return say('gut', 'Gut: Dein König steht nach der Rochade sicherer, und der Turm kommt ins Spiel.')
    case 'entwickelt':
      return say('gut', `Gut: ${upper(PIECES[fact.piece].dein)} hat sein Startfeld verlassen und spielt jetzt mit.`)
    case 'zentrum':
      return say('gut', 'Gut: Ein Bauer in der Mitte gibt deinen Figuren Platz.')
    case 'dame-frueh':
      return say('neutral', 'So früh kann der Gegner deine Dame leicht angreifen. Hole lieber zuerst Springer und Läufer heraus.')
    default:
      return say('neutral', 'Ich sehe keine direkte Gefahr nach diesem Zug.')
  }
}

export function explainAdvice(fact: Fact): Explanation {
  switch (fact.kind) {
    case 'matt-moeglich':
      return say('gut', 'Schau genau hin: Du kannst in einem Zug mattsetzen.')
    case 'schach':
      return say('achtung', 'Dein König steht im Schach. Weiche aus, stelle etwas dazwischen oder schlage den Angreifer.')
    case 'matt-droht':
      return say('achtung', `Der Gegner droht, auf ${fact.to} mattzusetzen. Wehre das zuerst ab.`, [fact.from, fact.to])
    case 'in-gefahr': {
      const { piece, square, attacker, from } = fact.threat
      return say(
        'achtung',
        `${upper(PIECES[piece].dein)} auf ${square} ist in Gefahr, angegriffen durch ${PIECES[attacker].den} von ${from}. Kannst du wegziehen, die Figur decken oder den Angreifer schlagen?`,
        [square, from],
      )
    }
    case 'kann-gewinnen':
      return say('gut', `Du kannst etwas gewinnen. Schau dir ${PIECES[fact.threat.piece].den} auf ${fact.threat.square} an.`, [fact.threat.square])
    case 'rochieren':
      return say('neutral', 'Gerade droht nichts Direktes. Du kannst rochieren und deinen König in Sicherheit bringen.')
    case 'entwickeln':
      return say('neutral', 'Gerade droht nichts Direktes. Hole einen Springer oder Läufer heraus, am besten in Richtung Mitte.')
    default:
      return say('neutral', 'Gerade sehe ich keine direkte Drohung und nichts zu gewinnen. Suche die Figur, die am wenigsten tut, und gib ihr ein besseres Feld.')
  }
}

export const ruleExplainer: Explainer = {
  move: async (facts) => facts.map(explainMove),
  advice: async (fact) => explainAdvice(fact),
}
