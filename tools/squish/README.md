# The squish clip: Thin cat and Dalmatian melt together

A film made outside the app, from the app's own models. Bodies and heads only (no arms, legs or tails). Nothing here is used by the live site.

```
node --max-old-space-size=5500 tools/squish/prep.mjs 1.5     # both busts   -> out/squish/data.json
node tools/squish/grid.mjs                                   # for melting  -> out/squish/grid.json
node tools/squish/film.mjs stills 3.7,8.2,17.5               # look at a few moments first
node tools/squish/film.mjs film 0 1179 clip.mp4              # the whole clip, 39.3 s, needs ffmpeg
```

That films pattern F (clay fingers, fade, spots and fur). Put `PATTERN=A ` in front of `node` for the **clean straight line**: same acting and timing.

Files land in `out/squish/`, which is not kept in git. Filming takes about 16 minutes on two slow cores without a graphics card, or half that as two runs (`film 0 590 a.mp4` and `film 590 1179 b.mp4`), joined afterwards.

## What happens
Six scenes, in `SC` in `film.mjs`: the 1st, 3rd and 10th time they merge, each followed by pulling apart. Each time is quicker and calmer.

- `tau` is how far the merge has got: 0 apart, about 1.9 first touch, 9.5 settled. Running it backwards pulls them apart.
- `duel` (first time only) is how hard each one is pulling, 0 to 1. The sway, the stretch of the clay and the pulling and dragged poses (`PULL`, `DRAG`) all follow from it, so a new tug of war is only new timings.
- `C` and `D` are the cat's and the dog's acting: `lean`, `look`, `nod`, `shut` (mouth), `ear`, `eye`, `brow`, `out`.
- `seat` keeps each head over its own shoulders while they are apart. The merged model has the heads 0.10 further out, which is only right for the shared body.

## Rules from the user
- They start merging the moment they touch, slowly, like clay.
- Fur takes the colour of the skin it grows from, and changes as the colour slides underneath.
- First time: shocked. Both tug at once, then take turns, each with his own rhythm, like a thumb fight: "did they stop trying to tug me?" The first time they get apart, they are relieved.

## Pattern A, the clean line
- The line is drawn per pixel where the two bodies share x = 0, so it is straight and sharp whatever the mesh does, from the moment they touch.
- Nothing crosses it: no spots, tufts or fade. The cat's locks stop at it.
- The necks stop at the line too. The cat's neck is thick and used to bulge over the dog's half at the collar.
- Heads, ears and whiskers may still cross.

## STYLE=spring: the realistic horse's squash and stretch
Put `STYLE=spring ` in front of `node` (works with either pattern). The user prefers this body motion to the lumpy clay (2026-12-25). It copies Pop / Squeeze from `slim-body.html` in liangforstudy/fireship-fable-5-2-horse-with-addons:
- **Squeeze, shiver, let go.** `press` in `SPR` is how hard they are squeezed together sideways (1) or stretched (below 0). Letting go is a sudden drop; a spring with the horse's wobble (1.9 a second, dying at 4.2) does the rest.
- **No travelling bulge.** The horse's volume hand-over is for the horse only: it works because his body is long (the user, 2026-12-25). Don't add it to two-legged pairs.
- **Skin folds** are the horse's own `pmFold` shading: they roll towards the line and bunch up while squeezed, and the skin goes smooth and tight while stretched.
- Heads never squash. They are kept apart while the bodies are squeezed.

### Strength (the user, 2026-12-25)
Squash and stretch, and the skin folds ("waves"), each have a strength per time (100% = the first spring clip). **The defaults are the user's own numbers, in `settings.json`** (2026-12-25): 1st off; 3rd squash 40%; 10th merge squash 10%; 10th apart squash 9% at 0.67 s rising to 32% at 1.10 s, waves 9%, rolling out. The page and the film both read that file. In a film: `SQUASH=50,10,0 WAVES=100,100,100` in front of `node`; those were the numbers just before. Merging and pulling apart each have their own values (the user, 2026-12-25): give six numbers, in the order of `WAVEDIR` below.
**Live page with the slider:** `prep.mjs 1.5`, `grid.mjs`, then `node tools/squish/live.mjs` -> `out/squish/live/index.html`, one file. It runs film.mjs's own scene, but `gpu.mjs` works out every point on the graphics chip (0.7 ms of processor work a frame, was 120 to 220). **A change to how points move in film.mjs must be made in gpu.mjs too**; compare a few moments of both. `gpu.mjs` does pattern A with STYLE=spring only.

**On the user's site** (2026-12-25): liangforstudy.github.io/3D-Editor/merging/, a folder on `main`. To update it, copy `out/squish/live/index.html` to `merging/index.html` on `main`.

**In the page** merging and pulling apart are separate animations, and the turntable can be turned: one finger turns and tilts, two fingers zoom, Front goes back (the user, 2026-12-25). The lights turn with the view (`ORBIT` in film.mjs).

**Keyframes** (the user, 2026-12-25: "like premiere pro"): both sliders can be keyframed in the page, for each animation. Copy settings gives everything as text; `SETTINGS='that text'` in front of `node` films it.

**Direction of the folds:** set for each time, and separately for merging and pulling apart (the user, 2026-12-25). `WAVEDIR=in,in,in,in,out,out` in front of `node` is the default: 1st merge, 1st apart, 3rd merge, 3rd apart, 10th merge, 10th apart. The user asked for out on the 10th. In the page it is the In and Out buttons.

## Known rough spots
Pattern A: a pale sliver can show on the dog's side at the collar, and one of the dog's spots is cut by the line and slides in and out of it. 
Inner ears overlap cheek to cheek. The cat's eyes only half close. Ears, eyes and eyebrows are faked here: the models have no controls for them yet.
