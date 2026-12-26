# 3D Editor guide

Everything about the 3D Editor that is not on the [front page](../README.md): how to use it, what every part of the app does, its limits and what is coming next.

**Contents:** [Getting started](#getting-started) · [Workspaces](#workspaces) · [Objects](#objects) · [Paint and surfaces](#paint-and-surfaces) · [Projects and the gallery](#projects-and-the-gallery) · [The File menu](#the-file-menu) · [Build from maths](#build-from-maths) · [Reference images](#reference-images) · [Bones and poses](#bones-and-poses) · [Chibi twin](#chibi-twin) · [Test versions](#test-versions) · [Limits](#limits) · [Roadmap](#roadmap)

## Getting started

1. Open **[liangforstudy.github.io/3D-Editor](https://liangforstudy.github.io/3D-Editor/)**.
2. On iPhone or iPad, tap **Share › Add to Home Screen**. It then opens full screen, like an app.
3. You start with a sphere ready to sculpt. Or open **File › Examples** and pick a character to look at or pose.

### Gestures

| To | Touch | Mouse |
| --- | --- | --- |
| Use the tool | 1 finger on the model | left drag |
| Orbit | 1 finger on empty space, or hold the **Orbit** button | right drag |
| Pan and zoom | 2 fingers | middle drag, wheel |
| Choose an object | double-tap it | double-click |

### PC keys
`1` to `5` switch workspaces · `[` `]` brush size · hold `Shift` to smooth · hold `Alt` to invert · `W` wireframe · `F` reset the view · `Ctrl+Z` undo · `Ctrl+Y` redo

### The screen
- **Top left:** **Gallery**, **File** and **Objects**.
- **Top right:** **Undo** and **Redo**.
- **Bottom:** the tools for the current workspace, and the workspace tabs under them.
- Buttons tick (a small buzz) when tapped, on iPhone and Android.

## Workspaces

The tabs along the bottom. Each one has its own row of tools.

### Sculpt
Push and pull the surface like clay.
- **Clay**, **Standard**: build up or carve
- **Smooth**: even out bumps
- **Move**: drag a whole area
- **Move Topo**: drag only the connected surface under your finger
- **SnakeHook**: pull out long shapes such as horns, tails and fingers
- **Invert** turns building into carving. **Mirror** does the other side as you go (not for Move, Move Topo or SnakeHook).
- **Add detail** adds triangles where you sculpt, so fine shapes stay sharp.
- **Solid glass** shows see-through objects as solid while you work.

### Model
Edit with faces, like a classic 3D modeller.
- **Select** and **Unselect** faces, then **Extrude**, **Inset**, **Move**, **Rotate** or **Scale** them. **Free**, **X**, **Y** and **Z** lock the direction.
- **Whole side** selects a whole connected side at once. **Grow** and **Shrink** widen or narrow the selection.
- **Subdivide**, **Delete faces**, **Delete object**, **Mirror X**
- **+ Cube**, **+ Sphere**, **+ Cylinder**, **+ Cone**, **+ Torus** add a new object.

### Texture
Paint colour onto the model.
- Colour swatches, or pick your own. **Pick colour** takes a colour from the model.
- **Layers** and **Surface**: see [Paint and surfaces](#paint-and-surfaces).
- **Eraser** takes paint off the active layer.
- **Fill layer** fills the active layer with the current colour. **Project photo** paints a photo onto the model from the current view.
- **Mirror** and **Add detail** work as in Sculpt.

### Rig
Bones, poses and expressions. See [Bones and poses](#bones-and-poses).

### Settings
- **Solid**, **Edges** or **Wire**: how the model is drawn. **Floor grid**, **Solid glass**
- **Pop-in**: plays a recipe's shapes popping in again (see [the pop-in player](#the-pop-in-player))
- **Chibi twin**, **Overlay**, **Front view**, **Side view**
- **Add reference** and the other reference buttons (see [Reference images](#reference-images))

## Objects

A project can hold many objects (a body, eyes, glasses, a tail), each one separate and editable.

- **Objects** (top left) lists them. Add a shape, import a model, rename, duplicate or delete.
- Tap an object in the list, or double-tap it on the model, to edit it. The others dim and can't be changed by accident.
- The list also shows which character each object belongs to and what it follows when posed (see [Bones and poses](#bones-and-poses)).
- Multi-part GLB files come in as separate objects.

## Paint and surfaces

### Layers
**Texture › Layers** opens the layer list, top layer first.
- Tap a layer to paint on it. **Hide** or **Show** it, set its opacity, rename, move, merge down, clear or delete it. **+ Layer** adds one.
- **Eraser** takes paint off the active layer. On **Base**, it goes back to clay.
- Layers are paint on the mesh, so they follow sculpting and modelling even while hidden.
- Hidden layers are left out of exports. Projects and autosave keep every layer.

### Surface
**Texture › Surface** sets how see-through, shiny and metallic the active object is.
- Presets: **Matte**, **Glass**, **Brass**, **Glossy**, or your own mix with the **Opacity**, **Shine** and **Metal** sliders.
- It covers the whole object (the dolphin's belly is its own glass object).
- Double-tap picks through glass. To pick the glass itself, use **Objects**.
- OBJ files can't keep surfaces. GLB files and projects do.

## Projects and the gallery

- **Gallery** (top left) shows every project as a card, newest edit first. Tap a card to open it. Long-press it, or tap **⋯**, to **Rename**, **Duplicate**, **Export project** or **Delete**.
- Work saves by itself into the open project, at the first pause (under a second). Reference images, chibi settings and the view are saved with it.
- The app reopens your last project.
- A new project gives the sculpting sphere. **File › New project from** has the other shapes.

> [!WARNING]
> Projects live in this one browser. Safari can clear them after 7 days without a visit. **Export project** now and then for a real copy you can keep.

## The File menu

- **New project from:** start from another shape
- **Examples:** ready-made characters (the macaws, the tree frog, the dalmatians, the dolphin, the cats, the snow leopard). Each character has its own folder: tap it to see its versions, with the latest at the top. Each version opens as its own project
- **Bring in:** **Import model** (GLB, FBX, DAE, OBJ) and **Build from maths** add to the open project. **Open project** adds a project file as its own gallery card
- **Take out:** **Save project**, **Export GLB**, **Export chibi GLB**, **Export OBJ**
- **Clear:** **Delete everything** in the open project (Undo brings it back)

## Build from maths

**File › Build from maths** opens a `.json` recipe of shapes, feathers, paint and bones, for example one an AI wrote, and turns it into objects. The format is in [MATHS.md](../MATHS.md).

- The build runs in the background. A bar at the top shows how far it is, with **Cancel**, and everything else keeps working.
- The finished model joins its own project when you stop touching the screen.
- iOS pauses the build while the app is out of sight. If iOS closed the page, the build starts again by itself when you come back.

### The pop-in player
When a recipe builds, its shapes pop in one by one (tap to skip). **Settings › Pop-in** plays it again:
- **Play**, a scrub bar, **‹ Shape** and **Shape ›** to step one shape at a time, the length, and **Loop**
- A blend into the finished model at the end
- **Bottom**, **Belly**, **Head** or **Original**: where the shapes start growing from. It is kept with each character.

## Sculpt the maths
**Maths** (first tab) changes the shapes a character was built from, not the finished skin. **Grab** drags the shapes under your finger; both sides change together, and joints, spots, eyes and glasses come along. **Inflate** makes shapes thicker for as long as you hold, **Clay** lays a new shape along your stroke, **Smooth** softens the joins; Invert turns each around (thinner, carve, sharper). **Handles** changes one shape: white dots move it, teal ones size it, gold turns it, and Numbers has sliders. A rough skin follows, with glass, brass and gloss showing live; **Surface** changes them. **Done** builds the full model in the background. If you had sculpted or painted the old one, it is left alone and the new one becomes its own project. Works on examples and anything made with Build from maths.

### What shows
On the right edge in Maths, whichever tool you use:
- **Shapes** and **Skin**: drag to set how strongly each shows. Tap one to hide it and see the other in full; tap it again to get both back as they were. Area always shows only the skin.
- **Front** and **Side** turn to those views.

**Start over** and **Export JSON** are under **More**, at the end of the tool row.

### Painting an area
**Area** (in Maths) changes only the spot you paint, without touching the shapes under it.
1. Tap **Area** and brush over the skin. Pink shows how strong the area is there; **Strength** sets how much each stroke adds, **Eraser** (in the panel) rubs it out.
2. Slide **Amount**: right swells the area out, left sinks it in. **Soft edge** sets how gently it blends into the rest.
3. **Flip area** keeps the painted spot as it is and changes the rest of that part. **Extrude** pushes everything one way, like a raised block, instead of out all round.

**Add parts** lets nearby body parts grow and shrink with the area: turn it on, tap the parts (they turn teal; tap again to leave one out), then turn it off. Added parts change wherever the paint reaches them, and you can paint further onto them. Rings and other thin parts follow the skin they lie on. **Flip area** then counts all of them.

Painting on a part that isn't in the area starts another area. **New area**, **Next area** and **Delete area**, under the sliders, manage them. Both sides change together, and Export JSON includes the areas.

## Reference images

**Settings › Add reference** puts a picture behind the model, square to the current view.
1. Tap **Front view**, then **Add reference** and pick the front drawing.
2. Tap **Side view**, then add the side drawing.
3. **Fade** changes how strong they look, **References** hides or shows them, **Pick reference** chooses one to delete.

They belong to the project and are saved in its file.

## Bones and poses

Each character has one skeleton, and all its parts follow it. There is no automatic rigging: a recipe can bring its bones, otherwise you tap them in. The macaws, the frog, the dolphin and the rigged dalmatians come with theirs.

- **Add joint**, **Move joint**, **Name joint**, **Copy to other side**, **Delete joint**
- **Pose**: drag a joint and the bone above it swings. **Twist** turns a bone on its own length.
- **Mirror** does the other side as you go. **Reset pose** puts him back in the pose he was built in, along with any sliders his saved poses use. **T-pose**, the first button in **Model poses**, is the same thing.
- **Hide joints** clears the skeleton away so a pose can be judged.
- In **Objects**, each part follows the nearest bones, one joint only, or nothing.

### Model poses
**Rig › Model poses** holds:
- **Saved poses:** buttons that set every joint and slider at once, as one undo step. **+ Save pose** keeps the current one. Try **All fours**, **Real dog** or **Puppy sit** on *Dalmatian, dog body*.
- **+ Slider:** an expression or body change with a 0 to 100% slider, like a smile, a blink or the dalmatian's **Dog body**. Sculpt it with the brushes on the posed model, then tap **Done**.
- **+ Fix pose:** a correction for the way the selected joint is turned now. It comes in by itself whenever that joint turns that way.

The model itself never changes. GLB files carry sliders as morph targets (a pose fix becomes a plain slider there).

### Overlay
**Overlay** (in Rig, Settings, and while sculpting a slider) lays another character, gallery project or example over this one, see-through, with an opacity slider and **Front** and **Side** views. It is lined up by height and floor. It is only for looking: never saved or exported.

## Chibi twin

**Settings › Chibi twin** stands a big-headed copy beside the model. It is the same mesh drawn through a warp, so every edit, colour and pose shows on it straight away.
- Edit the original. The twin can't be edited itself.
- **Head**, **Body** and **Neck** sliders set its shape (**Neck** is where the head starts).
- **File › Export chibi GLB** saves it as its own model.

## Test versions

Unfinished features can be tried without touching the live app. Each test version has its own address and its own gallery, and only reads your real one:

| Address | Trying out |
| --- | --- |
| [/recording/](https://liangforstudy.github.io/3D-Editor/recording/) | stroke recording and replay |
| [/maths/](https://liangforstudy.github.io/3D-Editor/maths/) | sculpting the maths itself |
| [/play/](https://liangforstudy.github.io/3D-Editor/play/) | the animation player |
| [/dalmatian/](https://liangforstudy.github.io/3D-Editor/dalmatian/) | the dalmatian's dog body |
| [/growing-spots/](https://liangforstudy.github.io/3D-Editor/growing-spots/) | spots that grow in as he bends |

Each one's README says which branch it was made from.

## Limits

- Triangles only, about 480,000 for the whole scene
- Paint is stored per point of the mesh, not in an image yet, so sharp detail needs a dense mesh (**Add detail**)
- Skin weights come from distance to the bones, so limbs close together can pull on each other
- Importing brings shape and plain colours, not textures or bones
- **Mirror** uses the centre of the scene, not of the object
- Anything raised above the neck, such as a waving arm, grows with the chibi's head
- Undo is cleared when you open another project
- **Move** can still crease on big drag-back strokes

## Roadmap

The full checklist is in [ROADMAP.md](../ROADMAP.md), and finished items move to [DONE.md](../DONE.md). In short, in suggested order:

1. **Objects and Melt:** easier hidden objects, families of objects, and Melt to blend separate parts into one skin
2. **Image textures:** UV unwrap and painting into images
3. **Rigging:** weight painting, joint limits, fingers
4. **Animation:** a touch timeline with keyframes, and the dalmatian walking on all fours
5. **Sculpting:** masking, more brushes, mirror for every brush
6. **Files:** save to GitHub, STL export for 3D printing
7. **Growing body parts** for Mixmo and the realistic horse
8. **Stroke recording:** rewind and replay a sculpt like a video, then export it
9. **Textures:** bake paint for game engines, layer blend modes
10. **References and maths:** crop a reference sheet, edit a recipe in the app
11. **Video editing**

Coming soon outside that list: characters merging into one (like a two-headed creature), and face rigging for every character.
