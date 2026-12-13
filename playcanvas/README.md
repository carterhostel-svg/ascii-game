# Harmattan, PlayCanvas engine port

Standalone port of the night ASCII scene to the PlayCanvas engine (v2.24). Open `playcanvas/index.html` (served from the repo root, e.g. GitHub Pages: /playcanvas/).

Rebuild: `cd playcanvas && npm i && npm run build` (outputs `dist/game.js`). Source: `src/main.js`.

Use in the PlayCanvas Editor: create a project, upload `src/main.js` as a script (or import `dist/game.js`), and keep the vendor files from `/vendor`.

Repos: live = Jolt, FastNoiseLite, Recast/Detour, meshoptimizer, Effekseer. Stand-in = Material Maker (procedural stone).
Not used (engine mismatch): Terrain3D, godot_voxel (Godot), ozz-animation, raylib (C/C++).
Untested in a browser as of this commit.
