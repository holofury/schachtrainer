import { test, type Page } from '@playwright/test'

export async function tapSquare(page: Page, square: string) {
  const board = page.getByTestId('board')
  const box = (await board.boundingBox())!
  const flipped = (await board.getAttribute('data-orientation')) === 'b'
  const file = square.charCodeAt(0) - 97
  const rank = Number(square[1]) - 1
  const column = flipped ? 7 - file : file
  const row = flipped ? rank : 7 - rank
  const size = box.width / 8
  const x = box.x + (column + 0.5) * size
  const y = box.y + (row + 0.5) * size
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
}

export async function play(page: Page, from: string, to: string) {
  await tapSquare(page, from)
  await tapSquare(page, to)
}
