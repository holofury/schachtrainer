import { useSyncExternalStore } from 'react'

export type Route = { page: 'lernen' } | { page: 'kapitel'; unitId: string } | { page: 'spielen' }

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

/** Seiten liegen im Hash, damit die Zurück-Taste funktioniert und kein Server nötig ist. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const [, page, id] = hash.split('/')
  if (page === 'spielen') return { page: 'spielen' }
  if (page === 'kapitel' && id) return { page: 'kapitel', unitId: id }
  return { page: 'lernen' }
}
