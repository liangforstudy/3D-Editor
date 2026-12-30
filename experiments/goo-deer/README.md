# Goo deer

https://liangforstudy.github.io/3D-Editor/experiments/goo-deer/

The deer (`examples/deer.json`) melts on a hot day. Then the Dalmatian mops her up, wrings her into a bucket, and she comes out whole. Steps 1 to 3 of [the plan](../../plans/goo-deer.md).

He is filled with about 3,700 drops. Each has its own warmth: cool ones are carried by his bones, warm ones follow loosely, hot ones let go and are goo for good.

| File | What it does |
|---|---|
| `pack.mjs` | makes `deer.bin` from the recipe: a lighter skin, bones, two faces, the drops. Run it again after changing the deer |
| `deer.js` | reads `deer.bin`, works out where the bones are |
| `act.js` | what he does: squints, gets fed up, sits, walks where it is steered (`move`), and inches along like a slug once its legs are gone. His lowest solid bit stands on the floor, so he comes down as his legs go |
| `goo.js` | the melting. Heat, thick goo, the floor. No drawing in it, so the tests run it by itself |
| `hooves.js` | pins each hoof to the ground until it lifts, and bends the leg to reach it. Works on stumps |
| `ground.js` | paint that lies on the ground, as a picture seen from above, 1 cm to a dot. Only where paint moves is it painted again |
| `drips.js` | beads that run down the steepest way, hang and fall. No ripples (the user: paint, not water) |
| `draw.js` | the picture. The deer and the drops are drawn together, the goo is smoothed into one skin on the graphics chip, then lit |
| `pack-dog.mjs` | makes `dog.bin` from `examples/dalmatian-face.json`: skin, bones, 14 face sliders, which pad each point of his soles belongs to. Run it again after changing him (his mouth, say), and raise `dog.bin?v=` in `main.js` |
| `dog.js` | reads `dog.bin`, and mixes his face sliders |
| `helper.js` | what the Dalmatian does, one `case` per part of the act: enter, feel, notice, jump, ohno, reach, pull, steps, lay, mop, look, mop, rise, then at the bucket fetch, squat, wring, toss, peek, alarm, kick, stare, miss, check, give, end, tidy, putback, fold, proud, palm, leave. Also his feet, hands and where he mops next |
| `shots.js` | the camera script of the rescue: what each shot shows, from where, and whether it cuts or glides |
| `towel.js` | the towel: cloth of 22 x 15 points that hangs, lies and soaks up paint |
| `bucket.js` | the bucket: where it stands (`SPOT`), the paint in it, the streams, how it tumbles |
| `cone.js` | the ice cream: held, flying, lying in the paint, knocked over by the edge of the towel, under it (the towel arches over it, `arch` in `towel.js`) and pressed flat, in the towel. Never in the bucket (the user): it is inside her by then |
| `draw-bucket.js` | draws the bucket, what looks out of the paint: only her real eyes with lids and brows (the Angry face, smaller) and a tuft of hair (`TUFT`, `SINK`), no head, as the user asked, the ice cream before that, and the dab of paint for her nose |
| `draw-dog.js` | draws him, the towel's loops (7 thin layers) and the paw prints |
| `main.js` | the page |

