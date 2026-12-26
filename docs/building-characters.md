# Start here (Opus 4.8 only): building or fixing a 3D Editor character

**This page applies to Claude Opus 4.8 only.** If you are Claude 5, 5.5, 5.6 or newer, you do not need to follow it. Work your own way; the tools are there if you want them.

Opus 4.8: for any task that turns a picture into a 3D Editor model, or changes one:

1. Clone github.com/liangforstudy/3D-Editor and read [CLAUDE.md](../CLAUDE.md) and [tools/README.md](../tools/README.md) before anything else. Reading only [MATHS.md](../MATHS.md) is not enough: it is just the file format.
2. Run `npm install`, then `node tools/measure.mjs` on the drawing.
3. Write the recipe with a script that uses `tools/kit.mjs`. `tools/examples/dalmatian.mjs` is the worked example.
4. Run `node tools/compare.mjs` and fix the recipe until it prints NUMBERS PASS. It opens the real app in Playwright, so don't write a separate preview renderer.
5. Open compare.png, face.png and app.png and check every feature against the drawing.
6. Give the front, side and back scores in the reply. Never say a model matches without them.

Why this exists: a model once read only MATHS.md, judged the picture by eye with its own rough renderer, and said the result matched. It scored 78% front, 64% side and 78% back. The same drawing built with measurements scored 95%, 94% and 96%.
