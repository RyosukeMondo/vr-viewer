import { useRef, useState } from 'react'
import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

export default function DebugHUD() {
  const { camera, size } = useThree()
  const [fps, setFps] = useState(0)
  const emaRef = useRef<number | null>(null)
  const [distance, setDistance] = useState(0)

  useFrame((_, dt) => {
    const currentFps = dt > 0 ? 1 / dt : 0
    // Exponential moving average for smoother FPS
    if (emaRef.current == null) {
      emaRef.current = currentFps
    } else {
      emaRef.current = emaRef.current * 0.8 + currentFps * 0.2
    }
    setFps(emaRef.current)
    // Update distance to origin
    const d = (camera.position as THREE.Vector3).length()
    setDistance(d)
  })

  const camPos = camera.position as THREE.Vector3

  return (
    <Html prepend fullscreen transform={false} style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'fixed',
          right: 12,
          bottom: 12,
          background: 'rgba(0,0,0,0.55)',
          color: '#eee',
          padding: '8px 10px',
          borderRadius: 6,
          border: '1px solid #555',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
          fontSize: 12,
          lineHeight: 1.4,
          boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
          pointerEvents: 'none',
        }}
      >
        <div><strong>FPS:</strong> {fps.toFixed(1)}</div>
        <div><strong>Camera:</strong> [{camPos.x.toFixed(2)}, {camPos.y.toFixed(2)}, {camPos.z.toFixed(2)}]</div>
        <div><strong>Distance:</strong> {distance.toFixed(2)}</div>
        <div><strong>Size:</strong> {size.width} × {size.height}</div>
      </div>
    </Html>
  )
}
