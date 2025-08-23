import { useEffect } from 'react'

export function useXREvents({
  onSession,
  onError,
}: {
  onSession?: (active: boolean) => void
  onError?: (message: string) => void
}) {
  useEffect(() => {
    const onXrSession = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail as { active?: boolean }
        if (typeof detail?.active === 'boolean') onSession?.(detail.active)
      } catch { /* noop */ }
    }
    const onXrError = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail as { message?: string }
        onError?.(detail?.message || 'XR error')
      } catch {
        onError?.('XR error')
      }
    }
    window.addEventListener('xr-session', onXrSession as EventListener)
    window.addEventListener('xr-error', onXrError as EventListener)
    return () => {
      window.removeEventListener('xr-session', onXrSession as EventListener)
      window.removeEventListener('xr-error', onXrError as EventListener)
    }
  }, [onSession, onError])
}
