import type { SceneItem, TransformMode } from './Scene'
import { useRef, useState, useMemo } from 'react'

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

  // New feature toggles
  lightingUI: boolean
  onToggleLighting: () => void
  shadowsUI: boolean
  onToggleShadows: () => void
  aaUI: boolean
  onToggleAntialias: () => void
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
    lightingUI,
    onToggleLighting,
    shadowsUI,
    onToggleShadows,
    aaUI,
    onToggleAntialias,
  } = props

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const pickFiles = () => fileInputRef.current?.click()

  const truncateMiddle = (s: string, max = 22) => {
    if (s.length <= max) return s
    const keep = Math.max(4, Math.floor((max - 3) / 2))
    return `${s.slice(0, keep)}...${s.slice(-keep)}`
  }

  type TabKey = 'files' | 'transform' | 'select' | 'render' | 'view'
  const [active, setActive] = useState<TabKey>('files')
  const tabs = useMemo(() => (
    [
      { key: 'files', label: 'Files' },
      { key: 'transform', label: 'Transform' },
      { key: 'select', label: 'Select' },
      { key: 'render', label: 'Render' },
      { key: 'view', label: 'View' },
    ] as { key: TabKey, label: string }[]
  ), [])

  return (
    <header style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 8, boxSizing: 'border-box', background: '#111', color: '#eee' }}>
      {/* Tab strip */}
      <nav style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setActive(t.key as TabKey)}
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #555', background: active === t.key ? '#333' : '#1b1b1b', color: '#eee' }}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Active group content */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        {active === 'files' && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>Load:</span>
            <input ref={fileInputRef} type="file" accept={accept} multiple onChange={e => onFileInput(e.target.files)} style={{ display: 'none' }} />
            <button onClick={pickFiles} style={{ padding: '4px 8px', background: '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}>Add Files</button>
          </div>
        )}

        {active === 'transform' && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>Mode:</span>
            {(['translate', 'rotate', 'scale'] as TransformMode[]).map(m => (
              <button key={m} onClick={() => setMode(m)} style={{ padding: '4px 8px', background: mode === m ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}>
                {m}
              </button>
            ))}
          </div>
        )}

        {active === 'select' && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>Select:</span>
            <div style={{ maxWidth: 320 }}>
              <select
                value={selectedId ?? ''}
                onChange={e => setSelectedId(e.target.value || undefined)}
                style={{ maxWidth: 320, minWidth: 160, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}
                title={selectedId ?? ''}
              >
                <option value="">(none)</option>
                {items.map(i => (
                  <option key={i.id} value={i.id} title={i.id}>{truncateMiddle(i.id)}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {active === 'render' && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>Render:</span>
            <button
              onClick={onToggleLighting}
              title="Toggle lighting"
              style={{ padding: '4px 8px', background: lightingUI ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
            >
              Light {lightingUI ? 'On' : 'Off'}
            </button>
            <button
              onClick={onToggleShadows}
              title="Toggle shadows"
              style={{ padding: '4px 8px', background: shadowsUI ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
            >
              Shadow {shadowsUI ? 'On' : 'Off'}
            </button>
            <button
              onClick={onToggleAntialias}
              title="Toggle antialiasing"
              style={{ padding: '4px 8px', background: aaUI ? '#444' : '#222', color: '#eee', border: '1px solid #555', borderRadius: 4 }}
            >
              AA {aaUI ? 'On' : 'Off'}
            </button>
          </div>
        )}

        {active === 'view' && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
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
        )}
      </div>
    </header>
  )
}
