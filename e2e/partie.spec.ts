import { expect, test, type Page } from '@playwright/test'
import { play } from './brett'

/** Legt eine fast beendete Partie im Speicher ab und lädt die App neu. */
async function seed(page: Page, startFen: string) {
  await page.goto('/#/spielen')
  await expect(page.getByRole('heading', { name: 'Neue Partie' })).toBeVisible()
  await page.evaluate(async (fen) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('schachtrainer')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const tx = db.transaction('games', 'readwrite')
    tx.objectStore('games').put({
      id: 'test', createdAt: 1, updatedAt: 1, playerColor: 'w', strength: 'leicht',
      startFen: fen, moves: [], end: null,
    })
    await new Promise((resolve) => (tx.oncomplete = resolve))
    db.close()
  }, startFen)
  await page.reload()
}

const status = (page: Page) => page.getByTestId('status')
const rows = (page: Page) => page.getByTestId('moves').getByRole('listitem')

test('Partie beginnen, neu laden, weiterspielen, aufgeben', async ({ page }) => {
  const errors: string[] = []
  const external: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (!request.url().startsWith('http://localhost:4173')) external.push(request.url())
  })

  await page.goto('/#/spielen')
  await page.getByRole('button', { name: 'Partie starten' }).click()
  await play(page, 'g1', 'f3')
  await expect(rows(page).first()).toContainText('Sf3')
  await expect(status(page)).toContainText(/Du bist am Zug|Schach!/)
  const before = await rows(page).first().innerText()

  await page.reload()
  await expect(rows(page).first()).toHaveText(before, { useInnerText: true })
  await play(page, 'b1', 'c3')
  await expect(rows(page).nth(1)).toContainText('Sc3')
  await expect(status(page)).toContainText(/Du bist am Zug|Schach!/)

  await page.getByRole('button', { name: 'Aufgeben' }).click()
  await page.getByRole('button', { name: 'Ja, aufgeben' }).click()
  await expect(status(page)).toContainText('Du hast aufgegeben')
  expect(errors).toEqual([])
  expect(external.filter((url) => !url.startsWith('data:'))).toEqual([])
})

test('Hilfen: Figur erklären, Zug kommentieren, Tipp, zurücknehmen', async ({ page }) => {
  await seed(page, '6k1/5ppp/8/3p4/4N3/8/5PPP/6K1 w - - 0 1')
  await page.getByRole('button', { name: 'Tipp' }).click()
  await expect(page.getByTestId('tip')).toContainText('Dein Springer auf e4 ist in Gefahr')
  await play(page, 'e4', 'f6')
  await expect(page.getByTestId('piece')).toContainText('Zieht im L')
  await expect(page.getByTestId('comment')).toContainText('deinen Springer auf f6')
  await expect(status(page)).toContainText(/Du bist am Zug|Schach!/)
  await page.getByRole('button', { name: 'Zug zurücknehmen' }).click()
  await expect(page.getByText('Noch keine Züge.')).toBeVisible()
  await play(page, 'e4', 'c3')
  await expect(page.getByTestId('comment')).toContainText('ist jetzt sicher')
})

test('mit Schwarz beginnt der Computer', async ({ page }) => {
  await page.goto('/#/spielen')
  await page.getByRole('radio', { name: 'Schwarz' }).check()
  await page.getByRole('button', { name: 'Partie starten' }).click()
  await expect(status(page)).toContainText('Du bist am Zug')
  await expect(page.getByTestId('board')).toHaveAttribute('data-orientation', 'b')
  await play(page, 'a7', 'a6')
  await expect(rows(page).first()).toContainText('a6')
})

test('Matt beendet die Partie', async ({ page }) => {
  await seed(page, '6k1/5ppp/8/8/8/8/8/K3R3 w - - 0 1')
  await play(page, 'e1', 'e8')
  await expect(status(page)).toContainText('Schachmatt, du hast gewonnen')
  await expect(rows(page).first()).toContainText('Te8#')
})

test('Umwandlung lässt sich abbrechen und auswählen', async ({ page }) => {
  await seed(page, '8/P6k/8/8/8/8/8/K7 w - - 0 1')
  await play(page, 'a7', 'a8')
  await page.getByRole('button', { name: 'Zug zurücknehmen' }).click()
  await expect(page.getByText('Noch keine Züge.')).toBeVisible()
  await play(page, 'a7', 'a8')
  await page.getByRole('button', { name: 'Springer' }).click()
  await expect(rows(page).first()).toContainText('a8=S')
})

test('Oberfläche passt in die Breite und wechselt die Farben', async ({ page }) => {
  await page.goto('/#/spielen')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
  await page.getByLabel('Farben').selectOption('dunkel')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dunkel')
})
