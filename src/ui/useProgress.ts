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

  const save = useCallback((entry: UnitProgress) => {
    setProgress((current) => new Map(current).set(entry.unitId, entry))
    saveProgress(entry).then(
      () => setFailed(false),
      () => setFailed(true),
    )
    void requestPersistence().catch(() => undefined)
  }, [])

  return { progress, failed, save }
}
