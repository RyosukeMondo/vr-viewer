# VR Viewer – Tasks & Progress

Last updated: 2025-08-23 00:36 (+09:00)

## Objective
Stabilize the React-based WebVR 3D viewer: eliminate camera drift, deliver predictable zoom/pan with tuned damping and distance limits, then re-enable WebXR safely and improve UX step-by-step.

## Current Status
- Stable on load; no camera drift.
- OrbitControls: orbit + pan + zoom with damping and distance clamps.
- Reset/Freeze overlay present. Freeze now only disables controls (no side-effect resets).
- Models are normalized (centered + scaled uniformly) on load.
- Canvas fills the page under the header; no scrollbars.
- WebXR temporarily disabled pending stable reintroduction.

## Files Touched
- `src/components/Scene.tsx`
  - Hard-lock on load until first interaction.
  - Damping tuned; zoom/pan enabled; distance clamped; polar limits set.
  - `toggleFreeze()` no longer re-locks camera.
  - `<Canvas>`: frameloop="demand"; DPR clamped; background set.
  - Reset View and Freeze buttons in overlay.
- `src/components/Model.tsx`
  - `computeCenterAndScale()` and normalization wrapper group.
- `src/App.tsx` / `src/App.css`
  - Full-viewport layout with header; canvas flush to top-left; overflow hidden.
  - Removed Vite template styles; added `.app-root` and `.canvas-wrap`.

## Control Configuration (Scene)
- enableDamping: `true` (≈0.06)
- enableZoom: `true`
- enablePan: `true`
- distance: `minDistance=1`, `maxDistance=20` (adjustable)
- polar limits to avoid flips

## Known Items / Notes
- No drift observed after load and interactions.
- Debug HUD not yet added.
- OBJ+MTL works for basic cases; needs proper typed MTL loader (no conditional hooks).

## Next Tasks (Roadmap)
1. Re-enable WebXR with session-safe camera handling [High]
   - Add `<XR>` and `<VRButton/>`.
   - On XR session start: disable `OrbitControls`, rely on XR pose.
   - On session end: re-enable controls, stable reset.
   - Ensure single camera update path (no conflicts).
2. Loading UX [Medium]
   - Spinner during model load; drag-and-drop polish; error toasts.
3. OBJ+MTL support (safe) [Medium]
   - Introduce `MTLLoader` in a dedicated module; wire without conditional hooks; strong types.
4. Debug HUD + Lint cleanup [Low]
   - Toggle overlay: camera pos, distance, renderer size.
   - Resolve remaining ESLint/TS warnings.

## How to Run
- `npm install`
- `npm run dev`
- Open `http://localhost:5173/`

## Testing Checklist
- Orbit, pan, zoom feel smooth; no drift when idle.
- “Reset View” snaps consistently.
- “Freeze” prevents interaction without altering camera position.
- Canvas fills viewport under header with no scrollbars.

## Change Log (Recent)
- 2025-08-23: Canvas layout flush to page; Freeze side-effect removed; damping zoom/pan retained.
- 2025-08-22: Model normalization; hard lock on load; Reset/Freeze overlay; removed XR for isolation.
