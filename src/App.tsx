import './App.css'
import Scene, { type SceneItem, type TransformMode } from './components/Scene'
import { useMemo, useState } from 'react'

function App() {
  const [items, setItems] = useState<SceneItem[]>([])
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const [mode, setMode] = useState<TransformMode>('translate')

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

  return (
    <div style={{ height: '100vh', width: '100vw', display: 'grid', gridTemplateRows: 'auto 1fr' }}>
      <header style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 8, background: '#111', color: '#eee' }}>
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
      </header>

      <main>
        <Scene items={items} selectedId={selectedId} mode={mode} />
      </main>
    </div>
  )
}

export default App
