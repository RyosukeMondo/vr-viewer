import './App.css'
import Scene, { type SceneItem, type TransformMode, type SceneAPI } from './components/Scene'
import { useEffect, useMemo, useRef, useState } from 'react'

function App() {
  const [items, setItems] = useState<SceneItem[]>([])
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const [mode, setMode] = useState<TransformMode>('translate')
  const sceneApiRef = useRef<SceneAPI | null>(null)
  const [frozenUI, setFrozenUI] = useState(false)
  const [xrUI, setXrUI] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [toasts, setToasts] = useState<Array<{ id: number, text: string, type?: 'error' | 'info' }>>([])
  const [showDebug, setShowDebug] = useState(false)

  const accept = useMemo(() => ['.glb', '.gltf', '.obj', '.mtl'].join(','), [])

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    // Group files by basename (for OBJ+MTL pairs)
    const list = Array.from(files)
    const byBase = new Map<string, File[]>()
    for (const f of list) {
      const m = f.name.match(/^(.*)\.(glb|gltf|obj|mtl)$/i)
      if (!m) continue
      const base = m[1]
      const arr = byBase.get(base) ?? []
      arr.push(f)
      byBase.set(base, arr)
    }

    const newItems: SceneItem[] = []
    for (const [base, group] of byBase) {
      const hasGLB = group.find(g => /\.glb$/i.test(g.name))
      const hasOBJ = group.find(g => /\.obj$/i.test(g.name))
      const hasMTL = group.find(g => /\.mtl$/i.test(g.name))

      if (hasGLB) {
        const url = URL.createObjectURL(hasGLB)
        newItems.push({ id: `${base}-glb-${Date.now()}`, url, type: 'glb' })
        continue
      }
      if (hasOBJ) {
        // Note: MTL is optional, but recommended. OBJLoader can load without.
        // We only need to create an object URL for OBJ; MTL is fetched by Model via url.replace('.obj', '.mtl')
        // To make that work with blobs, we cannot replace reliably. Instead, if MTL exists, we store both? For simplicity,
        // we prefer GLB in practice. Here we handle OBJ by ensuring both are added to the browser via blob URL map.
        // We'll attach the .mtl by naming convention: createObjectURL and override the .mtl URL on window for quick demo.
        const objUrl = URL.createObjectURL(hasOBJ)
        if (hasMTL) {
          const mtlUrl = URL.createObjectURL(hasMTL)
          // Hack: store a mapping so Model can find the right mtl from obj url
          ;(window as any).__OBJ_MTL_MAP__ = (window as any).__OBJ_MTL_MAP__ || new Map<string, string>()
          ;(window as any).__OBJ_MTL_MAP__.set(objUrl, mtlUrl)
        }
        newItems.push({ id: `${base}-obj-${Date.now()}`, url: objUrl, type: 'obj' })
      }
    }

    setItems(prev => {
      const merged = [...prev, ...newItems]
      if (!selectedId && merged.length > 0) setSelectedId(merged[0].id)
      return merged
    })
  }

  function addToast(text: string, type: 'error' | 'info' = 'info') {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts(prev => [...prev, { id, text, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
  }

  useEffect(() => {
    const onModelError = () => {
      addToast('Failed to render model. See console for details.', 'error')
    }
    window.addEventListener('model-error', onModelError as EventListener)
    const onXrSession = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail as { active?: boolean }
        if (typeof detail?.active === 'boolean') setXrUI(detail.active)
      } catch { /* noop */ }
    }
    const onXrError = (e: Event) => {
      try {
        const detail = (e as CustomEvent).detail as { message?: string }
        addToast(detail?.message || 'XR error', 'error')
      } catch {
        addToast('XR error', 'error')
      }
    }
    window.addEventListener('xr-session', onXrSession as EventListener)
    window.addEventListener('xr-error', onXrError as EventListener)
    return () => {
      window.removeEventListener('model-error', onModelError as EventListener)
      window.removeEventListener('xr-session', onXrSession as EventListener)
      window.removeEventListener('xr-error', onXrError as EventListener)
    }
  }, [])

  return (
    <div className="app-root">
      <header style={{ height: 56, display: 'flex', gap: 12, alignItems: 'center', padding: 8, boxSizing: 'border-box', background: '#111', color: '#eee' }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span>Load models:</span>
          <input type="file" accept={accept} multiple onChange={e => handleFiles(e.target.files)} />
        </label>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span>Mode:</span>
          {(['translate','rotate','scale'] as TransformMode[]).map(m => (
            <button key={m} onClick={() => setMode(m)} style={{ padding: '4px 8px', background: mode===m?'#444':'#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}>
              {m}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span>Select:</span>
          <select value={selectedId ?? ''} onChange={e => setSelectedId(e.target.value || undefined)}>
            <option value="">(none)</option>
            {items.map(i => (
              <option key={i.id} value={i.id}>{i.id}</option>
            ))}
          </select>
        </div>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            onClick={() => setShowDebug(v => !v)}
            style={{ padding: '4px 8px', background: showDebug ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
          >
            {showDebug ? 'Hide HUD' : 'Debug HUD'}
          </button>
          <button
            onClick={() => sceneApiRef.current?.resetView()}
            style={{ padding: '4px 8px', background: '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
          >
            Reset View
          </button>
          <button
            onClick={() => { sceneApiRef.current?.toggleFreeze(); setFrozenUI(v => !v) }}
            style={{ padding: '4px 8px', background: frozenUI ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
          >
            {frozenUI ? 'Unfreeze' : 'Freeze'}
          </button>
          <button
            onClick={async () => { await sceneApiRef.current?.toggleXR(); setXrUI(v => !v) }}
            style={{ padding: '4px 8px', background: xrUI ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
          >
            {xrUI ? 'Exit VR' : 'Enter VR'}
          </button>
        </div>
      </header>

      <main
        className="canvas-wrap"
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false)
          try {
            const files = e.dataTransfer?.files ?? null
            if (files && files.length > 0) handleFiles(files)
          } catch (err) {
            console.error(err)
            addToast('Could not load dropped files', 'error')
          }
        }}
        style={{ position: 'relative' }}
      >
        <Scene
          items={items}
          selectedId={selectedId}
          mode={mode}
          onRegisterApi={(api) => { sceneApiRef.current = api }}
          showDebug={showDebug}
        />

        {dragOver && (
          <div style={{ position: 'absolute', inset: 0, border: '2px dashed #6cf', borderRadius: 8, pointerEvents: 'none' }} />
        )}

        {/* Toasts */}
        <div style={{ position: 'fixed', right: 12, top: 68, display: 'flex', flexDirection: 'column', gap: 8, zIndex: 1000 }}>
          {toasts.map(t => (
            <div key={t.id} style={{ padding: '8px 12px', borderRadius: 6, background: t.type === 'error' ? '#4c1f1f' : '#1f2c4c', color: '#eee', border: '1px solid #555', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }}>
              {t.text}
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}

export default App
