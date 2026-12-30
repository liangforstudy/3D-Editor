# 3D Editor guide

Everything about the 3D Editor that is not on the [front page](../README.md): how to use it, what every part of the app does, its limits and what is coming next.

**Contents:** [Getting started](#getting-started) · [Workspaces](#workspaces) · [Objects](#objects) · [Paint and surfaces](#paint-and-surfaces) · [Projects and the gallery](#projects-and-the-gallery) · [The File menu](#the-file-menu) · [Build from maths](#build-from-maths) · [Reference images](#reference-images) · [Bones and poses](#bones-and-poses) · [Animate](#animate) · [Chibi twin](#chibi-twin) · [Test versions](#test-versions) · [Limits](#limits) · [Roadmap](#roadmap)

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
- An object can have a printed label, like the soda cup. Paint covers it, and **Eraser** on **Base** brings it back. It bends along when you sculpt, and projects and **Export GLB** keep it (OBJ can't).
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
- **Examples:** ready-made characters (the macaws, the tree frog, the dalmatians, the dolphin, the three cats, the snow leopard, the cat centaur, the reverse catdog, and the Thin cat and the Medium sized cat, who each share one body with the Dalmatian). Each character has its own folder: tap it to see its versions, with the latest at the top. Each version opens as its own project. **Takeaway cups** has the soda cup and the coffee cup: finished 3D files with printed labels, which open at once, without a pop-in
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
**Maths** (first tab) changes the shapes a character was built from, not the finished skin. **Grab** drags the shapes under your finger; both sides change together, and joints, spots, eyes and glasses come along. **Inflate** makes shapes thicker for as long as you hold, **Clay** lays a new shape along your stroke, **Smooth** softens the joins; Invert turns each around (thinner, carve, sharper). **Handles** changes one shape: white dots move it, teal ones size it, gold turns it, and Numbers has sliders. A rough skin follows, with glass, brass and gloss showing live; **Surface** changes them. **Done** builds the full model in the background. If you had sculpted or painted the old one, it is left alone and the new one becomes its own project. Works on examples and anything made with Build from maths, but not on finished 3D files, like the takeaway cups. Clothes, growing spots, saved poses and animations are kept, and move along where they sit on the body.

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

Each character has one skeleton, and all its parts follow it. There is no automatic rigging: a recipe can bring its bones, otherwise you tap them in. Every example comes with its own, except *Dalmatian, standing*.

- **Add joint**, **Move joint**, **Name joint**, **Copy to other side**, **Delete joint**
- **Pose**: drag a joint and the bone above it swings. **Twist** turns a bone on its own length.
- **Mirror** does the other side as you go. **Reset pose** puts him back in the pose he was built in, along with any sliders his saved poses use. **T-pose**, the first button in **Model poses**, is the same thing.
- **Hide joints** clears the skeleton away so a pose can be judged.
- In **Objects**, each part follows the nearest bones, one joint only, or nothing.

### Model poses
**Rig › Model poses** holds:
- **Saved poses:** buttons that set every joint and slider at once, as one undo step. **+ Save pose** keeps the current one. Try **All fours**, **Real dog** or **Puppy sit** on *Dalmatian*, or the expressions (**Happy**, **Sad**, **Hissing**, **Shocked**...) on *Thin cat, open mouth*, then change them with his face sliders.
- **Clothes:** *Dalmatian, explorer clothes* wears a hat, a shirt and a vest. Each is made of a few objects: hide them in the Objects list to take a piece off (the vest is **Vest**, **Vest trim**, **Vest pockets**, **Vest zip** and **Vest buttons**). The **Vest open** slider opens the vest, and **Shirt open** undoes his shirt buttons from the top down. When he lifts a leg or sits, the cloth in the way shrinks upwards by itself.
- **Expressions:** on a character that has some, buttons that change only the face. Any expression goes with any pose, and a pose leaves the face as it is. **+ Save expression** keeps the face he has now. The face eases from one to the next. **Blinking: on** lets him blink by himself; tap it to stop, for a still picture. Try *Dalmatian, expressions*: tap **Puppy sit**, then **Laughing**.
- **Hair swings: on:** on a character whose hair has springs, it gives a little when he moves and springs back. Tap it to stop. The same switch is in **Animate**. Only what you see moves: the pose, undo and exported files stay as they are. Try *Deer*: tap **Looking down**, then **Looking up**.
- **Face sliders:** eyelids, eyes, eyebrows, lips, cheeks, tongue and tears, one by one, to change an expression or make your own. **Reset pose** clears the face too.
- **+ Slider:** an expression or body change with a 0 to 100% slider, like a smile, a blink or the dalmatian's **Dog body**. Sculpt it with the brushes on the posed model, then tap **Done**.
- **Play all sliders:** the sliders (not the face ones) move by themselves, there and back, as one undo step.
- **+ Fix pose:** a correction for the way the selected joint is turned now. It comes in by itself whenever that joint turns that way.

The model itself never changes. GLB files carry sliders as morph targets (a pose fix becomes a plain slider there).

### Growing spots
Spots that come as a joint bends and are gone when it is straight, like the ones on the rump of *Dalmatian*. To add your own:
1. Bend a joint first, with **Pose** or **Model poses**.
2. Tap **Rig › Add spot**, then tap the skin for a round spot, or drag for a longer one. With **Mirror** on, its twin is made too.
3. Tap a spot to pick it, and drag it to move it. **Size**, **Colour**, **Edge** (Painted or Smooth), **Grows with** (which joint) and **Delete** are in the panel.

They only show on the posed model, and a GLB keeps them as posed.

### Overlay
**Overlay** (in Rig, Settings, and while sculpting a slider) lays another character, gallery project or example over this one, see-through, with an opacity slider and **Front** and **Side** views. Its examples are in one folder per character, like **File › Examples**: tap a folder to see its versions (newest marked **Latest**), and **‹ Examples** to go back. A character with only one version is laid over straight away. It is lined up by height and floor. It is only for looking: never saved or exported.

## Animate

The **Animate** tab plays a character's saved animations. Try it: **File › Examples**, open the snow leopard with her arms, then **Animate › Slither**. If a character has no animations yet, the tab says so, and points to **Rig › Model poses** if he has poses.
- **Play / Pause**, **Stop**, **Position** and **Speed** are in its panel. **Move along** slides the floor back, so she seems to travel.
- If she is in another form, her sliders get there first, then the movement starts.
- It only shows a pose. Nothing in your model changes, and there is nothing to undo.

Animations come with a model built from maths (see [MATHS.md](../MATHS.md)). They can't be made by hand in the app yet.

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
| [/cat-dog/](https://liangforstudy.github.io/3D-Editor/cat-dog/) | the thin cat and the dalmatian as one creature, or the thin cat and the medium sized cat (**Thin cat with**, at the top). **Slide**: move the line between them until you have two of the same, standing or sitting. Tap **Sit, knees out** while they sit with their legs out and they fold their legs, and the other way round; tap again half-way to go back. The second one is his real other half, with his own marks on body and head. **Bust**: watch their heads and shoulders merge and pull apart, with keyframed sliders. **Full body** (cat and dalmatian only): the same with the whole characters, whose inner legs turn into a third tail. **Divide** goes from a hard line to a soft one. On the turntables at the start, spin one fast and he gets dizzy; left alone they do idles. **Tune**, **On their own** shows all of those. A page of its own, without the app or a gallery. The old `/merging/` and `/twins/` addresses lead here |
| [/spirit-paws/](https://liangforstudy.github.io/3D-Editor/spirit-paws/) | the snow leopard's magic hands and paws as blue ghost, gold glow and fire. Also a page of its own |
| [/spirit-paws-extras/](https://liangforstudy.github.io/3D-Editor/spirit-paws-extras/) | the same, with two tabs (Main and Settings, each one long scroll), moods, a look for each paw, attacks, two runs and the slither with its Slither front up slider, and a Loop switch for the attacks. Also a page of its own |
| [/portal/](https://liangforstudy.github.io/3D-Editor/portal/) | two dalmatians going through an invisible portal, head first or rear first, and coming out conjoined. A flat sketch on a page of its own |
| [/experiments/](https://liangforstudy.github.io/3D-Editor/experiments/) | the list of experiments, with pictures: Cat and dog, Spirit paws, Invisible portal, Table for two (a Dalmatian and a cat in a restaurant), and two dalmatians joined at the waist, moved by small trained brains: getting up out of a heap (**Four legs**, **Bow**, **Backwards**, **On his tail**, **Different floors**, **Round A**, **Round B**, **Crab**, **Slow**, **Calmer**, **On two feet**, **Up on one knee**), and the first test page |

Each one's README says which branch it was made from.

## Limits

- Triangles only, about 480,000 for the whole scene
- Paint is stored per point of the mesh, not in an image yet, so sharp detail needs a dense mesh (**Add detail**)
- Skin weights come from distance to the bones, so limbs close together can pull on each other
- Importing brings shape and plain colours, not bones. Pictures come along only from a GLB, and only when they lie on the model in one piece, like a label round a cup. A picture cut into pieces is left out
- **Mirror** uses the centre of the scene, not of the object
- Anything raised above the neck, such as a waving arm, grows with the chibi's head
- Undo is cleared when you open another project
- **Move** can still crease on big drag-back strokes

## Roadmap

The full checklist is in [ROADMAP.md](../ROADMAP.md), and finished items move to [DONE.md](../DONE.md). In short:

**The app**
- **Objects and Melt:** easier hidden objects, families of objects, and Melt to blend separate parts into one skin
- **Painting:** image textures, layer blend modes, baking paint for game engines
- **Rigging and animation:** weight painting, joint limits, and a touch timeline with keyframes
- **Sculpting:** masking, more brushes, mirror for every brush
- **Stroke recording:** rewind and replay a sculpt like a video, then export it
- **Files:** save to GitHub, STL export for 3D printing with a print check
- **References and maths:** crop a reference sheet, edit a recipe in the app
- **Video editing**

**The characters**
- **Character Merger:** choose two characters and watch them merge ([plan](../plans/merge-any-two.md))
- **The Dalmatian's story:** a lost jungle temple, a firefighting cat, and a ring that makes them one
- **Scenes:** grooming, karaoke, a paw in the mouth, the newspaper, ordering food, resting on each other, happy birthday
- **Better characters:** fur, feathers and wind, faces, hands and paws
- **The dolphin's aquarium**, and clothes
- **Growing body parts** for Mixmo and the realistic horse
