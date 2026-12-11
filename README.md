# Harmattan

An original ASCII-rendered game built with Three.js and WebGL.

Play: https://carterhostel-svg.github.io/ascii-game/

Move: drag or WASD. Gust: button or Space. Wake all 5 drums.

Uses [FastNoiseLite](https://github.com/Auburn/FastNoiseLite) for hills and [Jolt Physics](https://github.com/jrouwe/JoltPhysics.js) for crates (licences in vendor/).

## Milestone 3: night look + shades

Palette from the "10 Game Repos" PDF (near-black, violet, cream) and a teal night savanna with lanterns.
Live: Jolt (crates), FastNoiseLite (hills), Recast/Detour crowd (20 shades chase you around walls),
meshoptimizer (simplifies the nav terrain), Effekseer (Laser01 on the E lightning ability).
Stand-ins: procedural stone texture instead of Material Maker exports.
Not usable in a browser build: Terrain3D and godot_voxel (Godot), ozz-animation and raylib (C/C++).
