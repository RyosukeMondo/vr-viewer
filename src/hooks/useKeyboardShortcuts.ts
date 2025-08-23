import { useEffect } from 'react'
import type { SceneAPI } from '../components/Scene'

export function useKeyboardShortcuts({
  apiRef,
  onToggleFreeze,
  onToggleHUD,
}: {
  apiRef: React.MutableRefObject<SceneAPI | null>
  onToggleFreeze: () => void
  onToggleHUD: () => void
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      const key = e.key.toLowerCase()
      switch (key) {
        case 'r':
          apiRef.current?.resetView()
          e.preventDefault()
          break
        case 'f':
          apiRef.current?.toggleFreeze()
          onToggleFreeze()
          e.preventDefault()
          break
        case 'v':
          apiRef.current?.toggleXR()
          e.preventDefault()
          break
        case 'h':
          onToggleHUD()
          e.preventDefault()
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [apiRef, onToggleFreeze, onToggleHUD])
}
