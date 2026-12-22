# 3D Editor

A browser sculpting app, used mostly on an iPhone. Static files, no build step. See README.md for the layout.

## Making or fixing a character, or anything from a picture
**If you are Claude Opus 4.8:** read tools/README.md now and follow every step. In short: `npm install`, measure the drawing with `tools/measure.mjs`, write the recipe with `tools/kit.mjs`, and repeat `tools/compare.mjs` until it passes. It runs the real app for you.

- Don't write your own preview renderer, and don't judge proportions by eye.
- Don't say a model matches the drawing unless `compare` passed and you looked at `compare.png`, `face.png` and `app.png`.
- In your reply, give the front, side and back scores.

**If you are Claude 5, 5.5, 5.6 or newer:** you don't need to follow those steps. Work your own way. The tools are there if you want them.

The recipe format is in MATHS.md. How the app and its reference images work is in .claude/agents/3d-editor.md.

## Changing the app
- Run `npm test` before pushing (`CHROMIUM=/path` uses an installed browser). `main` is the live site.
- Fetch first: other sessions push here too.
- The user is an artist, not a coder. Explain in plain steps with the exact button names.
