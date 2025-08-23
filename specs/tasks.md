# VR Viewer – Tasks & Progress

Last updated: 2025-08-23 09:20 (+09:00)

## Objective
Stabilize the React-based WebVR 3D viewer: eliminate camera drift, deliver predictable zoom/pan with tuned damping and distance limits, then re-enable WebXR safely and improve UX step-by-step.

## Current Status
- Stable on load; no camera drift.
- OrbitControls: orbit + pan + zoom with damping and distance clamps; XR-aware enable/disable.
- Controls moved out of canvas: header buttons for Reset View, Freeze/Unfreeze, Enter/Exit VR.
- WebXR re-enabled using Three.js `WebXRManager` with session start/end handling; OrbitControls disabled during XR.
- Loading UX: Suspense spinner during model load, drag-and-drop with visual highlight, error toasts on failures.
 - Debug HUD overlay (FPS, camera, distance, size) with toggle.
- Models are normalized (centered + scaled uniformly) on load.
- Canvas fills the page under the header; no scrollbars.

## Files Touched
- `src/components/Scene.tsx`
  - Hard-lock on load until first interaction.
  - Damping tuned; zoom/pan enabled; distance clamped; polar limits set.
  - Freeze only disables controls (no side-effect resets).
  - `<Canvas>`: frameloop="demand"; DPR clamped; background set.
  - WebXR re-enabled via `gl.xr`; OrbitControls disabled during XR; session listeners.
  - Exposed `SceneAPI` to parent: `resetView()`, `toggleFreeze()`, `toggleXR()`.
  - Loading spinner (`Suspense` fallback) and error boundary emitting `model-error` events.
- `src/components/Model.tsx`
  - `computeCenterAndScale()` and normalization wrapper group.
  - GLB via `useGLTF`; OBJ via `OBJLoader` (MTL pending).
- `src/App.tsx` / `src/App.css`
  - Full-viewport layout with header; canvas flush to top-left; overflow hidden.
  - Header buttons for Reset/Freeze/Enter VR wired to `SceneAPI`.
  - Drag-and-drop with dashed highlight; toast notifications for errors.

## Control Configuration (Scene)
- enableDamping: `true` (≈0.06)
- enableZoom: `true`
- enablePan: `true`
- distance: `minDistance=1`, `maxDistance=20` (adjustable)
- polar limits to avoid flips

## Known Items / Notes
- No drift observed after load and interactions.
- XR basic flow works; broader device/browser testing pending.
- Debug HUD added; anchored bottom-right.
- OBJ+MTL support implemented using `MTLLoader` with a safe empty MTL fallback to avoid conditional hooks; blob URL pairing via `window.__OBJ_MTL_MAP__`.
- Minor lint warnings may remain; handlers largely stabilized with `useCallback`.

## Next Tasks (Roadmap)
1. Lint cleanup [Medium]
   - Resolve remaining ESLint/TS warnings.
2. Loading UX iteration [Low]
   - Optional: progress indication if available; success toasts; drag-hover copy.

## How to Run
- `npm install`
- `npm run dev`
- Open `http://localhost:5173/`

## Testing Checklist
- Orbit, pan, zoom feel smooth; no drift when idle.
- “Reset View” snaps consistently.
- “Freeze” prevents interaction without altering camera position.
- Canvas fills viewport under header with no scrollbars.
- Drag-and-drop loads files; dashed highlight appears while hovering.
- XR: Enter VR disables OrbitControls; Exit VR re-enables and returns to stable controls.
- Header buttons operate correctly in both XR and non-XR states.

## Change Log (Recent)
- 2025-08-23 09:20: Added Debug HUD overlay; XR state/event-driven UI sync and error toasts.
- 2025-08-23 09:06: Implemented OBJ+MTL support via `MTLLoader` with safe fallback; paired blob URLs using `__OBJ_MTL_MAP__`.
- 2025-08-23 09:04: WebXR re-enabled with session listeners; controls moved to header; loading spinner + DnD + error toasts.
- 2025-08-23: Canvas layout flush to page; Freeze side-effect removed; damping zoom/pan retained.
- 2025-08-22: Model normalization; hard lock on load; Reset/Freeze overlay; removed XR for isolation.
