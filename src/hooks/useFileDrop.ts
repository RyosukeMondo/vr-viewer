import { useCallback, useMemo, useState, type DragEvent } from 'react'

export function useFileDrop({
  onFiles,
  onError,
}: {
  onFiles: (files: FileList) => void
  onError?: (message: string) => void
}) {
  const [dragOver, setDragOver] = useState(false)

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const onDragLeave = useCallback(() => {
    setDragOver(false)
  }, [])

  const onDrop = useCallback((e: DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    try {
      const files = e.dataTransfer?.files as FileList | null
      if (files && files.length > 0) onFiles(files)
    } catch (err) {
      console.error(err)
      onError?.('Could not load dropped files')
    }
  }, [onFiles, onError])

  const bind = useMemo(() => ({ onDragOver, onDragLeave, onDrop }), [onDragOver, onDragLeave, onDrop])

  return { dragOver, bind }
}
