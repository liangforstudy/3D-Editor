# Maths recipes

> **Claude Opus 4.8, building from a drawing? Stop and read [tools/README.md](tools/README.md) first.** It has the tools that measure the drawing and score your model against it in the real app. This page is only the file format. Claude 5, 5.5, 5.6 and newer don't need to follow those steps.

**File > Build from maths** (or Import) opens a `.json` recipe and builds it into objects. Its shapes pop in one by one; tap the model to skip. Each part becomes its own object you can sculpt, paint and rig. A recipe is data only: nothing in it runs as code.

This page is written so an AI (or you) can write recipes. See [examples/dalmatian.json](examples/dalmatian.json), [examples/macaw-v2.json](examples/macaw-v2.json), [examples/macaw.json](examples/macaw.json) and [examples/frog.json](examples/frog.json).

## Layout
```json
{
  "format": "3d-editor-maths", "version": 1,
  "name": "Macaw",
  "detail": 0.009,
  "parts": [ { "name": "Body", "color": "#2b6cbf", "shapes": [ ... ], "paint": [ ... ] },
             { "name": "Tail", "color": "#2b6cbf", "feathers": [ ... ] } ]
}
```
- Units are free; the result is centred and scaled to fit, keeping parts in place. Y is up, the front faces +Z, x = 0 is the middle.
- `detail`: grid step for solid shapes. Smaller is finer and slower; about 1/200 of the model's height is a good start. A part can set its own `detail` (small parts like a beak or eyes need a finer one).
- Keep the whole scene under 480,000 triangles. The builder coarsens a part on its own if it would be too slow.

## Parts
| Key | Meaning |
| --- | --- |
| `name` | object name |
| `color` | `"#rrggbb"` or `[r, g, b]` 0-255 |
| `shapes` | solid shapes, blended into one smooth skin |
| `blend` | how soft the joins are (default 0.03); 0 = sharp |
| `smooth` | smoothing passes after meshing (default 3) |
| `fine` | a region with a closer grid: `{"detail": 0.0043, "smooth": 4, "from": [x,y,z], "to": [x,y,z]}`. Use it to keep a face detailed on a light body. `"also": [{"from": ..., "to": ...}]` adds more regions, for a second face |
| `feathers` | thin cards: feathers, leaves, hair strands, fins |
| `sheets` | cloth, hats, collars, paper: thin sheets through a net of points |
| `paint` | colour layers, applied in order |
| `opacity` | how solid it looks, 0 to 1 (default 1). Glass is about 0.2 |
| `shine` | 0 matte to 1 mirror-sharp (default 0.35). Glass 0.95, wet skin 0.5 |
| `metal` | 0 to 1 (default 0.05). Brass is about 0.85 with shine 0.66 |

A part can have shapes, feathers or both.

**See-through parts** show whatever is inside, so model that too: close the ends of anything that meets the glass by cutting it (`"cut": true`) with the glass's own shapes or with a big sphere standing in for a flat plane. `tools/examples/dolphin.mjs` does both. One clear shell inside another won't sort properly; keep to one.

## Layers
For colour markings, prefer paint layers (see Paint). A part with `"layerOf": "Body"` is a thin skin over an earlier part, kept only where its shapes are: stripes, spots, markings, clothes. It becomes its own object, so it can be hidden or sculpted apart from the body. Its shapes only mark the area, so they should cross the surface of the part underneath.
```json
{"name": "Stripes", "color": "#6e4a24", "layerOf": "Body", "thick": 0.004, "detail": 0.003,
 "shapes": [{"type": "tube", "points": [[0.105,1.67,0.05],[0.12,1.06,-0.05]], "r": 0.02, "mirror": true}]}
```
`thick` is half its thickness (default 0.004); `lift` raises it off the surface (default half of `thick`). Give it a fine `detail` (about the same as `thick`). Use paint instead when the colour should stay part of the body.

