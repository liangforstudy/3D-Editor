# The cat and dog page

**The one place for the merged characters: Thin cat with the Dalmatian, or with the Medium sized cat** (the Who tab). (the user, 2026-12-25: "it looks like this cat dog is now in 3 different places"). On the user's site: liangforstudy.github.io/3D-Editor/cat-dog/, the folder `cat-dog/` on `main`. It replaced `/merging/` and `/twins/`, whose addresses now lead there. Not part of the app.

- **Slide:** the whole creature, Standing or in either sitting pose. **Move the line** towards the dog or the cat and a twin of him comes out.
- **Bust** (was called Merge): the busts on the board, 1st / 3rd / 10th time, with the keyframed squash and stretch and skin waves. **The user wants this scene kept as busts; only the model in it was updated.** Its controls are `merge.js`, the scene is `tools/squish/film.mjs` with `gpu.mjs`.
- **Full body** (2026-12-28, cat and dog only): both whole characters step together, tug, merge and pull apart. See `full/README.md`. Same buttons as Bust, with settings of its own.
- **Divide, hard to soft** (the user: one slider for both scenes): 0 is pattern A, the clean straight line. 100 is pattern F: clay fingers, a fade, the dog's spots shrinking into the cat, his tufts thinning out over the dog in the colour of the skin they grow from. Heads and necks stay unmixed. All in `soft.mjs`.

```
export NODE_OPTIONS=--max-old-space-size=5500
# for each pair; put `export PAIR=two-cats` first for the two cats (out/twocats, out/squish-cats)
node tools/catdog/prep.mjs          # all four halves in all poses -> out/catdog/CatR.json, CatL.json, DogL.json, DogR.json
node tools/catdog/slide.mjs         # partners, packed small   -> out/catdog/slide-R.json, slide-L.json
node tools/squish/prep.mjs 1.5      # the busts                -> out/squish/data.json
node tools/squish/grid.mjs          #                          -> out/squish/grid.json
node tools/catdog/full/prep.mjs     # the whole bodies, cat and dog -> out/full/cat-dog.json
FULL=two-thins node tools/catdog/full/prep.mjs  # and two Thin cats -> out/full/two-thins.json
node tools/catdog/fold/skin.mjs     # bones and weights, for the fold (slow) -> out/catdog/skin-*.json, .bin
node tools/catdog/fold/move.mjs     # the fold itself (quick)  -> out/catdog/fold.json
# then once
node tools/catdog/page.mjs          # -> out/page/: index.html, and the .json files of models for each pair
```
Then copy everything in `out/page/` to `cat-dog/` on `main`. The page downloads only the pair that is picked. `#cats`, `#dog`, `#cats-merge`, `#dog-merge` and `#dog-full` at the end of the address open a pair and a scene.

