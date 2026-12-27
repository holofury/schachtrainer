import { readFileSync, readdirSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { solutionMoves, solveCollect, targetSquares, type Lesson, type Step } from '../src/domain/lesson'
import { play, tapSquare } from './brett'

const folder = 'content/lessons'
const units = readdirSync(folder)
  .sort()
  .flatMap((file) => (JSON.parse(readFileSync(`${folder}/${file}`, 'utf8')) as Lesson).units)

const PROMOTION: Record<string, string> = { q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer' }

async function solve(page: Page, step: Step) {
  const panel = page.getByTestId('step')
  if (step.type === 'info') return
  await expect(panel).toContainText(step.prompt)
  if (step.type === 'square') await tapSquare(page, step.answer)
  if (step.type === 'choice') {
    await panel.getByRole('button', { name: step.options[step.correct]!, exact: true }).click()
  }
  if (step.type === 'targets') {
    for (const square of targetSquares(step.fen, step.piece)) await tapSquare(page, square)
    await panel.getByRole('button', { name: 'Prüfen' }).click()
  }
  if (step.type === 'collect') {
    for (const [index, move] of solveCollect(step)!.entries()) {
      if (index > 0) await expect(panel).toContainText(`Zug ${index + 1} von`)
      await play(page, move.slice(0, 2), move.slice(2, 4))
    }
  }
  if (step.type === 'move') {
    const uci = solutionMoves(step)[0]!
    await play(page, uci.slice(0, 2), uci.slice(2, 4))
    if (uci[4]) await page.getByRole('button', { name: PROMOTION[uci[4]] }).click()
  }
  await expect(panel).toContainText(step.success)
}

for (const unit of units) {
  test(`Kapitel lösbar: ${unit.title}`, async ({ page }) => {
    await page.goto(`/#/kapitel/${unit.id}`)
    for (const [index, step] of unit.steps.entries()) {
      await expect(page.getByText(`Schritt ${index + 1} von ${unit.steps.length}`)).toBeVisible()
      await solve(page, step)
      await page.getByRole('button', { name: /^(Weiter|Kapitel abschließen)$/ }).click()
    }
    await expect(page.getByTestId('finished')).toContainText('auf Anhieb')
    await page.getByRole('link', { name: 'Übersicht' }).click()
    await page.reload()
    await expect(page.getByText(`1 von ${units.length} Kapiteln`)).toBeVisible()
  })
}

test('Falsche Antworten werden erklärt, die Lösung ist abrufbar, der Stand bleibt', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Erstes Kapitel starten' }).click()
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByText('Schritt 2 von')).toBeVisible()
  await tapSquare(page, 'a1')
  await expect(page.getByTestId('step')).toContainText('Das war a1')
  await tapSquare(page, 'b1')
  await page.getByRole('button', { name: 'Lösung zeigen' }).click()
  await tapSquare(page, 'c3')
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByText('Schritt 3 von')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Schritt 3 von')).toBeVisible()
})
