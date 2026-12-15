# APEX RIDGE

A browser-based Three.js racing game with a seven-car garage, three standalone routes, race modes, opponents, touch controls, audio effects and quality settings.

## Run the demo

- **Live preview:** use the Arena preview attached to this workspace.
- **Web build:** serve `game/` from any static HTTP server. For example, from the project root run `python3 -m http.server 8080 --bind 0.0.0.0 --directory game` and open `http://localhost:8080`.
- **Standalone HTML:** open the root `index.html` in a modern browser. It is a self-contained build; WebGL 2 is required.
- **Convenience launcher:** `python3 launcher.py` starts a local server and opens the browser.

Do not open `game/index.html` through `file://`; the web build expects `game/look.js` beside it.

## Rebuild

Requirements: Node.js 20+, npm, Python 3.

```sh
npm ci
npm run build
```

`offline.py` bundles the application sources into `game/index.html` and creates the standalone root `index.html`. All required runtime assets are local; no music with unverified rights is included.

## Source map

- `src/main.js`, `src/layout.html` — startup, UI, scenes and presentation.
- `src/physics.js`, `src/race.js`, `src/pack.js` — vehicle dynamics, race loop and rivals.
- `src/routes.js`, `src/world.js`, `src/land.js`, `src/grove.js`, `src/avenue.js`, `src/surfaces.js` — the three tracks and environment.
- `src/auto.js`, `src/studio.js`, `src/custom.js` — seven vehicle models and garage.
- `src/audio.js`, `src/audioFiles.js`, `game/audio/` — effects and ambience.
- `game/look.js` — prebuilt visual/environment resource required at runtime.
- `Compare.html` — original camera-comparison page retained from the initial Git checkout.

Read `00_START_HERE.md`, `RUN_RU.md`, and `BUILD_STATUS_RU.md` before making deeper changes. Vehicle physics, car tuning, route geometry, handling, and opponent behavior were intentionally left untouched in this UI-focused pass.

## Checks

`npm run build` compiles the demo. The inherited deterministic checks can be run individually, for example `node check-fleet.mjs`, `node check-contact.mjs`, and `node check-career.mjs`. The latest pass summary and unverified items are in `BUILD_STATUS_RU.md`; component simulations are not a substitute for browser, physical-device, or GPU testing.
