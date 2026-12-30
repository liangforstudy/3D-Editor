# PLAN: one room for Character Merger

The user, 2026-12-29: "can you make the character select / merge scene and the slider / mixer scene share the same room and use one interconnected system? So that we can add on more stuff on top of them? Let's plan first, I'll let the next agent do this task."

**Status: steps 0 to 3 done (2026-12-30), step 4 waits: first comes [one body](one-body.md), which takes away the models that step 4 would have to direct. The user has tried step 3 and noticed the fade between the models; that is what one body is for.** Page: [Character Merger](https://liangforstudy.github.io/3D-Editor/cat-dog/). Source: branch `merging-characters`, `tools/catdog/`. Read `AGENTS.md`, then `tools/catdog/README.md` and `tools/catdog/full/README.md` on that branch. What the page should do next is in [merge any two](merge-any-two.md); this plan is only about what it stands on.

## The goal
One place that the camera moves around in, from the first turntable to the last slider. Choosing, merging, absorbing, mixing and pulling apart happen in the same room, on the same floor, in the same light, with nothing swapped behind a fade. A new character, animation, room, button or effect is one entry in one list.

## How it is today (measured 2026-12-29)
Two pages, one inside the other. `index.html` is the opening. It loads `app.html` in an iframe **for each pair**, and they talk through about ten functions (`F.cue`, `play`, `pull`, `leave`, `choose`, `picked`, `mix`, `rest`, `carryOn`, `bye`, and `parent.OPEN`).

| Scene | Code | Room | What it draws |
|---|---|---|---|
| Turntables | `open/open.html`, `open/moves.js` | dark 0x3a4249, fog, two wooden turntables, warm sun | light models with bones (idles, dizzy) |
| Merging, tug of war | `full/scene.js`, `mirror.js`, `absorb.js`, played by `merge.js` | the same dark room, written out again, one big turntable | whole bodies that melt together |
| Mix, sitting, 1 head slider | `startSlide` in `page.html` | light grey 0x59636b, plain floor, white sun, no turntable | two halves each, that morph across the line |
| Bust | `squish/film.mjs`, `gpu.mjs` | its own | busts. Not reachable from the opening |

- **3 WebGL canvases are alive with one pair loaded, 4 with two pairs.** Each has its own renderer, lights, shadows and shader programs, and every iframe loads the 241 KB page again.
- **The change of room is acted, not real.** `G.shot`, `HERE`, `THERE` and `aim` in `scene.js` blend one room's colours into the other's while two canvases crossfade (`land`, `pull`, `toMix`, `fromMix` in `page.html`).
- **`who`, `P` and `FAMILY` are fixed when the page loads.** That is why another pair needs another iframe.
- **Who can do what was written in five places** (one since step 1)**:** `PAIRS` (open.html), `WHO` and `needs` (page.html), `pairs.mjs`, `whole.mjs`, and `n===3` for "the cat wins".

## The new shape
One page, one canvas, one renderer. Five parts, each in a file of its own.

1. **Stage** (`stage/stage.js`): the only renderer, scene, camera, lights, floor and turntables. Knows nothing about cats. **One room with two lighting profiles (the user):** `LIGHTS.dark` from the turntables and the merge, `LIGHTS.light` from today's Mix. A profile is the colours, lights, fog and floor colour; `stage.light(name, seconds)` glides from one to the other. `HERE` and `THERE` in `scene.js` already hold both sets of numbers. Props, like the turntable, are separate from the light: `stage.prop('turntable', on)`. The camera has named **shots** in `SHOTS` (choose, merge, party, mix, sit) and glides between them. The menus tell it how much of the window they cover (`setViewOffset`, as now).
2. **Cast** (`stage/cast.js`): one list of characters (name, file, size, what he wears) and one of pairs (what they can do: film, 1 head, mix, fold; how the line runs; what the words say). Everything else asks this list. It replaces the five places above.
3. **Bodies** (`stage/bodies/*.js`): the three kinds of model, each behind the same few functions, all in the one scene:
   `load(pair)`, `show(on)`, `at(state)` (put him exactly there), `stance()` (where he stands and how, for handing over), `free()`.
   `table.js` from open.html and `moves.js`, `whole.js` from `full/scene.js`, `halves.js` from `startSlide`. **Keep the three models and their shaders.** Making them one model is a different, much bigger job, and isn't needed.
4. **Director** (`stage/director.js`): the only thing that knows what comes next.
   `choosing -> meeting -> merging -> merged (2 heads) -> apart`, with `tug -> absorbing -> single (1 head)` beside it. Each state has `enter`, `tick`, `leave`, a shot, a room, and which menus show. **Skip** and the first-time counting live here once, instead of in `hurry`, `rush`, `FULL.skip` and `next`.
5. **Menus** (`stage/menus.js`): Moves, Mix, Tune and the turntables' panel, made from lists. A button belongs to a state and calls the director. No `f-` copies of the controls.

**Adding things afterwards**

| To add | Do this |
|---|---|
| a lighting profile | one entry in `LIGHTS` |
| something in the room | one prop with its own switch |
| a character or a pair | one entry in the cast, and his files |
| an idle | one entry in `CLIPS` (`moves.js`, as now) |
| a merge like the Mirror or the Impostor | one script file, named in the pair |
| a step in the story (glasses switches, splitting only the heads, grooming) | one state or one button in its list |
| an effect (confetti, stars, water) | one file with `start`, `tick`, `stop`, added to the stage |

## Steps
Each step leaves the live page working and is published by itself. Show the user each one.

- [x] **0. Pictures to compare with** (2026-12-29). `tools/catdog/pictures.mjs` on the branch: 59 pictures at fixed moments, about 5 minutes, then a comparison that names every difference. An unchanged page gives the same pictures each time. **Run it before and after every step**, how is in `tools/catdog/README.md`, "Pictures before and after a change". It doesn't see stutter or a flicker during a hand-over, nor Tune, Light mode, wide windows and changing pairs inside Mix: the page's own tests or your eyes are needed there
- [x] **1. One cast** (2026-12-29). `tools/catdog/stage/cast.js`: characters, models and pairs, and the questions the pages ask it (`pair`, `mix`, `apart`, `winner`...). Both pages, `page.mjs`, `pairs.mjs` and `whole.mjs` use it. How bodies are built stays in `pairs.mjs`, `whole.mjs` and `merge.mjs`. The pictures are the same, but for the **Front** button, which no longer shows when he only sat down
- [x] **2. One stage** (2026-12-30). `tools/catdog/stage/stage.js`: the turntables and the whole bodies stand in it, how is in `tools/catdog/README.md`, "The room". The page inside the page still does Mix. **For step 3:** three.js can't draw models made in another page, so `halves.js` has to load them in the opening, as `bodies` in `open.html` does now. `aim` and `LIGHTS.light` already hold Mix's camera and light. The whole bodies are still in `full/scene.js`, not in `stage/bodies/`; moving the file can wait
- [x] **3. Mix moves in** (2026-12-30), but for the page inside the page, which now holds only the menus and goes with step 4. One canvas whatever is loaded; Mix's body is `tools/catdog/stage/bodies/halves.js`. How the room and the hand-overs work: `tools/catdog/README.md`, "The room". What was planned: `startSlide` becomes `halves.js`, on the same stage, in the same room as the merge, with the lighting switch and the turntable switch. The iframe and the crossfades go: `G.shot`, `HERE`, `THERE`, `land`, `pull`, `toMix` and `fromMix` become camera moves. This is the big one
- [ ] **4. One director and one set of menus.** Delete what steps 2 and 3 left behind. The page inside the page goes: `P`, `who` and `FAMILY` in `page.html` are still fixed when it loads, so its menus have to learn to change pair. `app.html` must go on working for Bust
- [ ] **5. Prove it.** Add one small thing using only the lists, such as a third lighting profile, and write down in the README how it went

## Watch out for
- **Hand-overs must be exact.** The three models only match at certain moments: the turntable character and the merge's first moment (`bake.mjs` catches it from the scene's own shader), and the merged body standing with Mix at 0. Swap there and only there, in one frame. If two models are visible together they flicker.
- **The skins look different in the two rooms today**, because the light does. Both profiles are kept, so each has something to match: Mix in `light` against today's Mix, the merge in `dark` against today's merge. New are the merge in `light` and Mix in `dark`: show the user those.
- **Without the turntable the floor must come up to the feet.** Today the merge's floor lies 5 cm lower and `aim` lifts it on the way to Mix. Feet, seats and tails stay where they are, only the floor moves.
- **The graphics chip's limits.** The whole bodies use 13 of 16 attributes and the fold 15. Nothing can simply be added per point.
- **Programs are compiled in the background** (`WARM` in `open/heavy.js`), or the turntables stutter on a GTX 1050. One renderer means all of them are compiled in the same one: keep it gentle, one model a frame.
- **Memory (iPhone).** The iframes also cleaned up: removing one freed everything. Now every body needs a real `free()`. Load one pair at a time, keep Light mode and the way it switches itself on after a crash. Before, on 2026-12-28: about 465 MB at most while loading, then 230 to 380 MB. It must not get worse.
- **Globals.** `scene.js`, `gpu.mjs` and `film.mjs` put things on `G` or `globalThis`, and `startSlide` reads `P` and `who` directly. Each body must work twice in a row with different pairs.
- **1 head** hands over between two bodies four times (`absorb`, `release`, `single`, `FIT` in two places). It is the best test of the new system, and should end up as one short script.
- **Names people already have saved:** `cat-and-dog-merges`, `-merges-thins`, `-heads`, `-light` and the Tune settings (`full-body-squash-and-waves-2`). Keep them. Old addresses (`#dog-merge`, `/merging/`, `/twins/`) must still open something sensible.
- **Work from other sessions lands on this page often.** Tell the user when you start and when you finish, and rebase daily. A half-moved page on the branch would block everybody else, so finish each step before the next.

