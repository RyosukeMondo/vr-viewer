import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useLoader } from '@react-three/fiber';
import { OBJLoader, MTLLoader } from 'three-stdlib';
import * as THREE from 'three';

export type ModelProps = {
  url: string;
  type: 'glb' | 'obj';
};

function applyShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ('isMesh' in child && (child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  return obj;
}

function computeCenterAndScale(obj: THREE.Object3D, targetSize = 1.5) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z, 1e-6);
  const scale = targetSize / maxDim;
  return { center, scale };
}

function GLBModel({ url }: { url: string }) {
  const gltf = useGLTF(url);
  const scene = useMemo(() => applyShadows(gltf.scene.clone()), [gltf]);
  const { center, scale } = useMemo(() => computeCenterAndScale(scene), [scene]);
  useEffect(() => {
    try { window.dispatchEvent(new CustomEvent('model-loaded', { detail: { type: 'glb', url } })); } catch { /* noop */ }
  }, [scene, url]);
  return (
    <group position={[-center.x, -center.y, -center.z]} scale={[scale, scale, scale]}>
      <primitive object={scene} />
    </group>
  );
}

type MaterialCreatorLike = { preload?: () => void };

function OBJModel({ url }: { url: string }) {
  // Resolve paired MTL url from the global map (set in App when loading blobs).
  // Minimal valid MTL content to keep the loader happy when no .mtl is present
  const emptyMtlUrl = useMemo(() => 'data:text/plain,newmtl%20default', []);
  const mtlUrl = useMemo(() => {
    try {
      // Access the out-of-band mapping created on load for blob URLs
      const map: Map<string, string> | undefined = (window as unknown as { __OBJ_MTL_MAP__?: Map<string, string> }).__OBJ_MTL_MAP__;
      return map?.get(url) ?? emptyMtlUrl;
    } catch {
      return emptyMtlUrl;
    }
  }, [url, emptyMtlUrl]);

  // Load materials first and preload them
  const materials = useLoader(MTLLoader, mtlUrl) as unknown as MaterialCreatorLike;
  useEffect(() => { materials?.preload?.(); }, [materials]);

  // Load OBJ and attach materials via loader extension
  const object = useLoader(OBJLoader, url, (loader) => {
    try {
      const ldr = loader as unknown as { setMaterials?: (m: unknown) => void };
      ldr.setMaterials?.(materials);
    } catch {
      // proceed without materials
    }
  }) as THREE.Group;
  const scene = useMemo(() => applyShadows(object.clone()), [object]);
  const { center, scale } = useMemo(() => computeCenterAndScale(scene), [scene]);
  useEffect(() => {
    try { window.dispatchEvent(new CustomEvent('model-loaded', { detail: { type: 'obj', url } })); } catch { /* noop */ }
  }, [scene, url]);
  return (
    <group position={[-center.x, -center.y, -center.z]} scale={[scale, scale, scale]}>
      <primitive object={scene} />
    </group>
  );
}

export default function Model({ url, type }: ModelProps) {
  return type === 'glb' ? <GLBModel url={url} /> : <OBJModel url={url} />;
}
