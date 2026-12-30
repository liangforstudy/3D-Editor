# The goo deer: melt, mop, squeeze, pop

The user's idea, 2026-12-30, from his first picture of the deer melting in a puddle. An experiment page of its own, like Table for two.

![A rough test: standing, legs gone, head up in his puddle, sinking, almost gone, puddle](goo-deer.jpg)

## Decided by the user (2026-12-30)
- A separate experiment, not a slider in the editor
- He melts all the way: eyes, nose, ears and hair too
- Solid and shiny goo, like wet paint
- Drips fall, his body wobbles like jelly, the puddle ripples (changed after step 1: no ripples, it is paint)
- Your finger, or other animals, can touch him while he melts, and the puddle afterwards
- The characters, or your finger, wipe up the mess with a cloth and squeeze it into a bucket
- Then the deer pops out of the bucket as if nothing happened, except for a sigh of relief
- A hot summer day melts him
- He melts like paint, not like a snowman: his whole coat runs, not only the bottom
- He can be steered while he melts: walks, leaves a trail of himself, then slides like a slug until nothing is left. Built 2026-12-30
- His colours stay separate, crisp patches unless the **Colour blend** slider says otherwise. They never mix. It tells his parts apart and matches the drawing
- The cloth is a terry towel: thick, soft, covered in tiny loops, with fat rounded edges. In the user's photos the fluffy parts are circled, not the flat woven band
- His colours stick to the undersides of the others' feet when they walk out of the puddle

## How he is posed while he melts
Built in step 1 (`experiments/goo-deer/`).
- **Solid parts follow his skeleton**, the same joints, poses and faces as in the editor. Every drop remembers its place on the body, and while it is cool it is carried there
- **Each drop has its own warmth.** Warm: it follows loosely, so that part sags and wobbles. Hot: it lets go of the skeleton for good and is goo
- **The skeleton sinks with him.** The hips drop as the legs under them go, so he ends up sitting in his puddle with his head up. The head goes last, so the fed-up face can be acted nearly to the end
- **Heat comes from two places.** The hot ground melts him from the hooves up. The sun makes him sweat goo: beads gather where things hang (ear tips, hair spikes, chin, nose, tail), stretch and fall
- **The hard part is the join**, where the crisp model ends and goo begins. The model is cut away where the drops have let go, and a thick rim of goo hangs over the cut to hide it.

## Sim or slider? Sim
Tested with `goo-deer-sketch.mjs`: about 5,700 drops filled into the real deer.
- **Why it wins:** a slider plays the same melt every time and can't be touched. Here he sinks because his legs give way, his spots smear into the puddle by themselves, and a finger, a paw or a cloth are just more things that push the drops
- **Half melted, he already looks like the user's picture**, without being posed that way
- **Left free, he falls on his face.** So he has to be held upright while he sinks. His slump and fed-up face are acted, not simulated
- **As drops his face is a blur.** So the real model is shown until each part of him melts
- **Cost** (a desktop processor, not an iPhone): moving 4,000 drops took about 6 ms a frame, 5,700 about 10. Working out the surface took 60 to 80 ms, far too slow, so the graphics chip has to draw it
- The pop out of the bucket is an animation: it has to be on cue and end with a perfect deer

## Steps
Each is shown to the user before the next.
1. **He melts.** Built 2026-12-30, about 50 pictures a second for the user. The page, the room, the deer, the goo drawn on the graphics chip, drips, the hot day, the fed-up face. Speed checked on the user's iPhone and the GTX 1050 laptop. If the phone can't keep up: fewer drops, and a flat puddle that only stores how deep it is
2. **Touch.** A finger pokes, stirs and drags. While he is solid he wobbles like jelly
3. **The cloth.** The restaurant's tablecloth sim, without its table (`experiments/restaurant/cloth-sim.js`). The explorer clothes need the same change (ROADMAP.md, 20, step 3), so do it once and share it. The loops are drawn as a few thin fuzzy layers over the cloth, made in code, not from a photo. Goo it touches soaks in: the cloth takes on the colour and gets heavy
4. **Bucket and pop.** Squeeze the cloth over the bucket and it runs out. Soaked loops lie flat, dark and shiny. When nearly all of him is in, the last specks come along by themselves, so no ear is ever missing. The bucket wobbles, he pops out whole, shakes himself and sighs
   **The rescue (the user, 2026-12-30):** once she has melted completely, the Dalmatian comes with the towel, mops her up, squeezes her into the bucket, and she pops out with a sigh. Built (2026-12-30). The user changed the end: she leaps out of the kicked bucket already whole, head first like a rabbit, startled, and then is not impressed (no sigh, no wobble). His ice cream ends up in her. Her nose has a dent in the shape of his paw: he rubs the paint off his pads and pastes it on. Poking and stirring come next
5. **The others.** The Dalmatian first: he sniffs the puddle, steps in it, walks off with purple, pink, coral and mint stuck under his paws, and leaves prints that get fainter with each step. Then he mops up by himself. The cats after that

## Suggested by Claude, still to ask
- A pale towel, so his colours show on it
- Dragging the sun to melt him faster
- He pops out with a spot missing, because it is still under the Dalmatian's paw. The Dalmatian lifts it, looks, and hands it back
- Start over at any moment, and a switch for slow motion
- Sound: none for now, the page is silent like the others
