# Join test

https://liangforstudy.github.io/3D-Editor/experiments/join/

A test for [Character Merger](../../cat-dog/): two whole characters whose skins become one wherever they touch, at any angle, while you drag them. No animation. Six ways: side by side with **Arms out** or **Palm to palm**; front and back with **Dog in front**, **Cat in front**, **Back to back** or **Face to face**. **Slide** has half cat, half dog in the middle and snaps there; all the way they vanish into each other, in all six ways. They only move along the line between them. The rule and the plan: [`plans/one-body.md`](../../plans/one-body.md), "The rule for joining".

Made from the branch `merging-characters`, `tools/catdog/join/`. Don't edit it here: change it there, run `blocks.mjs` and `page.mjs`, and copy `out/join/` here. It has its own models in `models/`: since 2026-12-30 the Thin cat and the Dalmatian with their newest heads, and the cat's newest shoulders and straight back (`tools/examples/new-heads.mjs` on that branch). `cat-dog/` and `experiments/one-body/` still have the older ones.

One finger moves someone or turns the view; two fingers zoom and pan. With a mouse: the wheel, and the right button or Shift.
