import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative Pfade: funktioniert auf GitHub Pages, in der APK und lokal.
  base: './',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'], testTimeout: 60_000 },
})
