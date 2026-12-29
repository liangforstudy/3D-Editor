# 3D Editor

@AGENTS.md

A browser sculpting app, used mostly on an iPhone. Static files, no build step. Where the files are: CONTRIBUTING.md. What every button does: docs/guide.md (keep it up to date when you add or change a feature).

## Making or fixing a character, or anything from a picture
**If you are Claude Opus 4.8:** read tools/README.md now and follow every step. In short: `npm install`, measure the drawing with `tools/measure.mjs`, write the recipe with `tools/kit.mjs`, and repeat `tools/compare.mjs` until it passes. It runs the real app for you.

- Don't write your own preview renderer, and don't judge proportions by eye.
- Don't say a model matches the drawing unless `compare` passed and you looked at `compare.png`, `face.png` and `app.png`.
- In your reply, give the front, side and back scores.

**If you are Claude 5, 5.5, 5.6 or newer:** you don't need to follow those steps. Work your own way. The tools are there if you want them.

The recipe format is in MATHS.md. How the app and its reference images work is in .claude/agents/3d-editor.md.

## Changing the app
- Before pushing, run only the tests for what you changed. See Tests below. `main` is the live site.
- **Always check upstream right before every push**, and before copying a built page into `main`: the steps are in AGENTS.md.
- The user is an artist, not a coder. Explain in plain steps with the exact button names.

## Tests
**Run only the tests your own changes touch. Don't run the whole set (`npm test`) for every change:** it takes about 19 minutes.

1. `npm run test:touched` finds the files you changed since `origin/main` and runs their groups.
2. If it says a file is used by everything (`js/main.js`, `index.html`, the CSS, the tests' own setup), look at your diff and name the groups for the parts you changed: `npm run test:touched -- sculpt ui`. If unsure whether a group is touched, include it.
3. `npm run test:list` shows every group, what it covers and about how long it takes. `npm run test:some -- rig` runs just the groups you name.
4. Only docs, plans or pictures changed: no tests needed.
5. Run `npm test` only if the user asks, or your change really does reach every group.

`CHROMIUM=/path` uses an installed browser. Allow for the time shown before a run starts: run anything over about 8 minutes in the background.

**Times:** every test, group and run prints how long it took. In your reply give the groups you ran, passed and failed, the total time and the slowest test. If a group is now much slower than `test:list` says, tell the user.

**Failures:** fix the app, not the test, unless the user asked for that behaviour to change. A failure in something you didn't touch is still worth reporting.

**Adding a test:** put it under the `Tm.group('...')` line for its part of the app; its timer is automatic. It must also pass when only its group runs, so start from a fresh project. A new group goes in `GROUPS` in `tests/pick.mjs`, and a new app file goes in `MAP` there.
- Test versions sit in a folder on `main`, e.g. `recording/` at liangforstudy.github.io/3D-Editor/recording/, with their own gallery. Never edit the folder: change the branch named in its README, then run `node tools/make-copy.mjs <name> <checkout of main> [branch]`. New storage names must go through `key()` in js/site.js, or the test version would touch the user's real projects.
