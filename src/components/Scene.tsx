import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, TransformControls, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import Model from './Model';

export type SceneItem = { id: string; url: string; type: 'glb' | 'obj' };
export type TransformMode = 'translate' | 'rotate' | 'scale';

type InnerProps = {
  items: SceneItem[];
  selectedId?: string;
  mode: TransformMode;
};

function InnerScene({ items, selectedId, mode }: InnerProps) {
  const [isTransforming, setIsTransforming] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const demo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const demoMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4CC9F0' }), []);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, invalidate } = useThree();
  const lockRef = useRef(true);

  useEffect(() => {
    camera.position.set(2, 2, 4);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      // Save initial state and reset once to ensure no residual velocity
      if (typeof controlsRef.current.saveState === 'function') {
        controlsRef.current.saveState();
        controlsRef.current.reset();
      }
      controlsRef.current.update();
    }
    console.log('[Init] Camera & controls initialized');
  }, [camera]);

  const resetView = () => {
    camera.position.set(2, 2, 4);
    if (controlsRef.current) {
      controlsRef.current.enabled = !frozen;
      controlsRef.current.enableDamping = false;
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      if (typeof controlsRef.current.saveState === 'function') controlsRef.current.saveState();
    }
    console.log('[Action] Reset View');
    invalidate();
  };

  const toggleFreeze = () => {
    const next = !frozen;
    setFrozen(next);
    lockRef.current = next ? true : lockRef.current; // re-lock when freezing
    if (controlsRef.current) controlsRef.current.enabled = !next;
    console.log(`[Action] ${next ? 'Freeze' : 'Unfreeze'}`);
    invalidate();
  };

  // Hard lock camera/target until first interaction to eliminate any external drift
  useFrame(() => {
    if (lockRef.current && !isTransforming) {
      camera.position.set(2, 2, 4);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
    }
  });

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} castShadow />

      {/* Camera controls (disabled while transforming) */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!isTransforming}
        enableDamping={false}
        dampingFactor={0.05}
        rotateSpeed={0.9}
        zoomSpeed={1.0}
        panSpeed={0.9}
        autoRotate={false}
        enableZoom={false}
        enablePan={false}
        minDistance={0.2}
        maxDistance={100}
        minPolarAngle={0.01}
        maxPolarAngle={Math.PI - 0.01}
        target={[0, 0, 0]}
        onStart={() => { lockRef.current = false; console.log('[Controls] start'); }}
        onEnd={() => { console.log('[Controls] end'); }}
        onChange={() => { invalidate(); }}
      />

      {/* Overlay: Reset view button */}
      <Html position={[0, 0, 0]} transform={false} center={false} prepend>
        <div style={{ position: 'absolute', top: 10, left: 10, zIndex: 10 }}>
          <button
            type="button"
            onClick={resetView}
            style={{ padding: '6px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #ccc', background: '#fff' }}
          >
            Reset View
          </button>
          <button
            type="button"
            onClick={toggleFreeze}
            style={{ marginLeft: 8, padding: '6px 10px', fontSize: 12, borderRadius: 6, border: '1px solid #ccc', background: frozen ? '#eee' : '#fff' }}
          >
            {frozen ? 'Unfreeze' : 'Freeze'}
          </button>
        </div>
      </Html>

      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.75, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#e5e5e5" />
      </mesh>

      <Suspense fallback={null}>
        {items.length === 0 ? (
          <TransformControls
            mode={mode}
            size={0.9}
            onMouseDown={() => { setIsTransforming(true); console.log('[Gizmo] start'); }}
            onMouseUp={() => { setIsTransforming(false); console.log('[Gizmo] end'); invalidate(); }}
          >
            <mesh geometry={demo} material={demoMat} castShadow position={[0, -0.25, 0]} />
          </TransformControls>
        ) : (
          items.map((item) => {
            const node = <Model key={item.id} url={item.url} type={item.type} />;
            return item.id === selectedId ? (
              <TransformControls
                key={item.id}
                mode={mode}
                size={0.9}
                onMouseDown={() => { setIsTransforming(true); console.log('[Gizmo] start'); }}
                onMouseUp={() => { setIsTransforming(false); console.log('[Gizmo] end'); invalidate(); }}
              >
                {node}
              </TransformControls>
            ) : (
              node
            );
          })
        )}
      </Suspense>
    </>
  );
}

export default function Scene({
  items = [],
  selectedId,
  mode = 'translate',
}: {
  items?: SceneItem[];
  selectedId?: string;
  mode?: TransformMode;
}) {
  return (
    <>
      <Canvas
        shadows
        frameloop="demand"
        dpr={[1, 1.5]}
        camera={{ position: [2, 2, 4], fov: 50, near: 0.1, far: 1000 }}
      >
        <InnerScene items={items} selectedId={selectedId} mode={mode} />
      </Canvas>
    </>
  );
}
