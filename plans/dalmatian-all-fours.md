# Plan: Dalmatian on all fours

Written 2026-12-23 against commit 4e9b7b0. Status: steps 1 and 2 built (dog body, paws, poses) and merged into the live app on 2026-12-23. The user stopped the work there: don't start the moves (steps 3 to 5) unless asked.

## Decided 2026-12-23
- The anthro "All fours" pose (no morph) is the user's favourite and stays as its own pose.
- Turning into a real dog is a choice, in any pose. The hands have their own slider, Paws.
- At 100% he should match the user's turnaround sheets "Dalmatian (all fours)" and "Dalmatian (sitting)": real Dalmatian body, cartoon head kept, mouth shut.
- Two sits: Puppy sit (from the sheet) and Sit, legs out.
- Buttons for each move first, then a Wander switch.

## Built
`tools/examples/dalmatian-dog.mjs` makes `examples/dalmatian-dog.json` from the open-mouth Dalmatian. Slider shapes can now move joints, characters keep saved poses (Rig > Model poses), and he has new joints at the knuckles and the balls of the feet.

A collar joint shares the arm's swing, which removed the ridge on his shoulders; Puppy sit was then fitted to the sheet by search. While a slider changes his body, `js/floor.js` keeps whatever touches the floor on it (recipe key `ground`), in any pose. The moves can use the same code when Dog body runs during a move.

Spots (2026-12-23): `tools/examples/spots.mjs` measures how the skin stretches in every saved pose and reshapes each spot at rest, so none turns into a streak. It runs at the end of `dalmatian-dog.mjs`, so a new pose or body change only needs that script run again.

Growing spots (2026-12-23, branch `growing-spots`, merged into the live app on 2026-12-25; the /growing-spots/ test page is an older copy): the 20 extra spots on his rump and thighs grow as each hip bends (from 27 to 67 degrees) and are gone when he stands, because that skin is bunched up standing. The user asked for them to grow from nothing, and for spots to grow in at the end of the pop-in too. Code: `js/spots.js`; recipe keys `spots` on a part and `"grow": true` on paint. Rig > Add spot (also live, `js/spot-tool.js`) lets the user add, move, size, colour and delete such spots by hand on any character with bones; each follows a chosen bent joint. For the walk: keep the hips bent past 67 degrees through a step, or the spots will pulse.

## Asked for by the user
- Walks on all fours, with a clean morph into a real dog's body shape while he is on all fours.
- Sits when he chooses to, either like a dog or like an anthro dog.
- Another agent builds the player. This plan covers the character and his moves only.

## Test: today's model posed with bones only, in the real app
- Already good: the head stays level, the back legs have raised hocks like a dog's, body and neck bend acceptably.
- Front legs too short: with the back level, the hands stop about 0.23 app units above the feet (shoulder to wrist is 0.45). Reaching the floor needs the back tipped about 14 degrees nose-down.
- Hands are human hands with long fingers, flat on the floor.
- Shoulders stick up as bumps on the back; the chest is a tube, with no deep chest or tucked waist.
- The skin breaks into a jagged edge at the rump, by the tail.
- Puppy sit: the hands don't reach the floor.

## The morph: one "Dog body" slider, 0 to 1
Same skin throughout, no swap, so spots, face and glasses carry across.
- Front legs lengthen; wrists lift so he stands on his toes. Match the leg lengths by measuring in the app.
- Fingers shorten and close into a paw; the thumb slides up to become the dewclaw.
- Shoulders move in and under; chest gets deeper and narrower; waist tucks up; rump rounds (fixes the jagged edge).
- Neck comes forward. Head, face and glasses don't change.
- A real Dalmatian's body with his cartoon head at its current size, not a chubbier puppy body.

### App work it needs
Shapes (js/morph.js) move only the skin. Joints have one rest position, so a longer leg would bend in the wrong place. Add an optional second rest position per joint, tied to a slider shape, blended with it. Cover: rig display, posing, sculpting a shape in a pose, undo, projects, recipes (MATHS.md), GLB export. Other parts (Hands, pads, Claws, Tail) need the same shape so seams stay shut.

## Moves
- Walk on all fours: real dog order, back left, front left, back right, front right. Planted paws are pinned to the floor so they don't slide. Shoulders, hips, head and tail follow; ears lag a little.
- Down to all fours and back up: he leans, hands reach the floor, the slider runs during the reach. About 1 second.
- Puppy sit: Dog body 1. Rump and back paws down, front legs straight.
- Anthro sit: Dog body 0. On his bottom, knees up, hands on the floor or knees.
- "Chooses to": a button for each move first; a Wander switch that picks by itself afterwards.

## What the moves need from the player (built by another agent)
Requests to agree with that agent, not a finished format:
- Each move is data saved with the character: a name, a length, loop or not, and keys over time.
- Keys can set joint turns, the root's offset, and slider shape values (Dog body has to run during a move).
- The pose can be asked for at any time `t`, so play, scrub and video give the same picture.
- Blend smoothly from one move to the next, so he can go from walking to sitting.
- Play, Pause, Loop, Speed, and a way to start a move by name (for the buttons and Wander).
- Playing never changes the saved pose and is not an undo step.

## Order
1. Dog body shape, checked as still pictures: side, front, three-quarter, at 0, 25, 50, 75 and 100%. User approves the look.
2. The two sits, as poses.
3. Getting down and up.
4. Walk loop.
5. Buttons, then Wander.

Steps 1 and 2 don't need the player. Steps 3 and 4 can be made and tested as data, but need the player to run in the app. Step 5 needs it. Run and trot come later.

## Which model
Dalmatian, open mouth: its jaw can also shut. Add as its own example beside the current ones; don't replace them.

## Tests to add
Slider 0 equals today's model exactly; no torn seams or flipped skin at any slider value; all four paws touch the floor; planted paws stay within a small tolerance while walking; the walk loops without a jump; undo, save, reopen and GLB export keep the slider and joints.
