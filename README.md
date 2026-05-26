# HYPERXV1REGIONLOCK

HYPERengineX copy with **Engine 01: Region Lock** — photorealistic Cesium globe, OSINT geocode search, god's-eye fly-to, glowing region boundary, and active lock state.

## Run

```bash
npm install
npm run dev
```

Open the app, enter a region (e.g. `Kutch`), and press **Generate**.

## Engine 01

- `src/engines/regionLock/` — resolve via geocoder (read-only OSINT), camera, boundary, center marker, lock state
- Does not run the full twin/voxel OSINT pipeline on search
