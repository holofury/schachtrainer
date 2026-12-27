import figuren from '../../content/lessons/1-figuren.json'
import schachUndMatt from '../../content/lessons/2-schach-und-matt.json'
import sonderzuege from '../../content/lessons/3-sonderzuege.json'
import guteZuege from '../../content/lessons/4-gute-zuege.json'
import type { Lesson, Unit } from './lesson'

export const LESSONS = [figuren, schachUndMatt, sonderzuege, guteZuege] as unknown as Lesson[]

export const UNITS: Unit[] = LESSONS.flatMap((lesson) => lesson.units)

export interface UnitProgress {
  unitId: string
  /** Schritt, bei dem es weitergeht */
  step: number
  mistakes: number
  completedAt: number | null
}

/** Erstes noch nicht abgeschlossenes Kapitel */
export function nextUnit(progress: Map<string, UnitProgress>): Unit | null {
  return UNITS.find((unit) => !progress.get(unit.id)?.completedAt) ?? null
}
