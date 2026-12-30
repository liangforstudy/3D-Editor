# The goo deer: melt, mop, squeeze, pop

The user's idea, 2026-12-30, from his first picture of the deer melting in a puddle. An experiment page of its own, like Table for two.

![A rough test: standing, legs gone, head up in his puddle, sinking, almost gone, puddle](goo-deer.jpg)

## Decided by the user (2026-12-30)
- A separate experiment, not a slider in the editor
- He melts all the way: eyes, nose, ears and hair too
- Solid and shiny goo, like wet paint
- Drips fall, his body wobbles like jelly, the puddle ripples
- Your finger, or other animals, can touch him while he melts, and the puddle afterwards
- The characters, or your finger, wipe up the mess with a cloth and squeeze it into a bucket
- Then the deer pops out of the bucket as if nothing happened, except for a sigh of relief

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
1. **He melts.** The page, the room, the deer, the goo drawn on the graphics chip, drips, ripples, the fed-up face. Speed checked on the user's iPhone and the GTX 1050 laptop. If the phone can't keep up: fewer drops, and a flat puddle that only stores how deep it is
2. **Touch.** A finger pokes, stirs and drags. While he is solid he wobbles like jelly
3. **The cloth.** The restaurant's tablecloth sim, without its table (`experiments/restaurant/cloth-sim.js`). The explorer clothes need the same change (ROADMAP.md, 20, step 3), so do it once and share it. Goo it touches soaks in: the cloth takes on the colour and gets heavy
4. **Bucket and pop.** Squeeze the cloth over the bucket and it runs out. When nearly all of him is in, the last specks come along by themselves, so no ear is ever missing. The bucket wobbles, he pops out whole, shakes himself and sighs
5. **The others.** The Dalmatian first: he sniffs the puddle, steps in it, leaves paw prints, then mops up by himself. The cats after that

## Suggested by Claude, still to ask
- What makes him melt
- Start over at any moment, and a switch for slow motion
- Sound: none for now, the page is silent like the others
