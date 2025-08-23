import type { SceneItem, TransformMode } from './Scene'

export type HeaderBarProps = {
  accept: string
  onFileInput: (files: FileList | null) => void

  mode: TransformMode
  setMode: (mode: TransformMode) => void

  items: SceneItem[]
  selectedId?: string
  setSelectedId: (id: string | undefined) => void

  showDebug: boolean
  onToggleDebug: () => void

  frozenUI: boolean
  onToggleFreeze: () => void

  xrUI: boolean
  onToggleXR: () => void

  onResetView: () => void
}

export default function HeaderBar(props: HeaderBarProps) {
  const {
    accept,
    onFileInput,
    mode,
    setMode,
    items,
    selectedId,
    setSelectedId,
    showDebug,
    onToggleDebug,
    frozenUI,
    onToggleFreeze,
    xrUI,
    onToggleXR,
    onResetView,
  } = props

  return (
    <header style={{ height: 56, display: 'flex', gap: 12, alignItems: 'center', padding: 8, boxSizing: 'border-box', background: '#111', color: '#eee' }}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span>Load models:</span>
        <input type="file" accept={accept} multiple onChange={e => onFileInput(e.target.files)} />
      </label>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span>Mode:</span>
        {(['translate', 'rotate', 'scale'] as TransformMode[]).map(m => (
          <button key={m} onClick={() => setMode(m)} style={{ padding: '4px 8px', background: mode === m ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}>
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
          onClick={onToggleDebug}
          style={{ padding: '4px 8px', background: showDebug ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
        >
          {showDebug ? 'Hide HUD' : 'Debug HUD'}
        </button>
        <button
          onClick={onResetView}
          style={{ padding: '4px 8px', background: '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
        >
          Reset View
        </button>
        <button
          onClick={onToggleFreeze}
          style={{ padding: '4px 8px', background: frozenUI ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
        >
          {frozenUI ? 'Unfreeze' : 'Freeze'}
        </button>
        <button
          onClick={onToggleXR}
          style={{ padding: '4px 8px', background: xrUI ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
        >
          {xrUI ? 'Exit VR' : 'Enter VR'}
        </button>
      </div>
    </header>
  )
}
