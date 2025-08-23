
export type Toast = { id: number; text: string; type?: 'error' | 'info' }

export default function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div style={{ position: 'fixed', right: 12, top: 68, display: 'flex', flexDirection: 'column', gap: 8, zIndex: 1000 }}>
      {toasts.map(t => (
        <div key={t.id} style={{ padding: '8px 12px', borderRadius: 6, background: t.type === 'error' ? '#4c1f1f' : '#1f2c4c', color: '#eee', border: '1px solid #555', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }}>
          {t.text}
        </div>
      ))}
    </div>
  )
}
