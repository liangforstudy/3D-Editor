# Roadmap

**Rule: when an item here is completed, move it to [DONE.md](DONE.md).** Cut it from this file and paste it there, in the same commit as the work. This file lists only what is left.

Sections are in suggested order. Each item should work by touch on iPhone as well as on PC.

## 1. Objects and Melt
Parts stay separate and editable. Melt is a toggle that shows them blended into one skin; Apply makes that skin a normal object. Written from scratch: no GPL code, so the app stays MIT.

**1a. Object list**
- [ ] Objects button: add a shape or import a GLB, rename, hide, duplicate, delete
- [ ] Multi-part GLB files come in as separate objects
- [ ] Tap in the list or double-tap the model to choose what to edit; the others dim and can't be changed by accident
- [ ] Hidden objects stay easy to find: greyed out in the list with an eye button, a "2 hidden" badge on the Objects button, Show all, and a Ghosts switch that shows them as faint see-through outlines that can't be edited by accident
- [ ] Find button: centres the view on an object
- [ ] Objects inside or behind others: the active object's outline always shows through whatever covers it
- [ ] X-ray switch: every other object turns see-through, and brushes pass through them to the active object
- [ ] Solo button: shows only the active object (and its children), then restores what was visible before
- [ ] Touch and hold on the model lists every object under the finger, nearest first, including buried ones
- [ ] Families: put objects under a parent. Moving, rotating, scaling, hiding or duplicating the parent takes its children along; moving a child leaves the parent alone. Sculpt and paint still affect one object only
- [ ] Set a family by dragging in the list, or with a Set parent button; children are indented and fold away
- [ ] Deleting a parent offers: delete the whole family, or keep the children
- [ ] GLB files keep their own families, and GLB export saves them
- [ ] Undo, autosave, project files and export cover every object; old projects still open

**1b. Melt shape and colours**
- [ ] Melt toggle with Blend (how soft the join is) and Detail
- [ ] Rough skin while dragging a part, sharp when let go
- [ ] Colours fade across the join
- [ ] Apply as one undo step, keeping hidden originals
- [ ] Seal gaps in imported models, or say clearly when one can't melt

**1c. Melt bones** (best after weight painting)
- [ ] Bones for each object
- [ ] Connect a joint on one part to a joint on another
- [ ] Skin at the join follows both, so it bends without tearing

**1d. Melt image textures** (needs section 2)
- [ ] Bake the parts' textures into one

## 2. Image textures
- [ ] Automatic UV unwrap
- [ ] Paint onto an image instead of mesh points, so low-poly models hold sharp detail
- [ ] Keep textures when importing GLB, FBX and DAE
- [ ] Include textures in GLB export and project files

## 3. Rigging
- [ ] Weight painting: heat map for the selected joint, with add, remove and smooth brushes
- [ ] Keep painted weights when the model is sculpted afterwards
- [ ] Import existing bones and weights
- [ ] Twist a joint while posing

## 4. Animation
- [ ] Touch timeline with keyframes
- [ ] Play, pause and loop
- [ ] Include animation in GLB export

## 5. Sculpting
- [ ] Mirror for Move, Move Topo and SnakeHook
- [ ] Masking
- [ ] More brushes: Inflate, Pinch, Flatten, Crease

## 6. Files
- [ ] STL export for 3D printing

## 7. Growing body parts
For [Mixmo](https://github.com/liangforstudy/mixmo) and the [realistic horse](https://github.com/liangforstudy/fireship-fable-5-2-horse-with-addons). Needs Melt shape and bones (1b, 1c). The look (decided): the part stretches out of the skin like a bud, staying one continuous skin throughout.
- [ ] Decide which parts grow and what starts the growth
- [ ] Bud look, proposed stages on the Grow slider: the skin swells into a smooth bump, the bump stretches out along the part's bones, then the details (toes, claws, ears) form from the base to the tip
- [ ] The skin's colour stretches with the bud, then fades into the part's own colours
- [ ] Attach a part to a spot on the body with a 0-100% Grow slider, melted at its base
- [ ] Animate Grow on the timeline (section 4)
- [ ] Export the growth inside the GLB as a shape key with bones, so the games play it without running Melt live
- [ ] Try it in Mixmo, then plan the horse separately: his body is built by code, not a GLB

## 8. Video editing
- [ ] Decide scope
- [ ] Reuse the animation timeline

## Fixes
- [ ] iPhone check: two-finger zoom, long SnakeHook strokes, export share sheet
- [ ] Move can crease on big drag-back strokes
- [ ] SnakeHook dragged along a flat plane leaves dark specks
- [ ] Imports where two parts touch at a single point don't sculpt properly there
- [ ] Undo may lag on very large meshes
