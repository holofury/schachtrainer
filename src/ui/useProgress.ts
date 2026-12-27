import { useCallback, useEffect, useState } from 'react'
import type { UnitProgress } from '../domain/course'
import { loadProgress, requestPersistence, saveProgress } from '../storage/db'

export function useProgress() {
  const [progress, setProgress] = useState<Map<string, UnitProgress> | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    loadProgress().then(
      (entries) => active && setProgress(new Map(entries.map((entry) => [entry.unitId, entry]))),
      () => {
        if (!active) return
        setFailed(true)
        setProgress(new Map())
      },
    )
    return () => {
      active = false
    }
  }, [])

  /** Erfüllt sich, sobald gespeichert ist oder das Speichern gescheitert ist. */
  const save = useCallback(async (entry: UnitProgress) => {
    setProgress((current) => new Map(current).set(entry.unitId, entry))
    void requestPersistence().catch(() => undefined)
    try {
      await saveProgress(entry)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  return { progress, failed, save }
}