- **Colours** (`TONES` in `goo.js`): every drop is one of five and keeps it. Where two meet, the stronger one wins, so edges are crisp and nothing mixes. The user asked for this
- **How it melts** is mostly one line in `goo.js` (`warm`, `floor`): `skin` melts the coat first, so it runs like paint. More `floor` and less `skin` makes him sink like a snowman, which the user didn't want
- **Spots and edges:** `edges(blend, width, spot)` in `draw.js`. Sizes are in centimetres on the ground, never in dots on the screen: that is what made spots disappear when zooming out
- **Eyes:** the lids turn round the eye, and `act.js` never lowers them past a tired look except to blink. An eye that shows only white looks like a zombie, which the user didn't like, so `look` in `draw.js` turns both eyes towards the viewer
- **The pocket in his side** isn't modelled yet. The user wants it as part of his skin, like a kangaroo's pouch. `POCKET` at the top of `helper.js` says where: his right side, `[-.158, .9, .045]` as he was built, moving with the bone Hips. His right hand goes in from above and the towel comes out there. If the pocket ends up somewhere else, change only that line
- **How he finds the paint:** `survey` counts the drops in each square of 8 cm. With that he picks the best place in the paint for each footstep on his way out (`want` in `lift`), and the push that takes along the most paint for its time (`choose`)
- **Feet and paint:** a foot that lands squeezes the paint outwards, and each of its five pads takes the colour under it. In the paint each pad presses a dip that stays until the towel takes that paint away (`dents` in `helper.js`, drawn by `press` in `draw.js`; the user asked for paw prints in the paint). On clean ground the pads leave prints that get fainter. A foot that is down never moves: his hips drop as far as the leg needs. His feet always take turns, also while he mops, and one of them is always on the ground: the foot in the air keeps aiming at where he will be, and hurries if the other one falls behind (`walkFeet`, `aim`)
- **Mopping** is two whole rounds (`A.pass`), as the user asked. The first leaves dry streaks (`streaks`), in the colours the towel is picking up at that spot, that thin out along the way. He looks round, isn't happy, and the second round takes them all away
- **After the rescue** she is an ordinary deer (the user: whole at once, not a blob, no wobble) until he is done with her. Then she melts again as always (`free` in `helper.js`), and the whole story starts over. He puts the bucket back, takes his towel, turns round, sees her and slaps his forehead (`palm`; on a mild day she isn't melting yet after 11 seconds, and he just goes). `actor.shoot` lets her leap out of the tipped bucket like a rabbit, from the user's sketch: head first and straight out along the way the bucket points, ears folded back, front legs tucked against her chest until her shoulders are through, hind legs last, startled (the user's paintover). She is whole all the time and as thick as the mouth allows: what is still inside is held together by it. Her front flies ahead, her back stretches up to 1.6 times (`rubber`; not her head and ears), and her hind legs trail straight behind until they catch up. Her head keeps the direction of the shot until she comes down, and she keeps her speed in the air (`SHOT`), then runs it off in a few quick steps (the user) in the shader (`pit` in `draw.js`). While he is busy with her (`actor.busy`) she can't be steered
- **The towel** has a patch for each of her colours, so they stay apart there too. `goo.take(i)` takes a drop out of the sim. Start over puts everything back
- **Light:** Sunlight changes only the brightness (Heat does the melting), Glow through is light that goes through thin places like her ears, Sun highlights is the sun's reflection on anything shiny. All in `light()` in `draw.js`
- **Speed slider:** 0.25x to 4x, by doing fewer or more steps of 1/60 s for each picture, so everything goes along. A device that can't keep up goes as fast as it can
- **Speed:** a step of the melting took 2 to 6 ms on a desktop processor. Paint that has lain still for `DOZE` steps sleeps until something moves through it. Once she is all paint it sets within about 4 seconds (`set` in `goo.js`); before, 2,000 drops went on trembling and kept each other awake. With everything asleep a step costs nothing, also while he mops, and a towel lying on the grass isn't worked out either. If drawing is too slow, the page lowers its sharpness
- **No flicker:** a new canvas size wipes the picture, also when the page lowers its own sharpness, so `fit` draws again at once. And a drop is drawn as a ball until the ground picture really has it (`ground.has`)
- **The artwork:** once she is all paint the camera moves up and back until everything she painted is in the picture (`artwork` in `main.js`), for about 5 seconds before he comes. With **Cleaner** off it stays there. "Call the cleaner?" is only asked while **Cleaner** is off
- **Dev** holds Paint, Light, Scenes and Freecam. *Scenes* (`SCENES` in `shots.js`, `jump` and `travel` in `main.js`) starts over and plays up to a scene without showing it, on a hotter sun; `mopped` in `helper.js` skips the mopping. A new part of the act needs a line there. *Freecam*: `film` is the camera of the story, `real` is yours, and `eye()` is the one the story moves. `cameras` draws where they stand, over the picture; `planned` in `shots.js` works out the ones that haven't been used yet, and `NAMES` has their names
- **The camera tells the story** (the user's script, `shots.js`): a hard cut to right in front of him at "Hm?", and back when he jumps. It follows him to the bucket, faces him while he wrings, waits while he leans over (`LEAN`), cuts to her eyes, then fast cuts: his face, the kick, she leaps out. Her face with the print of his paw in the nose, the paint for it on his own pads (you see it `PEEL` seconds longer), close by while he pastes it on, and at "But it is still a hot day." it glides to her and stays there: "Not again!" is said outside the picture, and the player may turn round to see who that was. Turn the view during a shot and it is yours until he comes again. If the view was turned before, it goes back there afterwards
- **The print in her nose** (the user, instead of a nose that comes off): `actor.nose` 0 is a fresh print, 1 is filled. `PAW` in `draw.js` presses it in and shows her purple there. He rubs paint off his pads and pastes it on, round and round
- **After the first round** he turns towards the streaks (`facing` in `helper.js`): he used to end at the edge, looking at the grass
- **Photos:** open with `?still`, then `app.run(seconds)` and `app.photo(width, height, [camera], [target], angle)`
- **Tests:** `npm run test:some -- goodeer`