## Areas
`areas` (next to `parts`) push spots of finished skin out or in, after the shapes are blended. The app's **Area** tool makes them.
```json
"areas": [{"parts": ["Body"], "amount": 0.08, "soft": 0.6, "strokes": [{"points": [[0,0.9,0.2],[0,1,0.21]], "r": 0.15, "strength": 1}]}]
```
- `parts`: the parts it changes, by name (or number, counting from 0). Thin parts in the list follow the thicker ones. `amount`: how far it goes; below 0 sinks in.
- `strokes`: brushed along `points` on the skin with radius `r` and `strength` 0 to 1. They add up; `"erase": true` rubs out. Both sides are always painted alike.
- `soft`: 0 hard edge to 1 all slope (default 0.6). `"flip": true`: everything on the part but the painted spot. `"extrude": true`: all of it goes one way.

## One body, two characters
`split` joins two body parts down the middle, for a two-headed creature with a clean colour split. Each half is a normal part with its own shapes, paint and joints, on its own side of x = 0; near the middle both ease to the average of the two, so they meet however different they are.
```json
{"name": "Cat body", "split": {"with": "Dog body", "side": "R", "top": 1.5, "joint": ["Hips", "Spine", "Chest"]}, "shapes": []},
{"name": "Dog body", "split": {"with": "Cat body", "side": "L", "top": 1.5, "joint": ["Hips", "Spine", "Chest"]}, "shapes": []}
```
`side` is the half it keeps: "L" (+x) or "R". Give both the same settings. Above `top` nothing is cut, so necks and heads may cross the middle. `joint` is the shared spine: the skin at the middle follows only that, so the halves stay together in every pose. Optional: `ease` (how far from the middle they start to change, 0.1), `fade` (0.1), `over` (how far each runs on under the other, 0.012), `free` (joints whose skin the shared spine leaves alone, for a tail that hangs close to the middle). `examples/cat-dalmatian.json` uses it; `tools/examples/merge.mjs` on the branch `merging-characters` makes such a recipe from two finished characters.

