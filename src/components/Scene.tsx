import { Suspense, useCallback, useEffect, useMemo, useRef, useState, Component, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, TransformControls, useProgress, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import Model from './Model';
import DebugHUD from './DebugHUD';

export type SceneItem = { id: string; url: string; type: 'glb' | 'obj' };
export type TransformMode = 'translate' | 'rotate' | 'scale';
export type SceneAPI = {
  resetView: () => void;
  toggleFreeze: () => void;
  toggleXR: () => Promise<void>;
};

type InnerProps = {
  items: SceneItem[];
  selectedId?: string;
  mode: TransformMode;
  registerApi: (api: SceneAPI | null) => void;
  showDebug?: boolean;
};

// Minimal loading overlay for model fetch/parse
function Loading() {
  // local rotating torus
  const ref = useRef<THREE.Mesh>(null)
  const { progress } = useProgress()
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 2.0
  })
  return (
    <group>
      <mesh ref={ref} position={[0, 0.2, 0]}>
        <torusGeometry args={[0.25, 0.05, 12, 24]} />
        <meshStandardMaterial color="#ffffff" emissive="#999999" />
      </mesh>
      {/* Progress text overlay */}
      <Html center style={{ pointerEvents: 'none' }}>
        <div style={{
          background: 'rgba(0,0,0,0.55)',
          color: '#fff',
          padding: '4px 8px',
          borderRadius: 4,
          border: '1px solid #555',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
          fontSize: 12,
        }}>
          {Math.round(progress)}%
        </div>
      </Html>
    </group>
  );
}

// Simple error boundary to catch model load/render errors
class ErrorBoundary extends Component<{ children: ReactNode; onError?: (e: unknown) => void }, { hasError: boolean }> {
  constructor(props: { children: ReactNode; onError?: (e: unknown) => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError?.(error);
    console.error('[Model] render error:', error);
    // Bubble up to the app for toasts
    try {
      const evt = new CustomEvent('model-error', { detail: { error } });
      window.dispatchEvent(evt);
    } catch { /* noop */ }
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function InnerScene({ items, selectedId, mode, registerApi, showDebug }: InnerProps) {
  const [isTransforming, setIsTransforming] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [isXR, setIsXR] = useState(false);
  const demo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const demoMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4CC9F0' }), []);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, invalidate, gl } = useThree();
  const lockRef = useRef(true);

  // Track XR session start/end
  useEffect(() => {
    const xr = gl.xr as THREE.WebXRManager;
    const onStart = () => {
      setIsXR(true);
      if (controlsRef.current) controlsRef.current.enabled = false;
      console.log('[XR] session start');
      try { window.dispatchEvent(new CustomEvent('xr-session', { detail: { active: true } })); } catch { /* noop */ }
    };
    const onEnd = () => {
      setIsXR(false);
      if (controlsRef.current) controlsRef.current.enabled = !frozen;
      console.log('[XR] session end');
      try { window.dispatchEvent(new CustomEvent('xr-session', { detail: { active: false } })); } catch { /* noop */ }
      invalidate();
    };
    xr.addEventListener('sessionstart', onStart);
    xr.addEventListener('sessionend', onEnd);
    return () => {
      xr.removeEventListener('sessionstart', onStart);
      xr.removeEventListener('sessionend', onEnd);
    };
  }, [gl, invalidate, frozen]);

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

  const resetView = useCallback(() => {
    // Avoid conflicting camera control paths during XR
    if (isXR) {
      console.log('[Action] Reset View ignored during XR session');
      return;
    }
    camera.position.set(2, 2, 4);
    if (controlsRef.current) {
      controlsRef.current.enabled = !frozen;
      controlsRef.current.enableDamping = true;
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      if (typeof controlsRef.current.saveState === 'function') controlsRef.current.saveState();
    }
    console.log('[Action] Reset View');
    invalidate();
  }, [camera, controlsRef, frozen, isXR, invalidate]);

  const toggleFreeze = useCallback(() => {
    const next = !frozen;
    setFrozen(next);
    if (controlsRef.current) controlsRef.current.enabled = !next && !isXR;
    console.log(`[Action] ${next ? 'Freeze' : 'Unfreeze'}`);
    invalidate();
  }, [frozen, isXR, invalidate]);

  // Toggle XR session start/end
  const toggleXR = useCallback(async () => {
    try {
      const xr = gl.xr as THREE.WebXRManager;
      if (!xr) return;
      const current: XRSession | null = typeof xr.getSession === 'function' ? xr.getSession() : null;
      if (current) {
        await current.end();
        return;
      }
      const navXR = (navigator as unknown as { xr?: XRSystem }).xr;
      if (!navXR) {
        try { window.dispatchEvent(new CustomEvent('xr-error', { detail: { message: 'WebXR not available in this browser/context.' } })); } catch { /* noop */ }
        return;
      }
      if (!(await navXR.isSessionSupported('immersive-vr'))) {
        try { window.dispatchEvent(new CustomEvent('xr-error', { detail: { message: 'Immersive VR is not supported on this device/browser.' } })); } catch { /* noop */ }
        return;
      }
      const session = await navXR.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] });
      if (typeof xr.setSession === 'function') {
        await xr.setSession(session);
      } else {
        await session.end();
      }
    } catch (e) {
      console.error('XR error:', e);
      try { window.dispatchEvent(new CustomEvent('xr-error', { detail: { message: 'Failed to start XR session.' } })); } catch { /* noop */ }
    }
  }, [gl]);