## Must stay as it is (decided by the user)
- Splash, two turntables, swipe to change, press Merge. The merge begins when they touch. Confetti from the bottom corners the first time.
- The two walk round each other when they stand on swapped sides, and stay there after pulling apart.
- Pull apart gives what the line says.
- The menus fly in while the camera glides. The divider, the slider rows and the tick on iPhone are the user's own Mixmo recipes.
- 1 head: tug of war, the Mix line, the two matching heads slide together, he looks down and then at us. The glasses never fly and never sink in.
- The Bust scene is kept as busts.
- Spun turntables make them dizzy.

## Done when
- One canvas and one renderer on the page, whichever pair is chosen, and no iframe.
- Going from choosing to Mix and back never leaves the room. The two lighting profiles and the turntable switch work, and are remembered.
- The pictures from step 0 match, each in its own profile.
- All the page's tests pass: `absorb-check`, `thins-check`, `moves-check`, `check` (in `open/`), `mix-check`, `tabs-check`, `touch-check`. They reach into the iframe with `p.frames()`, so each needs changing in step 3: change how they find things, not what they expect. Together they take about 45 minutes here, so run them in the background.
- The user has tried it on their iPhone and on the laptop with the GTX 1050.

## Decided by the user (2026-12-29)
- **One room with two lighting profiles,** the ones from both of today's rooms.
- **The turntable can be hidden in Mix with a switch.**
- **Bust stays as it is:** in the old `app.html`, not linked, not part of the new system. So keep `app.html` working for it.

- **Going into Mix it switches to light** (2026-12-30). Dark can be picked there, in Moves, **Room**; that is remembered for Mix only.

## Chosen by Claude, the user can still say otherwise
- The turntable starts out shown in Mix, also when he sits. Feet and tails have room on it in both sitting poses.
