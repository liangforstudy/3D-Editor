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
`npm install`, then `npm run test:touched` for just what you changed, or `npm test` for everything (about 19 minutes). `npm run test:list` shows the groups and their times. Set `CHROMIUM=/path` to use an installed browser.

## Layout
- `js/engine.js` mesh engine ported from sculpt-phase3g: half-edges, BVH, dyntopo, brushes, undo
- `js/objects.js` the object list and scene undo; `js/model.js`, `js/rig.js`, `js/morph.js` (shapes), `js/overlay.js`, `js/io.js` workspaces and files; `js/main.js` gestures and toolbars
- `js/projects.js` saving, opening and the gallery
- `js/building.js` runs a maths build in a worker (`js/maths-worker.js`), and picks it up again if iOS closed the page
- `js/maths.js` builds maths recipes (see [MATHS.md](MATHS.md)); `js/popin.js` the shapes popping in, `js/grow.js` how they branch from the belly, feet or head, and `js/player.js` playing them; `js/site.js` tells the live app from a test version (`tools/make-copy.mjs`); `js/refs.js` reference images
- `js/finish.js` surfaces: see-through, shiny, metal
- `js/chibi.js` the live chibi twin
- `js/haptics.js` the tick on button taps (iPhone and Android)
- `examples/` sample recipes; `index.json` lists the ones shown in File > Examples (name, recipe, picture), so adding one needs no code
- `tools/` measuring a drawing, building a character from it and scoring the result ([how](tools/README.md))
- `viewer/` the standalone DAE / FBX viewer, unchanged

All geometry edits go through the engine's shared paths (`updateLocal`, `recordBegin/End`, `snapshot/commit`), or normals, picking and undo fall out of sync. All canvas input is routed in `main.js`.

## Paint layers
Texture > Surface sets how see-through, shiny and metallic the active object is (Matte, Glass, Brass, Glossy, or your own mix). It covers the whole object. Double-tap picks through glass, so pick the glass itself from Objects. Solid glass shows it solid while you sculpt. OBJ files can't keep surfaces.

Texture > Layers opens the layer list, top layer first. Tap a layer to paint on it, Hide or Show it, set its opacity, rename, move, merge down, clear or delete it. Eraser takes paint off the active layer (on Base it goes back to clay). Layers are paint on the mesh, so they follow sculpting and modelling even while hidden. Hidden layers are left out of exports; projects and autosave keep every layer.

## Projects and the gallery
Gallery (top left) shows every project as a card, newest edit first. Tap a card to open it; long-press it, or tap ⋯, to rename, duplicate, export or delete. Work saves by itself into the open project, along with its reference images, chibi settings and view. The app reopens your last project.

New project gives the sculpting sphere; File > New project from has the other shapes. File > Open project adds a file as its own card. Import and Build from maths add to the open project.

## Build from maths (for Agents)
File > Build from maths opens a `.json` recipe of shapes and feathers, for example one Claude wrote, and turns it into objects. The format is in [MATHS.md](MATHS.md).

The build runs in the background: a bar at the top shows how far it is, with Cancel, and everything else keeps working. The model joins its own project when you stop touching the screen. iOS pauses the build while the app is out of sight; if it closed the page, the build starts again by itself when you return.

File > Examples has ready-made ones (both macaw mascots, the tree frog, the dalmatian with his mouth closed or open). Each opens as its own project.

## Reference images
Settings > Add reference puts a picture behind the model, square to the current view. Orbit to the front and add the front picture, then orbit to the side and add the side one. Fade, hide or remove them there too. They belong to the project and are saved in its file.

## Bones
Each character has one skeleton and all its parts follow it. Objects shows which objects make up a character, and what the picked one follows: the nearest bones, one joint only, or nothing. In Rig mode, Mirror does the other side as you go. Drag a joint in Pose and the bone above it swings. There is no automatic rigging: a recipe can bring its bones (see MATHS.md), otherwise tap them in. The macaws, the frog and the open-mouth dalmatian come with theirs. Hide joints clears the skeleton away so a pose can be judged.

**Model poses** (in Rig) holds saved poses, and sliders and fixes that change the surface on top of a pose. `+ Slider` makes an expression with a 0 to 100% slider, like a smile or a blink. `+ Fix pose` makes a correction for the way the selected joint is turned now, and it comes in by itself whenever that joint turns that way. Sculpt it with the brushes on the posed model, then tap Done. The model itself never changes, and GLB files carry shapes as morph targets. (The automatic part doesn't travel: in a GLB, a pose fix is a slider to set or drive yourself.)

**Overlay** (in Rig, Settings, and while sculpting a shape) lays another character, gallery project or example over this one, see-through, with an opacity slider and Front and Side views. It is lined up by height and floor. It is only for looking: it is never saved or exported.

## Chibi twin
Settings > Chibi twin stands a big-headed copy beside the model. It is the same mesh drawn through a warp, so every edit, colour and pose shows on it straight away. Edit the original; the twin can't be edited itself. The Head, Body and Neck sliders set its shape (Neck is where the head starts). File > Export chibi GLB saves it as its own model.

## Sculpt the maths
**Maths** (first tab) changes the shapes a character was built from, not the finished skin. **Grab** drags the shapes under your finger; both sides change together, and joints, spots, eyes and glasses come along. **Inflate** makes shapes thicker for as long as you hold, **Clay** lays a new shape along your stroke, **Smooth** softens the joins; Invert turns each around (thinner, carve, sharper). **Handles** changes one shape: white dots move it, teal ones size it, gold turns it, and Numbers has sliders. A rough skin follows, with glass, brass and gloss showing live; **Surface** changes them. **Done** builds the full model in the background. If you had sculpted or painted the old one, it is left alone and the new one becomes its own project. Works on examples and anything made with Build from maths. Code: `js/mathsmode.js` (the mode), `js/warp.js` (what a brush does to the numbers), `js/rough.js` (the quick skin).

## Limits
- Triangles only, about 480,000 for the whole scene
- Paint (and every paint layer) is stored per vertex: no UVs or image textures yet, so sharp detail needs a dense mesh (Add detail)
- Skin weights come from bone distance, so close-together limbs can pull on each other
- Import brings shape and plain colours, not textures or bones
- Mirror works for Clay, Standard, Smooth and paint, not Move or SnakeHook, and uses the centre of the scene, not of the object
- Anything raised above the neck, such as a waving arm, grows with the chibi's head
- Projects are kept in one browser, and Safari can clear them after 7 days without a visit; export a project for a real copy
- Undo is cleared when you open another project
- Move can still crease on big drag-back strokes

## Plans
See [ROADMAP.md](ROADMAP.md). Completed items move to [DONE.md](DONE.md).
