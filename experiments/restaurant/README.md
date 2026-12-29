# Table for two

https://liangforstudy.github.io/3D-Editor/experiments/restaurant/

A Dalmatian in a high-class restaurant raises his arm to call a waiter, menu in hand, while his cat partner sleeps on the table on his left. A page of its own, not part of the app. It loads three.js from jsDelivr.

**Buttons**
- **Dog:** **Menu in other hand** (right arm up, menu in the left hand) or **Waves the menu** (the menu is in the raised hand).
- **Cat:** **Face showing**, **Face hidden** or **Arm out**. All three rest on his arms on the table.
- **Back:** **Curled up**, or **Low**, where he lies flatter with his chair further back and turned, so that from the front his head hides more of his back.
- **Pull cloth**, then drag the hanging part of the red cloth. **Drop cloth** clears the table, lets the cloth fall and drape again, then puts everything back.
- **Body colours** paints each body part its own colour, to spot an arm or leg going inside something.
- **Reset view.** Drag to look around, pinch to zoom.

**Files:** `layout.js` says where everything stands and holds the shared colours. `main.js` is the page. Every other piece has a `make(app)`: `room*.js`, `curtains.js`, `chairs.js`, `table.js`, `cloth*.js` (the simulation is `cloth-sim.js`), `draped-table.js` (background tables), `menu.js`, `dog.js` and `cat.js`.

**The characters** are the app's own Dalmatian and Thin cat (`examples/dalmatian-face.json`, `examples/thin-cat-open.json`), only posed. `tools/make-characters.mjs` writes `models/*.glb` from them, with fewer triangles where it doesn't show. The dog's hopeful look is `FACE` in `dog.js`. The cat sleeps with his own eyelids: his **Eyes closed** slider from the app, all the way.

**After changing a character in the app**, he does not change here by himself: run `make-characters.mjs`, raise `?v=` in `main.js` so phones don't keep the old file, and take `picture.jpg` again (the experiments page and the splash both show it):
`node experiments/restaurant/tools/shot.mjs /tmp/p.png --size 1200x822 --cam .09,1.4,2.3 --at .02,.95,-.62 --fov 38`, then save it as `picture.jpg`.

**The splash** fills the screen, with `splash-tall.jpg` on an upright phone and `picture.jpg` when the screen is wide. Take the tall one again too:
`node experiments/restaurant/tools/shot.mjs /tmp/t.png --size 1000x2150 --cam=-.03,1.45,2.9 --at=-.08,.93,-.62 --fov 55`. It has a loading bar like Character Merger's. It follows the two characters' downloads and each piece that is built.

**Poses** are complete sets of joint turns in `dog-poses.js` and `cat-poses.js`, ready to blend for animation.

**Moving a table:** the background tables are `TABLES` in `room-dining.js`. The same `--check`, without `--part`, also lists any background chair that stands in another chair, a table, a wall, a plant or a curtain.

**Testing it:** `npm run test:some -- restaurant` tries every dog pose with every cat pose, looks for clipped chairs, and presses every button on a phone-sized screen. A new pose goes in the lists at the top of `tests/restaurant.mjs`.

**Checking a pose:** `node experiments/restaurant/tools/shot.mjs out.png --check --codes --light studio --part menu,dog,cat` takes a picture in body colours and lists what goes inside what, and how deep. Known harmless lines: the tails and the chair back (the check sees a solid box, the real chair has an opening), and the dog's tail root, which is built into his body.
