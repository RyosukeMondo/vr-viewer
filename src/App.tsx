import './App.css'
import Scene, { type SceneItem, type TransformMode, type SceneAPI } from './components/Scene'
import { groupFilesByBase, buildItemsAndRegisterPairs } from './utils/files'
import Toasts from './components/Toasts'
import type { Toast } from './types/ui'
import HeaderBar from './components/HeaderBar'
import { useModelEvents } from './hooks/useModelEvents'
import { useXREvents } from './hooks/useXREvents'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useFileDrop } from './hooks/useFileDrop'
import { useRef, useState } from 'react'
import { MODEL_ACCEPT, TOAST_TTL_MS } from './constants/ui'

function App() {
  const [items, setItems] = useState<SceneItem[]>([])
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const [mode, setMode] = useState<TransformMode>('translate')
  const sceneApiRef = useRef<SceneAPI | null>(null)
  const [frozenUI, setFrozenUI] = useState(false)
  const [xrUI, setXrUI] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [showDebug, setShowDebug] = useState(false)
  const [lightingUI, setLightingUI] = useState(true)
  const [shadowsUI, setShadowsUI] = useState(true)
  const [aaUI, setAaUI] = useState(true)

  const accept = MODEL_ACCEPT

  const { dragOver, bind } = useFileDrop({
    onFiles: (files) => handleFiles(files),
    onError: (msg) => addToast(msg, 'error'),
  })

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    const groups = groupFilesByBase(files)
    const { items: newItems } = buildItemsAndRegisterPairs(groups)
    setItems(prev => {
      const merged = [...prev, ...newItems]
      if (!selectedId && merged.length > 0) setSelectedId(merged[0].id)
      return merged
    })
  }

  function addToast(text: string, type: 'error' | 'info' = 'info') {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts(prev => [...prev, { id, text, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), TOAST_TTL_MS)
  }

  // Model events -> toasts
  useModelEvents({
    onError: (msg) => addToast(msg, 'error'),
    onLoaded: (msg) => addToast(msg, 'info'),
  })

  // XR events -> UI + toasts
  useXREvents({
    onSession: (active) => setXrUI(active),
    onError: (msg) => addToast(msg, 'error'),
  })

  // Keyboard shortcuts
  useKeyboardShortcuts({
    apiRef: sceneApiRef,
    onToggleFreeze: () => setFrozenUI(v => !v),
    onToggleHUD: () => setShowDebug(v => !v),
  })

  return (
    <div className="app-root">
      <HeaderBar
        accept={accept}
        onFileInput={(files) => handleFiles(files)}
        mode={mode}
        setMode={setMode}
        items={items}
        selectedId={selectedId}
        setSelectedId={setSelectedId}
        showDebug={showDebug}
        onToggleDebug={() => setShowDebug(v => !v)}
        frozenUI={frozenUI}
        onToggleFreeze={() => { sceneApiRef.current?.toggleFreeze(); setFrozenUI(v => !v) }}
        xrUI={xrUI}
        onToggleXR={async () => { await sceneApiRef.current?.toggleXR() }}
        onResetView={() => sceneApiRef.current?.resetView()}
        lightingUI={lightingUI}
        onToggleLighting={() => { sceneApiRef.current?.toggleLighting(); setLightingUI(v => !v) }}
        shadowsUI={shadowsUI}
        onToggleShadows={() => { sceneApiRef.current?.toggleShadows(); setShadowsUI(v => !v) }}
        aaUI={aaUI}
        onToggleAntialias={() => { sceneApiRef.current?.toggleAntialias(); setAaUI(v => !v) }}
      />

      <main className="canvas-wrap" {...bind} style={{ position: 'relative' }}>
        <Scene
          items={items}
          selectedId={selectedId}
          mode={mode}
          onRegisterApi={(api) => { sceneApiRef.current = api }}
          showDebug={showDebug}
          enableLighting={lightingUI}
          enableShadows={shadowsUI}
          enableAntialias={aaUI}
        />

        {dragOver && (
          <div style={{ position: 'absolute', inset: 0, border: '2px dashed #6cf', borderRadius: 8, pointerEvents: 'none' }} />
        )}

        <Toasts toasts={toasts} />
      </main>
    </div>
  )
}

export default App
