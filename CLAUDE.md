# 3D Editor

A browser sculpting app, used mostly on an iPhone. Static files, no build step. See README.md for the layout.

## Making or fixing a character, or anything from a picture
Follow **tools/README.md**, every step, whatever model you are. In short: `npm install`, measure the drawing with `tools/measure.mjs`, write the recipe with `tools/kit.mjs`, and repeat `tools/compare.mjs` until it passes. It runs the real app for you.

- Don't write your own preview renderer, and don't judge proportions by eye.
- Don't say a model matches the drawing unless `compare` passed and you looked at `compare.png`, `face.png` and `app.png`.
- In your reply, give the front, side and back scores.

The recipe format is in MATHS.md. How the app and its reference images work is in .claude/agents/3d-editor.md.

## Changing the app
- Run `npm test` before pushing (`CHROMIUM=/path` uses an installed browser). `main` is the live site.
- Fetch first: other sessions push here too.
- The user is an artist, not a coder. Explain in plain steps with the exact button names.

@tools/README.md
