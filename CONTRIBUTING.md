# Contributing

This app is built by an artist working with AI coding tools, and contributions made the same way are welcome. You don't need to write the code yourself: you need to know what you want, try it on a phone, and check what your AI tool tells you.

## How we work

- **Describe what you want in plain words.** What you tap, what should happen, what it looks like. Your AI tool turns that into code.
- **Keep the app touch-first.** Every feature must work by touch on an iPhone as well as with a mouse. Buttons at least 44 px, text fields 16 px (so iOS doesn't zoom), no browser pop-ups: confirmations are shown in the page.
- **Build it cleanly.** Don't bolt a feature on. If it doesn't fit the code as it is, say so and suggest a tidy-up first.
- **No GPL code.** The app is MIT. Write things from scratch, or use code under MIT or a similar licence and name where it came from.
- **One change per pull request**, with a screenshot or short video from a phone.

## Working with an AI tool

1. Fork the repo and clone it. Open the folder in your AI coding tool (Claude Code, Cursor, Codex or another).
2. The tool should read [CLAUDE.md](CLAUDE.md) first: it holds the house rules (tests, test versions, how to make characters). Tools that look for `AGENTS.md` or another file can be pointed to it.
3. Ask for one thing at a time, and try it before asking for the next.
4. Run it yourself: `python3 -m http.server` in the folder, then open http://localhost:8000. On a phone on the same Wi-Fi, use your computer's address instead of `localhost`.
5. Before you open the pull request, have the tool run the tests (below) and tell you what passed.
6. In the pull request, say **which AI tool and model** you used, what you asked for, which tests ran and how long they took.

**Check its claims.** If your tool says a model "matches the drawing" or a bug "is fixed", look for yourself. For characters, `tools/compare.mjs` gives real scores ([tools/README.md](tools/README.md)).

## Tests

`npm install` once. Then:

- `npm run test:touched` runs only the tests for the files you changed. Use this.
- `npm run test:list` shows every group and about how long it takes; `npm run test:some -- rig sculpt` runs the groups you name.
- `npm test` runs everything (about 19 minutes). Only when a change really reaches every part of the app.
- Only docs or pictures changed: no tests needed.
- `CHROMIUM=/path/to/chrome` uses a browser you already have.

If a test fails, fix the app, not the test, unless the behaviour is meant to change.

## Adding an example character

1. Put the recipe in `examples/` (the format is in [MATHS.md](MATHS.md)).
2. Add a line to `examples/index.json` (character, name, recipe, picture). No code needed. `character` is the folder it goes in; put a new version **above** that character's older ones, as the first is shown as the latest.
3. Make its picture in the real app: give it a camera in `tools/thumb.mjs`, then `node tools/thumb.mjs <name>`.
4. A finished 3D file works too: a `.glb` in place of the recipe opens as it is, without a pop-in. The soda cup is one.
5. For a picture on the front page, `node tools/thumb.mjs <name> docs/images/<name>.jpg 720 front`. `front` shows everyone at the same scale.

## Trying something without changing the live app

`main` is the live site. For a bigger feature, work on a branch and make a test version beside the app:
`node tools/make-copy.mjs <name> <checkout of main> [branch]`. It appears at `liangforstudy.github.io/3D-Editor/<name>/` with its own gallery. Don't edit those folders by hand: change the branch and make the copy again. New saved-data names go through `key()` in `js/site.js`, so a test version never touches real projects.

## The roadmap

Pick something from [ROADMAP.md](ROADMAP.md), or open an issue first for a new idea. When an item is finished, move it to [DONE.md](DONE.md) in the same commit, with the date.

## Where things are

Static files, no build step. three.js comes from the jsDelivr CDN.

- `index.html`, `css/`: the page
- `js/main.js`: gestures and toolbars. All canvas input goes through here
- `js/engine.js`: the mesh engine (half-edges, BVH, dynamic detail, brushes, undo), ported from sculpt-phase3g
- `js/objects.js`: the object list and scene undo; `js/model.js`, `js/rig.js`, `js/morph.js` (sliders and poses), `js/spots.js` (spots that grow with a pose or in the pop-in), `js/spot-tool.js` (adding them by hand), `js/overlay.js`; `js/change.js` (plays sliders), `js/animate.js` (Animate tab), `js/lively.js` (faces easing and blinking), `js/swing.js` (hair that swings)
- `js/io.js`: workspaces and files; `js/projects.js`: saving, opening and the gallery
- `js/maths.js`: builds recipes; `js/building.js` runs a build in a worker (`js/maths-worker.js`) and picks it up again if iOS closed the page
- `js/mathsmode.js`: Sculpt the maths; `js/warp.js`: what a brush does to the numbers; `js/rough.js`: the quick skin; `js/areas.js`: painted areas
- `js/popin.js`, `js/grow.js`, `js/player.js`: shapes popping in, where they grow from, and playing them
- `js/finish.js`: see-through, shiny and metal surfaces; `js/label.js`: a printed picture on an object; `js/chibi.js`: the chibi twin; `js/refs.js`: reference images; `js/haptics.js`: the tick on taps
- `js/site.js`: tells the live app from a test version
- `examples/`: example recipes and pictures; `tools/`: measuring drawings, building and scoring characters, pictures
- `tests/`: the tests, grouped by part of the app (`tests/pick.mjs`)
- `plans/`: written plans for bigger features
- `docs/`: the guide, and notes on how things were built ([Animate tab](docs/animate-tab.md), [building characters with Opus 4.8](docs/building-characters.md))
- `viewer/`: the standalone DAE / FBX viewer

Every geometry edit goes through the engine's shared paths (`updateLocal`, `recordBegin/End`, `snapshot/commit`), or normals, picking and undo fall out of sync.

## Licence

By contributing, you agree your work is shared under the [MIT licence](LICENSE).
