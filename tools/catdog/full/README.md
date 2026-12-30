# Full body: the cat and the dog merge as whole characters

The third tab of the cat and dog page. The Bust tab stays as it was (the user, 2026-12-28).

- `whole.mjs` both whole characters, from the same recipes as the merged pair (`both` in `half`, `tools/examples/merge.mjs`)
- `prep.mjs` builds and packs them: `out/full/cat-dog.json`
- `scene.js` the scene. `acting.mjs` puts the busts' timing, faces and squash and stretch into it from `tools/squish/film.mjs`, so there is one copy of those
- `BODY` in `scene.js`: arms, bows, dips, tails and steps for each of the six animations. `POSE`: the arm poses

## The user's rules (2026-12-28)
- **Inner arms:** squashed flat like pancakes between the bodies, then sunk in. While flat they stay hidden between the two; the flat look is never shown.
- **Pulling apart:** the hands come out last. They stay sunk in the other one's side while the arm straightens, and the fingertips slip out at the end.
- **Inner legs:** the user's sergal life cycle from Mixmo, backwards. They join into one third leg, half cat and half dog, **with its paw**. It lifts and swings out behind as a third tail, and by then the paw is absorbed. It shrinks to a stub and sinks in.
- **The third tail is split exactly down the middle.**
- **First time:** they push at each other's head and body with the free arm.

## Two Thins (2026-12-29)
`FULL=two-thins` in front of `prep.mjs`, `stills.mjs`, `check.mjs`, `jumps.mjs` and `speed.mjs`. In the code the one on the viewer's right is still called Dog or D; what only a Dalmatian does hangs on `dog` (from `kind` in the file), and `PAIRED` is off when both are the same.

**The Mirror (2026-12-29)** is their 1st time: `mirror.js`, whose first lines say what happens when. `acting.mjs` puts it in the place of the cat and dog's 1st time when both are cats (`TWINS`). After the palms the hands go up between the chests (`folded`), so the flat arms are never seen. `puff` makes a tail thick. The other five animations are still the cat and dog's.

**1 head (the user's idea, 2026-12-29), cat and dog only:** one absorbs the other, in three pieces (the user: "use the mix slider to absorb cleanly"; before that the winner's skin crept over the other one here).
1. Here: they become one body and have a tug of war (`tug` in `absorb.js`; 6 the cat wins, 8 the dog; 7 and 9 the same backwards and faster).
2. In Mix's scene (`single` in `../stage/bodies/halves.js`): the line runs to the winner's end, and while it slides down the arm the two matching heads slide together (`TOG` in the shader).
3. Here again: the winner by himself looks down, feels his body and looks at us (`alone`; 10 the cat, 11 the dog).
`absorb` and `release` in `page.html` put them together and take them apart. The glasses are a piece of their own on the way from one face to the other (`specs` in Slide, `uGlass` here, `FIT` in both: keep them the same): they never fly and don't sink in (the user). `prep.mjs` marks them in `K`; files made before that don't work with it.

A video of one animation: `FULL=two-thins node tools/catdog/full/film.mjs out.mp4 0`.

## Checks
```
node tools/catdog/full/stills.mjs a.jpg 0:3.4,0:9.5@30     # scene:second, @turns the view
PARTS=1 node tools/catdog/full/stills.mjs ...              # every body part in its own colour (the user's tip), to see what goes through what
node tools/catdog/full/check.mjs                           # how deep arms go into bodies or each other, every tenth of a second
node tools/catdog/full/jumps.mjs                           # the fastest joints, to find jumps
node tools/catdog/full/speed.mjs                           # how much work each animation is
```
Speed: the frame rate dropped in the 1st time (the user's iPhone, 2026-12-28), because the dog's shading was worked out from his shape for every point on every frame while he changes to the shared body. Now that is done once when the page loads (`aN`).

It was still slow, worst while orbiting (the user, 2026-12-28). `lighter.mjs`: the triangles are stored in an order that lets the graphics chip work out each point about once, not twice, and the shadow uses a rough version. In all, points worked out per frame went from about 960,000 to about 370,000. `sharp` in `../merge.js` lowers the sharpness (80%, then 65%) while a moving picture takes more than 24 ms a frame, and puts it back when it stands still.

Known: up to 8 cm for the dog's upper arm close to the shoulder at 2.8 s of the first pull apart; a ragged fold in the dog's armpit when he pushes hard. Not tried on an iPhone by Claude.
