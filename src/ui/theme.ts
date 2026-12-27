export type Theme = 'system' | 'hell' | 'dunkel'

const KEY = 'schachtrainer-theme'

export function readTheme(): Theme {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'hell' || value === 'dunkel' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Ohne Speicherzugriff gilt die Auswahl nur bis zum Schließen.
  }
}