## Shapes
Each one may add `"mirror": true` (also adds a copy on the other side of x = 0), `"blend": k` (overrides the part's blend for this join) and `"cut": true` (carves it out instead of adding).

| `type` | Keys |
| --- | --- |
| `sphere` | `at` [x,y,z], `r` |
| `ellipsoid` | `at`, `size` [rx,ry,rz] (half sizes), optional `turn` |
| `capsule` | `from`, `to`, `r`, optional `r2` (end radius, tapers) |
| `box` | `at`, `size` (half sizes), optional `round` and `turn` |
| `tube` | `points` [[x,y,z], ...], `r` (one number, or one per point) |

`turn` is [x,y,z] in degrees and tilts the shape about its own middle. A `mirror` copy tilts the other way round.

Shapes are blended in list order, so put the big ones first.

## Feathers
One feather: `{"from": [x,y,z], "dir": [x,y,z], "length": 0.4, "width": 0.05}`, plus optional `thick`, `twist` (degrees around its length), `curl` (bends the tip), `mirror`.

Each feather is 180 triangles. For fur, or anything with hundreds of small locks, add `"rows": 5, "sides": 4` to make it 32. `"lock": true` shapes it as a lock of hair, widest at the root with a sharp tip, and `sway` curves it sideways (0.2 is a gentle curve). The whole scene can hold 480,000. `tools/examples/medium-sized-cat.mjs` grows a coat this way.

A row spreads feathers along a path:
```json
{"row": {"path": [[0.23,1.4,-0.03],[0.31,0.95,0]], "count": 14,
         "dir": [0.35,-1,-0.25], "dirEnd": [0.12,-1,-0.32],
         "length": [0.22, 0.48], "width": 0.045, "twist": 75, "mirror": true}}
```
Any number setting can be `[first, last]`, easing along the row. `dirEnd` does the same for the direction.

## Sheets
`{"rows": [[[x,y,z], ...], ...], "thick": 0.006}` is a thin sheet through a net of points. Every row has as many points; `steps` (2) is how many pieces the smooth curve makes between two of them.
- `"closed": true` joins each row's end to its start: a sleeve, a hat, a trouser leg.
- `"mirror": true` adds the other side.
- `"attach": "Body"` on the part makes it move with the skin under it, for clothes. It works for `shapes` without a `joint` too, so buttons can be worn on a vest: `"attach": "Vest"`. The part underneath comes first. `soften` evens out how it bends.
- Give clothes a gap to the body: 0.008 for a shirt, 0.02 for a vest over it. Make seams from sheets that overlap a little, not ones that share points.

`tools/examples/dalmatian-explorer.mjs` is a whole outfit made this way.

## Paint
`{"color": "#f2be3c", "shapes": [ ... ], "soft": 0.02}` colours the part wherever it is inside those shapes. `soft` fades the edge. Later layers go on top. Paint shapes use the same types as above.

Add `"layer": "Stripes"` to put an entry on a named paint layer instead of the part's own colour. It shows up in Texture > Layers, where it can be hidden, faded or repainted, and it follows sculpting because it is paint, not a separate mesh. Entries with the same layer name share it; layers stack in the order they first appear (up to 7 per part). Use paint layers for markings that are colour (stripes, spots, freckles); use a `layerOf` part for things with thickness (clothes).

## Bones
`joints` gives the character a skeleton, so it opens ready to pose in Rig mode. It is written per character: only the recipe knows which shape is a jaw or a wing.
```json
"joints": [{"name": "Head", "at": [0,1.5,0]},
           {"name": "Jaw", "at": [0,1.52,0.08], "parent": "Head"},
           {"name": "Jaw tip", "at": [0,1.4,0.26], "parent": "Jaw"},
           {"name": "Shoulder", "at": [0.16,1.25,0], "parent": "Head", "mirror": true, "bend": 0.1}]
```
- The first joint has no parent. The rest name an earlier one. Up to 64.
- A joint turns the bone that starts at it, so end each limb with a tip joint to drag.
- `mirror` makes "Shoulder L" (+x, the character's left) and "Shoulder R". Name it without the L or R.
- `bend` is how long the soft part of the bend is (default 0.12).

- `swing` on a joint makes it a spring, for hair, tassels or a floppy ear: `"swing": {"hz": 6, "damp": 0.35, "hang": 0.1, "limit": 20, "tip": [x,y,z]}`. It leans back when the character moves and returns to the pose. `hz` is how fast it springs back (6 is stiff, 2 is floppy), `damp` how soon it stops (0 swings on, 1 never overshoots), `hang` how far it droops when what it sits on lies on its side, as a share of its length, `limit` the furthest it leans in degrees, and `tip` where the last joint of a chain ends. Standing still, it is exactly where the pose has it.
- `round` on a joint, `[[x, y, z, r], ...]`, lists balls that swinging joints stay out of, such as the skull.

Then say what follows what, with `joint` on a part or on single shapes and feathers:
- `"joint": "Jaw"` on a part: the whole part follows that joint and never bends (teeth, tongue, glasses).
- `"joint": ["Shoulder", "Elbow", "Wrist"]` on a shape: a chain. Each next joint takes over where it sits.
- If one shape in a part names a joint, every shape in it must (cut shapes don't). `reach` on the part is how far neighbouring shapes share (default 0.05). `soften` (try 12) evens the bend out over the skin, for spots that pleat.
- `"except": [shapes]` on a shape: skin inside these never follows that shape's joints, however close it is. For lips that touch when shut: the skull's shapes leave out everything below the mouth line, the jaw's everything above it. `tools/examples/deer.mjs` does this.
- `"attach": "Body"` on a feather part: each feather moves with the skin at its root.
- Parts without a `joint` use the nearest bones.
- Keep seams between parts away from where things bend. Better still, have no seam: two parts that only overlap always show a line. The dalmatian's head, neck and body are one part, with `fine` round the face.

`tools/examples/dalmatian-rig.mjs`, `macaw-rig.mjs` and `frog-rig.mjs` are full examples.

## Shapes on a pose
`shapes` blends in changes to the surface on top of the bones. With a `joint` and a `turn` (degrees around x, y, z) a shape is automatic: it reaches full when the joint has turned that far. Without, it is a slider that starts at `value`.
```json
"shapes": [{"name": "Smile", "value": 0, "parts": {"Head": [{"at": [0.05,1.5,0.2], "r": 0.04, "by": [0.01,0.015,0], "mirror": true}]}},
           {"name": "Mouth shut", "joint": "Jaw", "turn": [-31,0,0],
            "parts": {"Head": {"match": [ ...solid shapes... ], "blend": 0.024, "within": [{"type": "ellipsoid", "at": [0,1.41,0.16], "size": [0.17,0.14,0.2]}]}}}]
```
- A push along a line, for lips and eyebrows: `{"path": [[x,y,z], ...], "to": [[x,y,z], ...], "r": 0.03}`. The line bends from `path` to `to`, and skin within `r` goes along with the nearest place on it.
- `"blink": 1` on a slider: where it goes for a moment when the character blinks by itself. 1 for eyelids; 0 for one that holds the eyes open, like Eyes wide.
- `"face": true` on a slider lists it under **Face sliders**. Expressions set these (see Expressions).
- A list of pushes: skin within `r` of `at` moves `by` that much, fading to the edge. A push may also `scale` around `at` (a number or [x, y, z]) and `puff` outwards by a distance. `within` (shapes, with `soft`) can mark the area in place of `r`.
- `"rigid": true` on a push moves loose pieces whole, each as far as its middle: buttons and pockets on cloth that shrinks.
- `{"rows": [net, null, ...]}` in place of a list of pushes puts a part's `sheets` somewhere else: one net for each sheet, with as many points, or null for one that stays. A shirt front slid open, a folded sleeve.
- `"halfway": {"Shirt": ...}` on a slider says where its parts are at the middle, in the same ways as `parts`, so it can go there first: the top buttons, then the rest.
- `"from": 0.7` on an automatic shape makes it wait until the joint has turned that much of the way.
- `"half": true` keeps a push to its own side of the middle, with a hard edge at x = 0: the two fronts of a vest swing apart.
- A push may `turn` (degrees around x, y, z) what is in reach about `at`: rolling an eyeball. Skin goes there in a straight line, so for more than about 15 degrees add `"arc": true` to the shape: it gets a halfway step, so an eyelid rolls round the eye and not through it. `turned` says how far another slider has usually rolled it already.
- `{"pins": [[[x,y,z], [dx,dy,dz]], ...], "r": 0.05, "mirror": true}` in the list of pushes: each pinned spot moves exactly that far, and the skin between flows along smoothly, fading out `r` from the pins. A pin that moves `[0,0,0]` holds its spot still. Use it for eyelids, brows and lips, where spots side by side go different ways. Up to 200 pins. Give every part that lies there the same pins (skin, lid lines, whiskers, fur) and they stay together. `tools/examples/thin-cat-face.mjs` is a whole face made this way.
- `joints` on a shape moves joints, and every part goes along with them: `"joints": {"Elbow": {"at": [0.34,1.26,0.04], "scale": [1,1.2,1]}}`. Each bone stretches to reach the next joint, and `scale` sizes what is around it. A joint you don't name goes along with the one above. This is how a slider makes legs longer and still bends them in the right place. `parts` can add pushes on top.
- `relax` on a shape, `{"times": 100, "within": [shapes], "soft": 0.09}`, evens out a big change so skin there doesn't crease. `"fadeBones": true` on a part (used with a lot of softening) avoids fine lines where more than four bones share the skin, such as between the legs. `softenNear` on a part takes the same keys and evens out how its skin shares the bones, for spots that tear when a limb swings far round.
- `match`: in the turned pose, skin near `within` lands on the solid those shapes make. Skin that faces inwards (the inside of a mouth) is tucked under it instead. `limit` and `outside` say how far skin may travel from inside and outside the solid (default 0.03), `soft` fades the edge of `within`, `tuck` is how deep, `round` is how far skin may bridge an inside corner (default 0.007). `even` marks a fold, where it is in the unposed model, whose skin should spread out together so it doesn't crease.
- `match` with `along` (a direction) only fills hollows, sliding sunken skin that way to the surface.

- `into` on a slider shape draws limbs into the body, so one model can have two forms: `"into": {"part": "Body", "shapes": [the finished solid], "blend": 0.04, "limbs": [[0.35, 0.87, -0.03]], "within": [shapes], "soft": 0.12, "hide": ["Hands", "Claws"]}`. `limbs` names a point near each limb (`"mirror": false` for one side only). Skin sticking out further than `over` (default 0.012) from there closes smoothly over the solid without folding, however long the limb is. The rest of the skin in `within` settles onto the solid. Parts in `hide` shrink away inside. Joints in the limb go in with it. Keep the body the same in both forms apart from the limbs. `tools/examples/snow-leopard.mjs` uses it for arms and legs.
- `ends` on `into` makes the slider go in two steps: the limb goes in first, then what it ends in. Give solids around the wrist or paw: `"ends": [{"type": "sphere", "at": [0.35,0.86,-0.03], "r": 0.05, "mirror": true}]`. They stay full size until the limb is in, `gap` (default 0.03) out from the body, then go in too. `mid` on the shape says when the second step starts (default 0.6).
- `grow` on a slider shape brings in parts that aren't there at 0, such as ghost hands: `"grow": {"parts": ["Ghost hands"], "from": [[0.36,0.78,-0.03]], "hide": [[0.2,1.27,-0.06]]}`. `from` is the middle of each one, `hide` a point inside the body for each, where it waits, tiny. Both are mirrored unless `"mirror": false`. These parts are left out of the pop-in.
- `"after": true` on a slider makes it wait for the others when all sliders play.


## Spots that grow
- `"grow": true` on a paint entry with a `layer` makes its spots grow in, one by one, at the end of the pop-in.
- `spots` on a part grow as a joint turns, for skin that is bunched up in one pose and stretched in another: `"spots": [{"color": "#1d1b1c", "soft": 0.004, "joint": "Hip", "turn": [-90,0,0], "from": 0.3, "to": 0.75, "shapes": [...]}]`. Nothing shows until the joint is `from` of the way to `turn`; at `to` they are full size. Shapes are spheres or capsules (up to 64 for a part) placed in the rest pose. A mirrored joint is picked by the side each spot is on; within `middle` (0.03) of the centre it is the average of both. `"paint": true` colours them point by point like `paint` does, instead of with a smooth edge. They only show on the posed model, and a GLB keeps them as posed.

## Poses
`poses` are saved poses, shown as buttons in Rig > Model poses: `{"name": "Sitting", "joints": {"Hip L": [-90,30,0]}, "move": [0,-0.4,0], "shapes": {"Dog body": 1}}`. A turn is degrees around x, y, z, or the four numbers of a quaternion. Joints left out are straight; sliders left out stay as they are. `tools/examples/dalmatian-dog.mjs` works its poses out from bone directions and rests him on the floor.

## Expressions
`expressions` are poses for the face: `{"name": "Happy", "joints": {"Jaw": [-15,0,0]}, "shapes": {"Smile": 1}}`. They are shown under **Expressions** in Rig > Model poses. An expression sets every `face` slider and every joint that any of the expressions names (jaw, ears, a head tilt), and nothing else. What it leaves out goes back to 0. In a character that has some, `poses` leave the face as it is, so any expression goes with any pose. Don't put the joint the poses use for the head in an expression: give the tilt a joint of its own, as `tools/examples/dalmatian-face.mjs` does.

## Standing on the floor
`"ground": {"front": "Wrist", "back": "Hock"}` names the joints of the hands and feet a character stands on. While a slider that moves joints is dragged, whatever is touching the floor stays on it.

## Animations
`animations` show in the Animate tab and go round and round: `{"name": "Slither", "length": 2.4, "joints": {"Back": [[0,20,0], [0,-20,0], ...]}, "move": [[0,-0.4,0], ...], "shapes": {"Legs away": 1}, "travel": 0.55}`. Each joint lists its turns, evenly spaced over the length, as degrees or quaternions; the way between them is smoothed, and the last leads back to the first. `move` shifts the whole character. `shapes` are the slider values it plays in: from another form the sliders get there first. `travel` is how far it goes forward (+z) each second, shown by the floor sliding back.

## Tips
- Build in layers: body first, then add features as separate parts (eyes, beak, hair), so each stays its own object.
- Hair, plumage and tails work best as feather rows on their own part.
- To match a drawing, add it as a reference first (Settings > Add reference) and compare.
