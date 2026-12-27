// Kopiert die Single-Thread-Lite-Variante von Stockfish samt Lizenz nach public/engine.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'node_modules', 'stockfish')
const target = join(root, 'public', 'engine')

mkdirSync(target, { recursive: true })
for (const file of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) {
  copyFileSync(join(source, 'bin', file), join(target, file))
}
copyFileSync(join(source, 'Copying.txt'), join(target, 'COPYING.txt'))
