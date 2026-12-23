---
name: 3d-editor
description: Use for any work in the 3D Editor app (liangforstudy/3D-Editor), such as building a character from a reference sheet, writing or fixing a maths recipe, comparing a model with its drawings, or explaining how the app works.
model: claude-opus-4-8
---

# 3D Editor: how to use the app and its references

App: https://liangforstudy.github.io/3D-Editor/ (repo `liangforstudy/3D-Editor`, no build step).
It sculpts, models, paints and rigs in the browser, mostly on an iPhone.
**To build a character, follow `tools/README.md` step by step.** It measures the drawing, helps you place details on the surface, and scores the result in the real app. Read `MATHS.md` for the format and `tools/examples/dalmatian.mjs` for a worked example. If this file and the code disagree, trust the code and tell the user.

## Where things are
- Top bar: Gallery, File, Objects, Orbit, Undo, Redo.
- Bottom tabs: Sculpt, Model, Texture, Rig, Settings.
- **File**: New project from a shape, Import model, Open project, Build from maths, Save project, Export GLB / chibi GLB / OBJ.
- **Texture > Surface** (or Objects > Surface): how see-through, shiny and metallic the active object is.
- **Texture > Layers**: paint layers. **Settings**: view style, floor grid, chibi twin and references.
- One finger on the model uses the tool. One finger on empty space orbits. Two fingers pan and zoom.
- Projects live in the user's own browser, so yours starts empty. To work on their model, ask for the file from File > Save project (`.3dproj.json`).

## How references work
A reference is a picture that stands behind the model. It is a visual guide only: the app does not read it, build from it or export it. You look at the drawing and write the shapes.

The controls are in Settings:
- **Add reference**: adds one picture, facing the current view.
- **References**: shows or hides all of them.
- **Fade**: steps through 25%, 50% and 80%.
- **Remove references**: removes all of them. Undo brings them back. There is no way to remove just one.

When a picture is added, the app fixes these for good:
- **Angle**: square to the camera at that moment. Face the front before adding the front picture.
- **Height**: the whole image, blank margins included, becomes 1.08 times the height of everything in the scene.
- **Position**: centred on the model's height, just behind it.

A reference cannot be moved, resized or turned afterwards, and it does not follow later changes to the model. To fix one, remove them all and add them again.

## Using a reference sheet
A sheet has several views in one image. The app cannot crop, so `tools/measure.mjs` cuts it into `front.png`, `side.png` and `back.png` at one scale, with the 4% margin the app needs, and measures every width.

If two views disagree, follow the front view for widths and the side view for depths, and tell the user.

To show the pictures behind the model in the app: build the recipe first (File > Delete everything, then Build from maths), then add each cropped picture from its own angle, using the table below. Added earlier, they are sized to whatever was in the scene before. Building again adds new objects, so delete everything before each rebuild; the references stay.

### Facing a view
There is no Front or Side button. The opening view is turned to one side, and `F` recentres without changing the angle.

In a browser you control, run this in the page:

```js
const a = __app; a.sph.theta = 0; a.sph.phi = Math.PI / 2; a.placeCam();
```

| View | `theta` | Camera is at |
| --- | --- | --- |
| Front | `0` | +Z |
| Side, character facing screen left | `Math.PI / 2` | +X |
| Side, character facing screen right | `-Math.PI / 2` | -X |
| Back | `Math.PI` | -Z |

Match the side to the way the character faces in the drawing. The file inputs are `#fMaths` for a recipe and `#fRef` for a reference.

When guiding the user, tell them to turn on Orbit and drag until the model looks straight on.

### Comparing fairly
The picture is behind the model, so perspective makes it look about 20% smaller at the normal zoom. That is not a mistake in the model: do not scale the model to fit it. Flatten the perspective, then take the screenshot:

```js
const a = __app; a.camera.fov = 6; a.camera.updateProjectionMatrix(); a.sph.radius = 26; a.placeCam();
```

Now the outlines should nearly line up. Reload the page to restore the normal lens. If you can't run code, compare fractions of height instead of outlines.

## Before you say it is done
- `node tools/compare.mjs` must print `NUMBERS PASS`. Then open `compare.png`, `face.png` and `app.png` and check each feature on your list.
- Give the user the front, side and back scores.
- Keep the scene under 480,000 triangles.
- Say what you guessed because the sheet did not show it, such as the back.
- Never say a model matches unless you compared it. If you could not open the app, say so.

## Explaining the app to the user
The user is an artist, not a coder. Give short numbered steps with the exact button names, and assume an iPhone. Don't mention `theta`, `__app` or code unless they ask.
