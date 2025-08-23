import type { SceneItem } from '../components/Scene'

function getBaseAndExt(name: string): { base: string; ext: string } {
  const m = name.match(/^(.*)\.(glb|gltf|obj|mtl)$/i)
  if (!m) return { base: name, ext: '' }
  return { base: m[1], ext: m[2].toLowerCase() }
}

export function groupFilesByBase(files: FileList | File[]): Map<string, File[]> {
  const list = Array.from(files as unknown as File[])
  const byBase = new Map<string, File[]>()
  for (const f of list) {
    const { base } = getBaseAndExt(f.name)
    const arr = byBase.get(base) ?? []
    arr.push(f)
    byBase.set(base, arr)
  }
  return byBase
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`
}

function ensureObjMtlMap(): Map<string, string> {
  if (!window.__OBJ_MTL_MAP__) window.__OBJ_MTL_MAP__ = new Map<string, string>()
  return window.__OBJ_MTL_MAP__!
}

export function buildItemsAndRegisterPairs(groups: Map<string, File[]>) {
  const newItems: SceneItem[] = []
  const pairMap = ensureObjMtlMap()

  for (const [base, files] of groups) {
    const byExt = new Map<string, File>()
    for (const f of files) {
      const { ext } = getBaseAndExt(f.name)
      if (ext) byExt.set(ext, f)
    }

    // Prefer GLB/GLTF when present
    const glb = byExt.get('glb') ?? byExt.get('gltf')
    if (glb) {
      const url = URL.createObjectURL(glb)
      newItems.push({ id: uid(base), url, type: 'glb' })
      continue
    }

    // OBJ (+ optional MTL)
    const obj = byExt.get('obj')
    if (obj) {
      const objUrl = URL.createObjectURL(obj)
      const mtl = byExt.get('mtl')
      if (mtl) {
        const mtlUrl = URL.createObjectURL(mtl)
        pairMap.set(objUrl, mtlUrl)
      }
      newItems.push({ id: uid(base), url: objUrl, type: 'obj' })
      continue
    }
  }

  return { items: newItems }
}