## The fold: legs out to knees out, and back
(the user, 2026-12-28) In Slide, tapping **Sit, knees out** while they sit with their legs out folds the legs, and the other way round. Tapped again half-way, they go back the way they came. Two dogs, cat and dog, two cats, both pairs, and every place of the line in between.
- **One hand goes to the floor (the user, 2026-12-28: "Legs + hand down").** He leans over and props himself on it beside the hip, the legs move, then the hand comes back to the leg. His left or his right: **Hand down** has Left, Right and Take turns. The dog's arms are short, so he stands on his fingers and that pair leans further (`SIDE`).
- **The player (the user, 2026-12-28)**: Fold legs, Stretch out, Both ways, Play, Slow, Loop and a scrubber, `the player` in `page.html`. New animations (idle, grooming) go in its list `CLIPS`. The line and the divide work while it plays or is paused. The Sit buttons use it too. The old Play button, which moves the line by itself, is now called Sweep.
- `fold/move.mjs` is the move; its first lines say what happens when. Times are in `CLOCK`, seconds. The file has four: fold and unfold with the left hand down, then with the right. `TELL=1` prints how far each bone turns in one frame; above about 30 degrees it looks like a snap. If the file's layout changes, raise `?v=` in `unzip` in `page.html`, or phones mix a new page with an old file.
- The other hand goes from the thigh to the ankle and in with it. The dog's arms are short: that hand slides down the shin and takes the ankle once it is near.
- The dog's inner ear is lifted over the cat's head (`EAR`), or it goes through it.
- The page plays it on real bones (`the fold` in `stage/bodies/halves.js`), as a straight way between the two poses would shrink the legs. Its models come in a file of their own after the page is ready. Once it is there, sitting still also uses the bones.
- 15 of the 16 attributes a phone allows are in use in that shader.
- Look at it: `fold/stills.mjs` (moments side by side, `PARTS=1` colours the body parts), `fold/film.mjs` (a video), `fold/strain.mjs` (how badly the hip's skin is squeezed). Test it: `fold/check.mjs`.
- Standing to sitting still just changes.

## The opening
(the user, 2026-12-28: "Splash screen -> shows you 2 turntables -> you select which character -> then you press the merge button!") `index.html` is the opening (`open/open.html`), `app.html` the page described in the rest of this file.
- **Splash:** "Character Merger" (the user's new name, 2026-12-29; before: Merge viewer), flat and minimal, not a rendered picture (the user). The cat pops in, then the dog, then heads and torsos slowly merge into one body with a straight split: `open/splash.js`, moving SVG, times in its first lines. `SPLASH.at(seconds)` shows a moment. It lasts only as long as the loading: as soon as the characters are there it fades into the turntables, however far the drawing is, with no tap (the user, 2026-12-28; before that it waited for a tap, then for the end of the drawing). The merged page is loaded only after the splash, so the drawing runs smoothly.
- **1 head or 2 heads (the user, 2026-12-29):** chosen above Merge, `one` in `stage/cast.js` says who can. With 1 the page picks the winner at random (`turnNow` 3: the cat, 4: the dog). Afterwards he stays in the full body scene with only Pull apart (`stay` in `page.html`), as there are no poses and no slider for one head yet. It isn't counted as a merge. Test: `node tools/catdog/open/absorb-check.mjs`.
- **Turntables:** each spins by itself. Any of the three on either side; `pairs` in `stage/cast.js` says who can merge, the rest says "Not ready yet". `film: true` means there is a full body merge. **Thin + Medium have none yet: they skip straight to the merged page (the user). No busts in the opening (the user).** With the two on swapped sides they walk round each other first.
- **Counting (the user: yes):** the page counts merges in the browser: 1 plays the 1st time, 2 to 9 the 3rd, from 10 on the 10th. Start over sets it back.
- **After the merge (the user, 2026-12-28):** the 1st time, confetti bursts from the bottom left and right corners (the user, later that day; first it came from behind them), with "CONGRATULATIONS!" and "A purfect pair!" underneath (`party` in `page.html`, `confetti` in `full/scene.js`; about 4 seconds, Skip ends it). Later times go straight on. Then the menus fly in while the camera glides to the merged page's own view: `land` in `page.html`, `aim` in `stage/stage.js`. Its light, colours, floor and arms change on the way (`LIGHTS.light`, `POSE.stand`), so the last picture of the one is the first of the other. If `HOMES[0]`, the lights or the floor of Slide change, change `SHOTS.mix` and `LIGHTS.light` too. **Pull apart** goes the same way back.
- **Pulled apart, they stay on the side they are on (the user, 2026-12-28).** With the two on swapped sides they still walk round each other before the merge, but not back again: the choice on the turntables follows them (`apart` in `open.html`).
- Pictures of all that, moment by moment: `node tools/catdog/open/party.mjs folder [width] [height] [swap]`.
- `open/bake.mjs` saves the three characters (`turntable-*.json`), Thin and the Dalmatian exactly as in the merge's first moment, so the change from one to the other can't be seen. Run it again after `full/prep.mjs` or a change of the first moment in `full/scene.js`. The light and the camera are the same for both, from `stage/stage.js`.
- **Merge pressed before the models are there (the user):** the two turn to face you, and the note in the corner says so.
- **Loading without stutter (the user, 2026-12-28, GTX 1050: the turntables lagged while the models loaded, and when switching characters):** `open/heavy.js` downloads and unpacks everything in a worker, so nothing blocks the page; without a worker it does the same on the spot. `WARM` there gives the graphics card its programs in the background and its models one by one, a frame apart. Keep heavy work out of the pages: add it to `heavy.js`. Measured with drawing switched off: 3.0 s of stalls, the longest 0.67 s, became 0.3 s, the longest 0.07 s.
- **Memory (the user asked about browsers with 512 to 750 MB, 2026-12-28):** measured in Chromium, without the graphics card's part: about 465 MB at most while loading (before: 745), then 230 to 380 MB. Switching pairs back and forth used to add some 300 MB each round; `FLOW.bye` and `LETGO` now let go of everything. In workers use plain loops, not `Float32Array.from(list, f)`, which needs ten times the room.
- **Light mode (the user's idea):** off, both merged pages and all three characters stay loaded, so switching needs no internet. On, only what is on the turntables stays. It switches itself on after a crash (a mark in `sessionStorage` that only a normal goodbye removes) or when the graphics card drops the picture. `light`, `tidy`, `drop` in `open.html`.
- **Two Thins have a full body merge of their own (2026-12-29)**. Their 1st time is the Mirror (`full/mirror.js`), the other times still have the cat and dog's acting; the Impostor comes next (`plans/merge-any-two.md` on `main`, step 4). `thins` in `stage/cast.js`: the cat and dog page (`models`) with another file of whole bodies (`film`). Only one page of a family stays in memory. The second Thin has his own marks on the turntable too (`second` in `stage/cast.js`). **Every pair with a merge counts for itself**, so each has a 1st time. Opened with one pair and pulled apart as another, the turntables just come back. Test: `node tools/catdog/open/thins-check.mjs`.
- **The same Dalmatian or Medium twice** goes straight to the merged page with the line at that end (the user): `mix` in `stage/cast.js`. The pickers in Mix then show him and his partner.
- **Pull apart gives what the line says (the user, 2026-12-28):** 50% or more of one character gives that one twice, anything in between one of each, whoever merged. `apart` in `stage/cast.js` works it out from `ends`, so new pairs need nothing extra. Twice the same has no film, so the turntables just come back.
- **Changing characters is a swipe (the user, 2026-12-28; not shrinking and growing):** `swipe` in `open.html`. All three characters are handed to the graphics card in advance (`early`).
- `app.html?flow` in a frame is the page inside the opening: no scene buttons, no Who. `FLOW` at the end of `page.html` is what the opening calls. One pair is loaded at a time, while they are being chosen.
- `app.html` by itself is still the whole page with Slide, Bust, Full body and Who, for work and tests. Old addresses with `-merge` or `-full` go there.
- Test: `node tools/catdog/open/check.mjs`.

## Dizzy, and the idles
(the user, 2026-12-29: "when you turn the turntable, they get dizzy, and then you can view these animations in the animation tab (now the tune tab, will go into its own animations tab in the future)", and "cool idle animations that fit for a character selection screen") All of it is in `open/moves.js`, without three.js: poses as lists of numbers, one matrix per bone.
- **On the turntables:** they always breathe, blink and look about. Every few seconds one of them does an idle, never both the same. Whoever is swiped in does "Picked!". Spun fast (over about 2 rad/s, most of a turn or more altogether) his arms fly out; once it slows down he is dizzy, for longer the more he was turned. Only that one. `live` in `open.html`.
- **Tune, On their own** (beside Merging): the list `CLIPS`, with the player. Both do it at once. `#solo` in `page.html`: that page is see-through there, and the opening's own turntables show behind it (`OPEN.stage`). To move it to an Animations tab, move that section. Only inside the opening, not in `app.html` by itself.
- **A new animation:** one entry in `CLIPS`. The buttons and the turntables pick it up.
- **Armpits and shoulders (the user, 2026-12-29: "Fix the cat armpits", "You may need to remodel"):** `open/shoulders.mjs`, run by the bake for every character, settings in `FITS` in `bake.mjs`. The change from body to arm is spread evenly over the skin. On the outside of the shoulder it goes over three bones between body and arm (`cap`, `del`, `upp` in `moves.js`), so it stays round; in the armpit straight from one to the other, or it hangs out like a wing. A raised arm lifts the shoulder (`high`), and `elbow` stops the arm flipping over in one frame. `underarm` gives Medium the fur his recipe leaves out; armpit locks follow the skin point by point, as it stretches a lot there. The recipes in `examples/` and the merge scenes (arms never overhead there) are as they were. **Look at it without fur and with a grid on the skin**: fur hides folds. `open/folds.mjs` measures them, old against new.
- **Bones:** `bake.mjs` adds four bones for each point, and the joints, to the `turntable-*.json` files. If their layout changes, raise `?v=` in `open.html`.
- **Before the merge** they ease back to the exact stance the merge begins with (`on` goes to 0), so the change can't be seen.
- With reduced motion on: no idles and no dizziness by themselves; in Tune they start paused.
- Test: `node tools/catdog/open/moves-check.mjs [folder]`, about 6 minutes.

## Who there is, and who can do what: `stage/cast.js`
One list for the opening, the merged page and the scripts that build them (2026-12-29, step 1 of `plans/one-room.md` on `main`). `page.mjs` puts it into both pages.
- `who`: the characters, their names and what the words call them. `models`: the merged models of Mix, with their files, colours and words. `pairs`: who can merge, and whether they have a film, 1 head, or the line at one end.
- **Ask it, don't look things up again somewhere else:** `CAST.pair(a,b)`, `mix`, `apart`, `winner`, `family`, `look`. So no `if(who==='thin')` in a page.
- How bodies are built and fitted isn't in it: `pairs.mjs`, `full/whole.mjs` and `merge.mjs` do that. `full/scene.js` reads from its model file whether someone is a cat or a dog.

## The room: `stage/stage.js`
Everybody stands in one room, with one renderer, camera, floor and big turntable: the characters on the turntables, the whole bodies that merge, and the merged body of Mix (2026-12-30, steps 2 and 3 of `plans/one-room.md` on `main`).
- **Light:** `LIGHTS` are the profiles. It is dark while they are chosen and merge, and **switches to light on the way into Mix (the user, 2026-12-30)**. In Mix, Moves, **Room** picks Dark or Light and shows or hides the turntable; remembered, for Mix only. One more entry in `LIGHTS` is one more button.
- **Camera:** `SHOTS`, and `aim` for the way between the merge and Mix. `table(k)` sinks the turntable while the floor comes up to the feet.
- **A set is what stands in the room:** `add(group)`, then `show(group)` and `draw()`. One set is shown at a time: `spin` in `open.html`, `root` in `full/scene.js`, `root` in `stage/bodies/halves.js`. `warm` hands one to the graphics card in small steps while another is on show, `free` lets go of it for good.
- **The opening loads and draws them all** (`bodies` and `halves` in `open.html`), as three.js can't draw models that were made in another page. The merged page has the menus and says what to do, and is see-through. They are only drawn while it is their turn (`turn`: `state` is `app`, that page is the one shown, and Tune doesn't show the turntables).
- **Hand-overs:** the whole bodies and the merged body are two models that meet standing, with the line where it starts. Tails and breath differ a little, so `become` lets the old picture fade over the new one for a moment (`dissolve` in `open.html`), before or after the camera moves, not during. `home` first brings Mix back to standing, seen from the front. Sitting, Tune, another pair and pairs without a film have no way that joins, so they fade too.
- Pairs share the room's shader programs: if a pair's code differs (the divide), its `customProgramCacheKey` must too.
- `app.html` by itself and the scripts get rooms of their own from the same file.
- Checked 2026-12-30: one canvas whatever is loaded, the same memory, no extra stutter while loading, and in Light without the turntable the same picture as before. Test: `node tools/catdog/room-check.mjs`.

## One body (a test, not on the live page): `one/`
The user, 2026-12-30: "the model still fade from one model to the next", "Can one system does the models instead?". Test page: liangforstudy.github.io/3D-Editor/experiments/one-body/. The plan is `plans/one-body.md` on `main`.
- **Mix's skin is the body.** Its four halves are two whole characters: the right and the left half of each. `one/bind.mjs` works out where every point is on him standing alone, with which bones, by undoing how Mix's joints and trunk lean apart. That goes into a texture, as a point can only have 16 attributes.
- `one/merge.js` moves the same skin through the merge, with the movement of `full/scene.js`. `uMix` takes it from there into Mix: each point goes the last centimetre by itself, so nothing is swapped.
- From the whole bodies only the bones, a rough shape for the shadow and the third tail are still used.
- **Add-ons:** `one/body.js`. Its first lines say what one can have. `one/puff.js` is the smallest example, and works alone, while they merge and in Mix, without knowing of either.
- **How they join (the user, 2026-12-30): like plasticine. What goes into the other one disappears, with a bulge where they meet.** No strings of goo and no neck that is drawn out: both were tried and turned down (`goo.js` is in the history, commit "a mockup of gooey strings"). The user compared none, small and as in the live merge, and **chose the live one** (2026-12-30). `merge.bulge(0 to 1)` changes it.
- **Skin that popped in and out at the neck and chest** (the user, 2026-12-30): his inner side showed through his outer one. What is past the line, or over his own middle (`mOver`: a flap of the inner shoulder), is not drawn; the inner neck lies 14 mm deeper, as both halves have a whole neck; the inner tufts get shorter before that side is left out. To find such places, colour `mInner` and what is past the line in `paint`.
- **The T pose merge** (the user, 2026-12-30: "both of them t posing, then the turntables slide towards each other, claws merge first, then the hand, then the arm, and then finally their bodies"): `one/tpose.js`, buttons **T pose** and **Slide**. Two whole characters slide into each other and what is past the middle is not drawn (`uSlide`, `mX` in `merge.js`). Nothing melts or sinks in. One number, 0 to 2, for all of it, so the slider can stop anywhere. The cat's arm is longer, so he starts further away and the claws arrive together.
- **The hips tore** while the inner legs turn into the tail, because the share of a point that goes to the tail (`aT.w`) came from the whole body and its bones from Mix's, so they didn't add up to one. Now it is always counted from the bones it hangs on.
```
node --max-old-space-size=5500 tools/catdog/one/bind.mjs   # -> out/one/, needs out/page/ (10 seconds)
node tools/catdog/one/page.mjs                             # -> out/one-body/: copy to experiments/one-body/ on main
node tools/catdog/one/look.mjs a.jpg "f0:3.4,k:.5,m:-60"   # moments side by side; its first lines say how
node tools/catdog/one/check.mjs [folder]                   # real taps, jumps, and the work compared with the live merge
node tools/catdog/one/holes.mjs a.jpg 10 1,3               # plays every moment and finds where you can see into a skin or through a gap (slow: FROM=180 for the back only)
```

## The join (a test, not on the live page): `join/`
The user, 2026-12-30: all animations are set aside until the way two bodies join is right, "since the animations depends on it". Test page: liangforstudy.github.io/3D-Editor/experiments/join/. No acting: two poses (**Arms out**, **Palm to palm**), and both can be dragged over the floor.
- **The rule (agreed):** both are always whole; what is inside the other one is gone; where the skins meet, both bend to one smooth surface; the colour changes at the join; what has gone in doesn't come out on the other side.
- `blocks.mjs`: the shape of each of the 18 parts of a body as a block of distances. `join.js`, an add-on for `one/body.js`: every point asks those blocks how far the other one's skin is. It only knows where the bones are now, so any animation can use it.
- Two ways of meeting. **At a plane** halfway between the two: trunks, necks, legs, and arms that have met there. Cut exactly on the plane; near it both skins go to the middle between them, so their outlines are the same there. **Anywhere else**, at any angle: the smooth smallest of both distances.
- **Newest heads (the user, 2026-12-30: "Update the cat and dog models here").** `tools/examples/new-heads.mjs` makes `thin-cat-merge.json` and `dalmatian-merge.json` in `examples/` from the Thin cat (as of 30 December, with the shoulders that don't dip when his arms are out) and `dalmatian-face.mjs`, without the sliders, tears and extra bones that the merges don't use. **All merging builds use these two now.** Only the join test has been published with them (it carries its own `models/`): `cat-dog/` and `experiments/one-body/` on `main` still have the heads from before, also for two Thins and two dogs. So the next `cat-dog/` build changes his models: build every pair again (all the steps above), and run `open/bake.mjs` for the turntables, or the heads won't be the same from scene to scene. When the Thin cat or the Dalmatian's face changes on `main`, bring the file over and run `new-heads.mjs` again.
- **Touch:** one finger moves someone or turns the view, two fingers zoom and pan and never move anyone. Mouse: wheel, right button or Shift.
- **The cat stands straight:** in `stand.js`, `BACK` turns his neck back 16 degrees with his head level, after his upright poses in Examples (the side view the user painted, 2026-12-30). It eases off as the two become one. His "Upright body" slider itself isn't used: his trunk in the merges is already straight.
- `stand.js`: the two poses. The head's and neck's bones must not have `uHip` in them, the shader adds it.
```
node --max-old-space-size=5000 tools/catdog/join/blocks.mjs   # -> out/join/blocks.json, after one/page.mjs (half a minute)
node tools/catdog/join/page.mjs                               # -> out/join/: copy to experiments/join/ on main
node tools/catdog/join/look.mjs a.jpg "a:1.2,p:.8,a:.1/.3@60" # moments side by side; its first lines say how
node tools/catdog/join/check.mjs [folder]                     # real drags, jumps, and the work
```

## Pictures before and after a change
`pictures.mjs` takes 75 pictures of the whole page at fixed moments: choosing, dizzy, every merge, the party, Mix at five places, the three poses, half a fold, both absorbs, Tune, the Room switches, pulling apart. About 5 minutes. Made for the move to one room (`plans/one-room.md` on `main`), useful for any change.
```
node tools/catdog/pictures.mjs take before ../3d-editor/cat-dog   # the live page, from a checkout of main (or leave it out: out/page)
node tools/catdog/pictures.mjs take after                         # out/page, after your change and page.mjs
node tools/catdog/pictures.mjs compare before after               # names what differs; out/pictures/after/changed.jpg shows it side by side
```
- On a phone-sized window the picture's height isn't a whole number of dots, so a change of how it is placed shows as thin outlines. `WIDE=1` tells whether it is only that.
- `WIDE=1` takes them in a wide window, `SHARP=2` with twice as many dots, like a phone.
- `ONLY=first,cats` takes or compares only those stories; `list` names them. `all.jpg` in each folder has all pictures of it.
- An unchanged page gives the same pictures every time (checked 2026-12-29, three runs), so **every difference is real**. A turntable 1 cm to the side is found. Take before and after on the same computer.
- The page runs on a clock of its own and only the frames that are looked at are drawn. So this says nothing about speed, stutter or flicker between two moments.
- It presses the real buttons. What it knows of the page's insides is in `HOOKS` and the lines below it. When code moves, change it there and leave the moments alone, or before and after can't be compared.

## The controls: where new things go
(the user, 2026-12-28: "the ui will get more cluttered the more we add stuff on it, can you tidy it up") Laid out like the spirit paws page, the same in all three scenes. The player (scrubber, Play, Slow, Loop) is always there. Everything else sits in one of the tabs:
- **Moves:** poses and animations. A new animation is one more button in the Move row, three to a line; its own options get a row with a short name in front, like Hand.
- **Mix:** a dropdown for each end of the slider (the user, 2026-12-28), how much of each, Sweep, and the divide. They are the browser's own `<select>`, and **always hold two different characters (the user, 2026-12-29)**: who is at the other end, or can't be mixed with him yet ("coming soon"), is a disabled option, greyed out. Two of the same is an end of the slider; merged that way on the turntables, the slider starts there and can be moved. `mix` in `stage/cast.js` says which two can be mixed. The slider goes towards the character you want; Thin stays on the creature's left whichever end he is picked for. Another pair is loaded by the opening (`choose` in `open.html`), with a small "Working in the background…" in the corner of the scene, and takes over in the same tab and pose. Test: `node tools/catdog/mix-check.mjs`.
- **Tune:** numbers most people never touch (squash, waves, keyframes, Undo, Copy settings). Slide has nothing to tune yet, so the tab is hidden there. In the opening it also has **On their own**, the characters' own animations (see above).
- **Who:** the characters. The slots A and B go here.

**From the user's own recipes, asked for 2026-12-28:** slider rows as in Mixmo (name, value, ↺ at the far right, faded at its default; the slider alone below). The divider above the controls (`#split`, `the divider` in `page.html`) moves along to the open scene like the tabs and is remembered. Every resize draws at once, or the picture flickers. `open/touch.js`, in both pages: no double-tap zoom, and the iPhone's tick on buttons. Not on buttons in an area that scrolls (the open tab's page): there the switch would stop the scrolling. Test: `node tools/catdog/touch-check.mjs`. The tick, the zoom and the flicker themselves can only be felt and seen on a real iPhone.

Please add to a tab instead of adding a row above them. All tabs have the same height, so the picture doesn't jump. Tapping the open tab tucks the controls away. What has the class `shared` (the tabs, Divide, Who) is one element that moves along to the open scene. Test: `node tools/catdog/tabs-check.mjs`.

## How it works
- **The dog has the cat's chest, belly and hips** (the user, 2026-12-25), with his own white, spotted, smooth skin and his own head, arm, leg and tail: `catTrunk` in `tools/examples/merge.mjs`, used by the posed pair, the twins and the busts.
- **Width:** as wide as one character at the hips, flowing out to the shoulders (`TAPER` in `merge.mjs`). The busts stand straight when apart and take that shape as they merge (`slim` in `film.mjs`).
- **Halves:** `prep.mjs` builds each character as a pair with himself, right half (R, the viewer's left) and left half (L). **The twin is his real other half, not a flipped copy (the user, 2026-12-26)**: own spots, hair and head, only the pose is mirrored. Right goes with right and left with left, so every point still has a partner. In `match.mjs` and `slide.mjs` the R halves are mirrored to be matched, and the page mirrors them back.
- **Spots at the middle:** `after` in `half` (`merge.mjs`). Each half is moved outwards a little, so a spot near the middle came out twice. The second half now draws it where the first one has it, and the first one looks the same as before.
- **The second dog's head, neck, ears and tail have random spots of their own (the user, 2026-12-26: "they are exact duplicates")**: each of those is a whole one on both dogs, so both had the same spots. `tools/examples/second-dog-spots.mjs`, in the first dog's sizes and number. `SPOTS=7 ONLY=DogR node tools/catdog/prep.mjs`, then `slide.mjs` and `page.mjs`, gives other ones; the standard is `SEED` in `merge.mjs`.
- **The second Thin's and second Medium's heads are their own too (the user, 2026-12-26)**: `tools/examples/second-cats.mjs`. Thin: mask further down the left cheek, orange cutting into it on the right, half the brow mark, other brown patches on the neck. Medium: short forelock, ruffled hair on top, other forehead and cheek stripes.
- **Fur at the middle:** no lock crosses the line on a first half, as beside it is someone else. Next to himself that left a parting down the back (seen by the user, 2026-12-26), so a second half's fur runs `SEAM` past the line, above the hips (`close` in `sideBySide`).
- **Thin cat's left side has marks of his own (the user, 2026-12-26: "not symmetrical, for comparability")**: `tools/examples/thin-cat-sides.mjs`, from the shoulders down. Used only when his left half is built, so the merged pairs and his own entries in Examples don't have them.
- **Morph, not wipe:** `match.mjs` lays eyes, nose, ears, claws and the outline of the head on each other, so every point has a partner, about 3 mm off on average. `way.x` is the place along the sweep, the same for both. Near the line each point moves over to its partner, so at the line both are one shape, and each is drawn on its own side. Down an arm, a leg, a tail or an ear the line runs as a ring, root to tip.
- **Arms:** the two hold them differently, so the whole arm swings on shoulder, elbow, wrist and knuckles (`swing` in `stage/bodies/halves.js`), both characters' arms always in the same pose. Before, points went straight across and the arm was sheared near the line. Sitting, the cat and the dog hold the leg from different sides, so on the way the hand lifts over it: `lift` in `models` in `stage/cast.js`, metres for each pose. Too much of it puts Medium's hand into his belly.
- **Forearm and hand** share one wrist (`fitted`): each piece is laid exactly on both its joints, or the hand looks like a loose cuff. Each arm turns by its own numbers (`limb`).
- **Legs** (the user, 2026-12-26): in every pose the line runs from the hip down to the toe paws, after the body's line has crossed the hip, and **the toe paws and the fingertips are reached at the same moment** (the user; `HIP`, `TOES` in `slide.mjs`). They swing on hip, thigh, knee and ankle like the arms (`step`, `leg`). `when` in `models` in `stage/cast.js` sets when the arm and leg swing (start, length, and above 1 later in between), one for each pose, so that the hand holds the leg that is there. Look from underneath too: the short piece at the hip goes with the thigh, or the inside of the thigh crumples in "Sit, knees out".
- **Eyes and nose** also mix their colours. **Whiskers, fur, claws and glasses** sink into the skin and grow out of it.
- **Room for two heads:** `APART` in `prep.mjs`; the ear turns were found by `rest-ear.mjs`.
- **Busts:** the two bodies are now the same shape, so once merged both skins lie in the same place. The hidden one is tucked 5 mm under, or the spots flicker.
- **The two cats** (2026-12-25). Who is who is in `pairs.mjs`; in the code the one on the viewer's left is always Cat and the other one Dog. What this pair needs that the dog didn't:
  - Both keep their own bodies and their own hunch (`FITS` in `merge.mjs`). Medium's face hangs lower than his shoulders, so the cut slopes down in front (`slope`, MATHS.md), and the bones say what is head, not the height (`byBone`).
  - Merge scene: Medium is much broader, so Thin does most of the walking and they touch at the line (`odd`, `far` in `film.mjs`), and each body draws back to the line as they join (`cut`), or Medium's far shoulder would stick out of Thin's side.
  - Medium has no opening mouth, so only his head, ears and eyes act.
  - Soft divide: no spots, and no extra colour in the middle, which turned two oranges into neon.
- **Another pair:** a `fit` and a `half` in `merge.mjs`, an entry in `PAIRS` there and in `pairs.mjs`, the same half in `squish/bust.mjs`, and an entry in `models` and in `pairs` in `stage/cast.js`. Check that `marks` in `match.mjs` finds the eyes, nose, ears and claws.
- Rough spot: a few crumbs at the fork of the necks in the first few percent, seen only close up.