  // Expose API to parent
  useEffect(() => {
    registerApi({ resetView, toggleFreeze, toggleXR });
    return () => registerApi(null);
  }, [registerApi, resetView, toggleFreeze, toggleXR]);

  // Hard lock camera/target until first interaction to eliminate any external drift
  useFrame(() => {
    if (lockRef.current && !isTransforming && !isXR) {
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

      {/* Camera controls (disabled while transforming or XR) */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!isTransforming && !isXR && !frozen}
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.9}
        zoomSpeed={1.0}
        panSpeed={0.9}
        autoRotate={false}
        enableZoom
        enablePan
        minDistance={1}
        maxDistance={20}
        minPolarAngle={0.01}
        maxPolarAngle={Math.PI - 0.01}
        target={[0, 0, 0]}
        onStart={() => { lockRef.current = false; console.log('[Controls] start'); }}
        onEnd={() => { console.log('[Controls] end'); }}
        onChange={() => { invalidate(); }}
      />

      {/* UI overlay removed; controls exposed via SceneAPI */}

      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.75, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#e5e5e5" />
      </mesh>

      <Suspense fallback={<Loading />}>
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
            const node = (
              <ErrorBoundary key={item.id}>
                <Model url={item.url} type={item.type} />
              </ErrorBoundary>
            );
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

      {showDebug && <DebugHUD />}
    </>
  );
}

export default function Scene({
  items = [],
  selectedId,
  mode = 'translate',
  onRegisterApi,
  showDebug = false,
}: {
  items?: SceneItem[];
  selectedId?: string;
  mode?: TransformMode;
  onRegisterApi?: (api: SceneAPI | null) => void;
  showDebug?: boolean;
}) {
  return (
    <>
      <Canvas
        shadows
        frameloop="demand"
        dpr={[1, 1.5]}
        style={{ background: '#2b2b2b' }}
        camera={{ position: [2, 2, 4], fov: 50, near: 0.1, far: 1000 }}
        onCreated={({ gl }) => {
          // Allow XR on the renderer; session is started via the overlay button in InnerScene
          gl.xr.enabled = true;
        }}
      >
        <InnerScene
          items={items}
          selectedId={selectedId}
          mode={mode}
          registerApi={(api) => {
            if (typeof onRegisterApi === 'function') onRegisterApi(api);
          }}
          showDebug={showDebug}
        />
      </Canvas>
    </>
  );
}
