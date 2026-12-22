# 3D Editor

Sculpt, model, paint and rig in a browser. Built for iPhone and iPad touch, works on PC. Static files, no build step.

| Gesture | Touch | Mouse |
| --- | --- | --- |
| Use tool | 1 finger on the model | left drag |
| Orbit | 1 finger on empty space, or the Orbit button | right drag |
| Pan / zoom | 2 fingers | middle drag / wheel |

PC keys: `1`-`5` workspaces, `[` `]` size, `Shift` smooth, `Alt` invert, `W` wireframe, `F` reset view, `Ctrl+Z` / `Ctrl+Y`.

## Run
`python3 -m http.server`, then open http://localhost:8000. Publish: repo Settings > Pages > Deploy from a branch > `main` / root.

## Test
`npm install && npm test` (set `CHROMIUM=/path` to use an installed browser).

## Layout
- `js/engine.js` mesh engine ported from sculpt-phase3g: half-edges, BVH, dyntopo, brushes, undo
- `js/objects.js` the object list and scene undo; `js/model.js`, `js/rig.js`, `js/io.js` workspaces and files; `js/main.js` gestures, toolbars, autosave
- `js/maths.js` builds maths recipes (see [MATHS.md](MATHS.md)); `js/popin.js` the shapes popping in; `js/refs.js` reference images
- `js/chibi.js` the live chibi twin
- `js/haptics.js` the tick on button taps (iPhone and Android)
- `examples/` sample recipes
- `viewer/` the standalone DAE / FBX viewer, unchanged

All geometry edits go through the engine's shared paths (`updateLocal`, `recordBegin/End`, `snapshot/commit`), or normals, picking and undo fall out of sync. All canvas input is routed in `main.js`.

## Paint layers
Texture > Layers opens the layer list, top layer first. Tap a layer to paint on it, Hide or Show it, set its opacity, rename, move, merge down, clear or delete it. Eraser takes paint off the active layer (on Base it goes back to clay). Layers are paint on the mesh, so they follow sculpting and modelling even while hidden. Hidden layers are left out of exports; projects and autosave keep every layer.

## Build from maths
File > Build from maths opens a `.json` recipe of shapes and feathers, for example one Claude wrote, and turns it into objects. The format is in [MATHS.md](MATHS.md).

## Reference images
Settings > Add reference puts a picture behind the model, square to the current view. Orbit to the front and add the front picture, then orbit to the side and add the side one. Fade, hide or remove them there too.

## Chibi twin
Settings > Chibi twin stands a big-headed copy beside the model. It is the same mesh drawn through a warp, so every edit, colour and pose shows on it straight away. Edit the original; the twin can't be edited itself. The Head, Body and Neck sliders set its shape (Neck is where the head starts). File > Export chibi GLB saves it as its own model.

## Limits
- Triangles only, about 480,000 for the whole scene
- Paint (and every paint layer) is stored per vertex: no UVs or image textures yet, so sharp detail needs a dense mesh (Add detail)
- Skin weights come from bone distance, so close-together limbs can pull on each other
- Import brings shape and plain colours, not textures or bones
- Mirror works for Clay, Standard, Smooth and paint, not Move or SnakeHook, and uses the centre of the scene, not of the object
- Reference images stay in this browser and are not saved in project files
- Anything raised above the neck, such as a waving arm, grows with the chibi's head
- Autosave is per browser; use Save project for a real copy
- Move can still crease on big drag-back strokes

## Plans
See [ROADMAP.md](ROADMAP.md). Completed items move to [DONE.md](DONE.md).
