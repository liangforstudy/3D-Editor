# Animate tab

How to use it: [the guide](guide.md#animate). This page is how it was built.

Built 2026-12-25 on branch `play-sliders`, and merged into `main` for the live app the same day with the user's yes, after the growing spots. The user tried the test page and said it works. The test page, https://liangforstudy.github.io/3D-Editor/play/ , is an older copy.

## Asked for by the user
- Limbs draw in first, then the hands and paws. Once those are fully inside, magic ghost hands and paws appear in their places.
- Slither is the first animation. She slithers fully retracted, with no ghost feet, leaning forward.

## As built
- `js/animate.js` is the tab: a button per animation, Play/Pause, Stop, Position, Speed, and Move along (the floor slides back). It only shows a pose (`R.preview`), so nothing saved changes and there is no undo step.
- An animation is data saved with the character: name, length, evenly spaced joint turns, root moves, slider values, travel. `animAt(anim, 0 to 1)` in `js/morph.js` gives the pose at any moment, so play and scrub match, and a video export could use it too.
- Starting from another form, the sliders get there first, then the movement eases in.
- Recipes: `animations`, `ends`, `grow` and `after` are explained in [MATHS.md](../MATHS.md). Slither is made in `tools/examples/snow-leopard.mjs`.
- `js/change.js` has the order for "Play all sliders": sliders marked `after` wait for the rest.
- Tests: group `animate`.

## Not built
- Blending from one animation to the next, making animations by hand in the app, video export.
- The Dalmatian's walk and sits (see [his plan](../plans/dalmatian-all-fours.md)) can use this format.
