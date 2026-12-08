# Roadmap

**Rule: when an item here is completed, move it to [DONE.md](DONE.md).** Cut it from this file and paste it there, in the same commit as the work. This file lists only what is left.

Sections are in suggested order. Each item should work by touch on iPhone as well as on PC.

## 1. Image textures
- [ ] Automatic UV unwrap
- [ ] Paint onto an image instead of mesh points, so low-poly models hold sharp detail
- [ ] Keep textures when importing GLB, FBX and DAE
- [ ] Include textures in GLB export and project files

## 2. Rigging
- [ ] Weight painting: heat map for the selected joint, with add, remove and smooth brushes
- [ ] Keep painted weights when the model is sculpted afterwards
- [ ] Import existing bones and weights
- [ ] Twist a joint while posing

## 3. Animation
- [ ] Touch timeline with keyframes
- [ ] Play, pause and loop
- [ ] Include animation in GLB export

## 4. Multiple objects
- [ ] Object list: select, rename, hide, delete
- [ ] Edit, move and rig objects separately

## 5. Sculpting
- [ ] Mirror for Move, Move Topo and SnakeHook
- [ ] Masking
- [ ] More brushes: Inflate, Pinch, Flatten, Crease

## 6. Files
- [ ] STL export for 3D printing

## 7. Video editing
- [ ] Decide scope
- [ ] Reuse the animation timeline

## Fixes
- [ ] iPhone check: two-finger zoom, long SnakeHook strokes, export share sheet
- [ ] Move can crease on big drag-back strokes
- [ ] SnakeHook dragged along a flat plane leaves dark specks
- [ ] Imports where two parts touch at a single point don't sculpt properly there
- [ ] Undo may lag on very large meshes
