import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useLoader } from '@react-three/fiber';
import { OBJLoader } from 'three-stdlib';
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
  return (
    <group position={[-center.x, -center.y, -center.z]} scale={[scale, scale, scale]}>
      <primitive object={scene} />
    </group>
  );
}

function OBJModel({ url }: { url: string }) {
  // Load OBJ without MTL for now (simple shading). GLB is recommended for full materials.
  const object = useLoader(OBJLoader, url) as THREE.Group;
  const scene = useMemo(() => applyShadows(object.clone()), [object]);
  const { center, scale } = useMemo(() => computeCenterAndScale(scene), [scene]);
  return (
    <group position={[-center.x, -center.y, -center.z]} scale={[scale, scale, scale]}>
      <primitive object={scene} />
    </group>
  );
}

export default function Model({ url, type }: ModelProps) {
  return type === 'glb' ? <GLBModel url={url} /> : <OBJModel url={url} />;
}
