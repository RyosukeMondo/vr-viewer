import { useEffect } from 'react'

export function useModelEvents({
  onError,
  onLoaded,
}: {
  onError?: (message: string) => void
  onLoaded?: (message: string) => void
}) {
  useEffect(() => {
    const onModelError = () => onError?.('Failed to render model. See console for details.')
    const onModelLoaded = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail as { type?: string, url?: string }
        const base = detail?.url ? (detail.url.split('/').pop() || detail.url) : ''
        onLoaded?.(`Loaded ${detail?.type?.toUpperCase() || 'model'} ${base}`)
      } catch {
        onLoaded?.('Model loaded')
      }
    }
    window.addEventListener('model-error', onModelError as EventListener)
    window.addEventListener('model-loaded', onModelLoaded as EventListener)
    return () => {
      window.removeEventListener('model-error', onModelError as EventListener)
      window.removeEventListener('model-loaded', onModelLoaded as EventListener)
    }
  }, [onError, onLoaded])
}
