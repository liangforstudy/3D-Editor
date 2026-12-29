# Tests and training, step by step

What was tried, in order, with the numbers and what went wrong. All of it is the Reverse catdog's legs: two Dalmatians joined at the waist, four legs, two tails, no heads.

**Watch the results:** in [Dog-Dog test V2](https://liangforstudy.github.io/3D-Editor/experiments/getting-up/) you can play the saved copies of every attempt from section 3 on. [Dog-Dog test V1](https://liangforstudy.github.io/3D-Editor/experiments/leg-brains/) is the first test page. For the files and how to run them, see [README.md](README.md). To do this with your own model, see [the guide](your-own-model/README.md).

## How it works, in short

- **The body** is a simple stand-in for the 3D model, made of capsules and balls. Its joints sit in the same places as the model's bones. We don't know what he would really weigh, so we chose a weight that seemed sensible.
- **How he moves in these tests:** the brain turns his joints, the way muscles would. No pose is animated by a human or an LLM. MuJoCo isn't an LLM: it is a physics engine, which works out weight, contact and movement. The brains are small networks that learned by practice. (The exceptions are in the [Dog-Dog test V1](https://liangforstudy.github.io/3D-Editor/experiments/leg-brains/): its friendly poses, like Sit and rest, are set joint angles, and its tumbling is a set rhythm. And [Up on one knee](#14-up-on-one-knee) began with a guide drawn by a script that Claude wrote. It was then refined in real physics, and on the page his own muscles do it.)
- **Two dogs, one brain each.** Each dog moves only his own two legs. The brain is a small neural network of about 79,000 numbers (in the getting-up tests; the first standing brain was smaller). Both dogs use the same one, each for his own two legs.
- **They are blind.** Their heads are elsewhere. A dog feels his joints, his paws, what his hips, belly and legs lie on, and the tug at the waist.
- **Which way is up:** the dogs can feel it, but the brains so far weren't given that sense, apart from one test in section 1. The next ones will be.
- **Learning by practice.** He starts by thrashing about at random. Whatever earns more points (here: getting higher, belly down, paws flat) he does more often. A brain is saved every so often, so you can see him clumsy as well as practised. This is called reinforcement learning, and the method is PPO. The teacher program is written by Claude.
- **The tail wag is a sine wave!** Code makes it, not the brain: size × sin(2π × wags per second × time).
- **Nothing lifts him.** Each body is the counterweight to the other.
- **Testing** uses fresh tries he hasn't practised on. "Got up 98%" means 98 of 100 tries.

## What we use for each animation

The owner wanted to explore the possibilities of a young robot swaying, to find more unique poses. On the way, he realised that trained brains are only good for making the dogs stand up smoothly after a ragdoll. The rest of the animations use these techniques:

- **Getting up after a fall:** the trained brain. It learned by practising from random heaps.
- **Falling, flopping and being pushed over:** plain physics (MuJoCo).
- **Getting up onto two feet:** a trained brain gets him up, a second one catches him, and a balance formula holds him still ([section 13](#13-from-a-heap-onto-two-feet)).
- **Up on one knee:** Calmer's trained brain gets him onto four legs, a movement with a balance formula and a small trained brain takes him over one knee onto two feet, then the same catching brain and formula as On two feet ([section 14](#14-up-on-one-knee)).
- **Standing on two feet, legs kicking** (planned): the bottom legs are a pose drawn by hand. Code makes the kicks and the counterbalance.
- **Somersaults from one pair of feet to the other** (planned): key poses drawn by hand, with code filling in between.
- **Idle on two feet:** drawn moves in code too, taking over in the middle of a wobble ([section 16](#16-the-idle-on-two-feet)).
- **Idle on four legs:** drawn moves in code, starting from exactly how he stands ([section 15](#15-the-hand-written-idle)). Code also makes the breathing in the belly they share.

The older tests stay as history. In Dog-Dog test V1 he also stands with a trained brain, and his tumbling is a set rhythm.

## 1. Can he stand at all? (26 December 2026)

The bottom dog stands while the top dog's legs wave about at random. 200 tries of 10 seconds each.

| Brain | Lasts, on average | Still standing at 10 s |
|---|---|---|
| None, only stiff muscles | 1.6 s | 0% |
| Feels only his legs, 19 minutes of training | 9.6 s | 93.5% |
| Also knows which way is up, 9 minutes | 9.9 s | 99% |

So he can stand without a sense of up. It is only harder to learn.

**Wagging tails** make it harder. That brain had never practised with a wagging tail: no wag 94%, 1 to 2 wags a second 93%, 4 a second 84.5%, 5 a second 82%.

## 2. The first test page

Trained 25 minutes more, now with wagging tails, kicks, weaker legs and pushes:

| How wild it gets | Before | After |
|---|---|---|
| gentle | 88.5% | 98% |
| medium | 25.5% | 56.5% |
| wildest | 1% | 13% |

- **Tumbling never worked as a trained brain.** On the page it is a rhythm tied to how far he has turned, found by trial and error.
- **The verdict:** he tiptoes and steps too often, and he shouldn't float up to stand. In this page an unseen hand still lifts him. That led to the next step.

## 3. Getting up by himself, on his tail

The very first try at getting up, with nothing to lift him. His tails were firm then, and he found out he could lean on one **like a third leg**. 16 minutes of practice, a copy saved every minute.

In the page's own code, 16 drops each:

| Practice | Holds himself up | Tail on the floor |
|---|---|---|
| first try | 0 | 0 |
| 2 minutes | 15 of 16 | 15 of 16 |
| 3 and 4 minutes | 16 of 16 | 16 of 16 |
| 5 minutes | 16 of 16 | 12 of 16 |
| 8 minutes | 16 of 16 | 1 of 16 |
| 16 minutes | 16 of 16 | 3 of 16 |

- He uses the tail while he is still clumsy, then mostly grows out of it.
- **What happened to it:** it was treated as cheating at the time. The tails were made soft, training started again, and this attempt was left out of the log. That was a mistake: it is an idea worth keeping.
- **The body here is a close copy.** The original file was overwritten. The brains are the original ones.
- **For later:** a switch for whether the tail counts as a leg, and a three-legged dog with 0 to 2 tails.
- Brains: `getup/tail/`.

![Leaning on his tail](pictures/tail.jpg)

## 4. Getting up by himself, backwards

Trained again from zero, now with soft tails. 200 fresh heaps:

| Practice | Gets up |
|---|---|
| first try | 0% |
| 4 minutes | 0.5% |
| 4.5 minutes | 45.5% |
| 15 minutes | 98%, in 0.9 s |

- He found out by himself to plant one of the other dog's legs and stretch out the other as a counterweight. He ends up on three legs.
- **Fixed on the way:** his back folded about 160 degrees at one point, so it now bends over four joints, at most about 28 degrees each. The soft tails can no longer hold him up (see section 3).
- **Strength**, 40 heaps each: 100% takes 0.8 s, 70% 1.2 s, 50% 3.2 s. At 40% it takes 7.2 s and only 57% make it.
- **The verdict:** smooth, but he gets up from the wrong side (bent over backwards), and his paws are at an angle. Measured: tipped about 30 degrees. Kept as his "first alt attempt", the **Backwards** button.

![Getting up backwards](pictures/backwards.jpg)

## 5. A happy accident: the bow (27 December 2026)

The first training for four legs got stuck: after 16 minutes, still 0% up. One dog had his bum in the air and the other lay flat.

- **Why:** the points counted how high the *waist* was, and one bum up already lifts it halfway.
- The pose was too good to throw away, so that brain is kept as the **Bow** button (`getup/fours/poses/bow-and-flop.bin`). Of 40 tries, 20 ended with one dog's bum up and 20 with the other's. It is meant for resting and playing.

![The bow](pictures/bow.jpg)

## 6. Getting up onto four legs

Two changes: points for how high **both** hips are, and ankles that can tip sideways, with points for flat paws. Half strength. Fresh heaps (24 each, 200 for the last):

| Practice | Gets up |
|---|---|
| first try | 0% |
| 3 minutes | 25% |
| 5 minutes | 88% |
| 7.5 minutes | 100% |
| 15 minutes | 100%, in 1.7 s |

- Paws are now 1 degree off flat on average, 5 at worst. The sharpest bend in the back was 26 degrees.
- It works from any side. In a separate 40 tries, 7 started on his back and 25 on his side, and all 40 ended up standing.
- **A catch in the testing:** with the random wriggle he has while learning, the score drops to 0%, though he stays up. A paw lifts for a moment and the strict count starts again. So these numbers are without the wriggle.

![Learning to get up onto four legs](pictures/four-legs.jpg)

## 7. Different floors

Until now the grip was the same for everything (paw pads, fur and floor). The page now has a **Floor** slider: 0.2 is slippery tiles, 1 is the dry floor he learned on, 1.6 is carpet.

He then practised from zero for 45 minutes on floors picked at random, from 0.25 to 1.6. The strict test wants all four paws *carrying weight* for a second. 100 heaps each:

| Floor grip | Section 6's brain, dry floor only | After 45 minutes on mixed floors |
|---|---|---|
| 0.25, slippery tiles | 1% | 60% |
| 0.4, smooth wood | 40% | 80% |
| 0.7, worn floor | 97% | 99% |
| 1, dry floor | 100% | 100% |
| 1.6, carpet | 100% | 100% |

**That looks like a big win, but it isn't.** Looking closer at slippery tiles, over 40 tries:

| | Dry floor only | Mixed floors |
|---|---|---|
| Hips stay high | 100% | 100% |
| All four paws touching the floor | 100% | 100% |
| Tilt of the paws, on average | 1 degree | 4 degrees |
| Tries with a paw tipped over 15 degrees | 0 | 12 |

- The first brain already got up on slippery tiles. One paw just carried too little weight for the strict test.
- Mixed floors taught him to put weight on all four paws, but tipped some of them.
- **So the page keeps the first brain**, which has the flatter paws. The other one is saved in `getup/floor/`.
- In the page's own code he was up in 20 of 20 drops on every floor tried (0.2, 0.3, 0.5 and 1).
- **Lesson:** check a score against the picture before believing it.

![On slippery tiles, both brains](pictures/floor.jpg)

## 8. A recorder, and a bug it found

- **The recorder:** both getting-up pages now keep every pose, 50 a second. Going back shows the kept pose; nothing is worked out again. The idea comes from the replay recorder in the realistic horse. Checked on 1,200 poses: no difference at all.
- One pose is 432 bytes, so a minute takes 1.3 MB. The recordings may use 250 MB in all, which is more than 3 hours. After that the oldest go first.
- **Since 28 December 2026** only the last 5 rounds are kept, the one he is in now included. Older ones are thrown away. (Before, the first 9 were kept, plus the newest.)
- **The bug:** after a while the page's new heaps were broken, and he started from his standing pose instead of a random one. The drops were easier than they should have been. It is fixed, and every score "in the page's own code" above was measured again. They hardly changed. The scores from training were never affected.

## 9. Poses worth keeping, and one to avoid

Picked by hand while watching, and copied out of the recording exactly as they were. All of them are in `poses.json`, and show up under **Saved poses** on the page.

| Pose | Wanted | What it is |
|---|---|---|
| One foot up | yes | stretched out flat, one foot folded up |
| Stretching | yes | lying down, with one foot 41 cm up and another 26 cm |
| Free fall | yes | the first moment of a drop |
| Paw on its side | **no** | he stands on four legs, but one paw is tipped 36 degrees. The others are tipped 16 to 32. It comes from an early brain, not the practised one. |

One foot up and Stretching need no training to hold: with his muscles aimed at the shape, at half strength, he lay still for 15 seconds, within 4 degrees. Getting into them by himself would need training.

**Eleven more, all wanted**, are in `poses-picked.json` with their exact numbers: Knocked over (two), Sleeping, Volleyballing, and seven without a name yet (Pose 9 to 15). In the same file is Paw on its side, bent by hand to how it should be.

- **Lying down, seven of them:** he can hold these without training, tested for 15 seconds each: Knocked over (both), Pose 10, 12, 14, 15, and nearly Sleeping, which rolls a bit before it settles.
- **In the air, three of them:** Volleyballing, Pose 9 and Pose 11 are the first moment of a drop, so he can only pass through them.
- **Pose 13**, curled up with all four feet in the air, rolls over when he tries to hold it.

## 10. A movement to avoid: four paws sliding in

Picked by hand from Four legs, the 15 minute brain. The verdict: "All 4 legs sliding towards the opposite pair, impossible in real life. It makes them floaty." The poses are in `animations-picked.json`.

- In 0.24 seconds all four paws slide 32 to 54 cm along the floor, up to 3 metres a second.
- **How he gets away with it:** he throws himself upwards first. For that moment there is hardly any weight on his paws, so the floor can't hold them, and he drags all four legs in at once.
- **It is a habit, not one bad try.** In 40 fresh tries with the practised brain, each paw slid 84 cm on average while he got up. For 28% of that time three or four paws slid at once.
- **Why he learned it:** nothing in the points said a paw has to be lifted to move it.

## 11. Two rounds: less sliding, with and without more grip

New rules in both rounds: points off for a paw that slides while it touches the floor, for standing on a tipped paw, and for shooting upwards. He also feels which way is up now. The only difference is the grip:

- **Round A:** 1 on the pads and the fur, as before.
- **Round B:** 1.5 on the pads, 1.2 on the fur.

**From zero didn't work well, three times:**
1. With the full rules from the start he lay still. Nothing slides if you don't move.
2. With gentle rules he got up after 20 minutes, but belly up, like a crab. Height paid the same either way up. That brain is kept in `getup/rounds/crab/`, and is the **Crab** button.
3. With height paying only belly down, it took 21 minutes to click, and he stood on the backs of two paws.

So both rounds start from the practised Four legs brain of section 6, which learned from zero and has flat paws, and then practise 25 minutes. The rules start gentle and get ten times stricter while he keeps getting up.

60 tries each. "At once" means three or four paws sliding at the same time for more than 0.1 second in a try:

| | Before | Round A | Round B |
|---|---|---|---|
| Three or four paws slide at once | 100% of tries | **8%** | 17% |
| Each paw slides, while getting up | 86 cm | 40 cm | **32 cm** |
| Tilt of the paws at the end, on average | 1.3 degrees | 3.4 | 3.4 |
| Gets up (200 other tries) | 100% | 99.5% in 1.8 s | 100% in 1.5 s |

- The new rules did most of the work. More grip helped a little: less sliding in all and a bit faster. It was one round each, so small differences may be luck.
- With more grip but without new practice, he still slid at once in 98% of tries. So grip alone doesn't fix it.
- **Not solved:** he still springs up, at about 1.2 to 1.3 metres a second, as fast as before. That is the floaty part that is left.

![Both rounds](pictures/rounds.jpg)

![The crab](pictures/crab.jpg)

- **The verdict:** Round A, because in B his legs stand further apart. A is for quick getups in a game, B for when the two are against each other.

## 12. The slow getup, one pair after the other

The **Slow** button. A separate brain, so Round A stays as it is.

- **Two halves.** The Bow brain gets one pair up. Once that has held for half a second, the slow brain takes over and brings up the second pair while the first stays up. A plain rule makes the swap. If he lies flat for a second, the bow starts again.
- **In the page, 40 heaps:** up 40 times, in 1.9 s (Round A: 1.1 s). One pair gets 28 cm ahead of the other (Round A: 5 cm).
- **Not solved:** the second half is still quick. His hips rise at up to 1.05 m/s (Round A: 1.3). Both pairs still move up together for 0.7 s at the end, about the same as Round A.

![Before and after a bad restart](pictures/slow.jpg)

Top row: the second half, starting from the bow. The two rows below are from a practice that went wrong (see the end of the list).

**What didn't work**

- Points for one pair being ahead, from a heap: both pairs still rose together.
- Starting from the bow: he dropped flat first, then got up as usual.
- Ending the try when he dropped: he learned to hold the bow and never moved.
- **What worked:** starting some tries partway between his bow and his stand, and giving most of the points to the lower pair.
- More practice afterwards broke him within a minute: one leg up, balancing on the other, toppling over. The trainer made its first changes after a restart about three times too big. With that fixed he no longer broke at once, but 20 minutes more made him springier, so it isn't used. Found later: an old rule meant to be off ("the second pair waits") was still on, and grew stricter every time he did well. That probably did much of the damage.

**Knees.** Leaning or pushing on a kneecap is allowed, a hard landing hurts. His knees could always touch the floor, and he feels it. In the page, a knee landing at more than 1 m/s says "Ouch, his knee!", in every attempt. The practice with these rules (`g-with-knees.c`) is the one that got springier, so the brains in the page haven't learned them. **Corrected later the same day:** the kneecap was measured 2 cm too thin, so most knee touches were missed. With that fixed, Slow has a knee on the floor for 1.35 s of a getup, most likely while the second pair is still lying down, and a knee lands hard in about 1 of 6 getups (Round A: 2 of 5). The first practice with the knee rules used the wrong size too.

**The favourite so far: "Animation 2", from Slow at 4 minutes.** "The most personality I've seen so far": he falls twice and keeps trying until he's up. The exact poses are in `animations-picked.json`. Keep that copy (`getup/slow/copies/s-015.bin`): a steadier brain falls less, so it would lose this.

![He gets up, topples over, and gets up again](pictures/keeps-trying.jpg)

**Sore knees** (a switch in the page, off at first): after an ouch, that leg has a quarter of its strength for a second. The brains never practised with it. In 30 heaps each, Round A, Slow and Four legs still got up every time, just slower: 1.8, 2.5 and 1.4 s instead of 1.0, 1.9 and 1.0 s. The ouch itself shows whether the switch is on or off.

Files: `getup/slow/`.

### Calmer: the same getup with slower muscles

The **Calmer** button. Slow stays as it was ("good enough, it gives more personality").

- **What makes him calmer is his muscles, not practice.** Once the second pair starts to get up, each muscle changes its push about four times more slowly. Slow's own brain copes with that straight away.
- In the page, 100 heaps: up 100 times, in 2.7 s. Hips rise at up to 0.74 m/s (Slow 1.06). A knee lands hard in about 1 of 5 getups (1 of 3 before the last 4 minutes of practice; part of that can be chance).
- After that he got worse again (`practice.txt`), so the copy from the best moment is the one in the page.
- The first practices with it broke him within minutes. Cause: while the trainer warmed up, nothing changed, so it took its steps to be too small and made them bigger and bigger, up to 80 times. The first real change then wrecked him. Fixed in `getup/calmer/g.c`. This probably spoiled the earlier restarts in this section too.

![Slow above, Calmer below](pictures/calmer.jpg)

Files: `getup/calmer/`.

## 13. From a heap onto two feet

The **On two feet** button (28 December 2026). He gets up straight onto blue's two legs, like a person, instead of onto all fours first. Full strength.

**The rules**

- Yellow's legs may push off the floor, but only for a moment (0.3 s), and must then stay off as long.
- The tails carry almost no weight.
- A hard landing on a knee hurts.

**How:** three parts take turns. One brain gets him up, a second one catches him, and a balance formula (the reflex) holds him still once he is nearly steady. If he falls, the first brain starts again. Details: [two-feet/](two-feet/README.md).

- **In training, 400 fresh heaps, 8 s each:** standing at the end in 87 to 88%, up after 1.3 s. Yellow's longest push is 0.14 s on average. The tails carry about 2 N of his 420 N.
- **In the page, 100 heaps:** up 100 times, still standing at 10 s 96 times. He had 10 s here instead of 8, so more time to recover from a fall.

![Four tries, from a heap onto two feet](pictures/two-feet.jpg)

**Yellow's push looked wrong.** The user's note: when a yellow leg touches the floor, it doesn't bend and push him up. Measured on 61 touches, while blue is halfway up or higher: in 82% the knee is nearly straight as it lands, and it then bends by only 2.5 degrees (typical). A real bend and push happened in 2%. He uses the leg like a stick. No rule ever asked for a bend.

### Yellow bends his knee and pushes

The copy **Bends his knee** on the slider of the **On two feet** button (it was called Bends and pushes for one morning). **Stiff legs** is the older one, kept to compare.

- **Points alone did nothing.** He never tried a bent landing by himself, so there was nothing to reward (6 minutes).
- **What worked: a spring in yellow's knee.** A plain rule, not learned: the knee bends before the foot lands, gives way for a moment, then straightens. Then 25 minutes of practice with it.

| When a yellow foot touches (averages) | Stiff legs | Bends his knee |
|---|---|---|
| Knee bend as he lands | 7° | 36° |
| Sinks further by | 7° | 20° |
| Straightens by | 5° | 17° |
| A real bend and push | 1% of touches | 32% of touches |
| Ends up on two feet, after 8 s | 85% of heaps | 84% of heaps |

In the page: 199 of 200 heaps up, 188 still standing at 10 s, in about 2 s (Stiff legs: 1.4 s).

![A typical touch before, and one of the best now](pictures/two-feet-bend.jpg)

Top: a typical touch before. Bottom: one of the best now. A picture every 0.04 s; the yellow foot lands in the fourth.

**Half solved.** He bends, but the push is still weak. The foot is only down for about 0.14 s and leaves the floor before the leg has straightened. The next part solves most of that.

### A real push

The copy **Bends and pushes**, the one the page opens on.

| The same 200 fresh heaps, 8 s each | Bends his knee | Bends and pushes |
|---|---|---|
| Tries with a real bend and push | 39% | 94% |
| Ends up on two feet | 80% | 88% |
| Hard knee landings per try | 0.7 | 0.5 |
| Springs up at | 2.25 m/s | 2.15 m/s |

A real bend and push: the knee bends to more than 23°, by at least 10° after the foot lands, and then straightens by at least 15° while the body rises. In the page: 99 of 100 heaps up, 96 still standing at 10 s, in 2.0 s.

![Three typical tries](pictures/two-feet-push.jpg)

A picture every 0.04 s; the knee is bent most in the fifth.

- **Why the push was weak:** it was too hard and too fast. It peaked at about 600 N (their whole weight is 420 N) and lasted 0.1 s. That is a hop, so he was in the air before the knee could straighten.
- **What worked: slower muscles for blue and the back** until they are up, the same trick as in Calmer. Yellow's leg then has real work to do.
- **And a loophole closed.** The spring only counted a foot that had been in the air for 0.06 s. A foot already on the floor stayed stiff, and practice made more of that. Now every touch counts.
- About 35 minutes of practice with both.

**What didn't work:** letting the hips and the back wait until the leg had pushed (the foot stayed down no longer, and he fell more when the back waited); a softer spring; points against springing up (8 minutes, no change).

**Not solved:** they still spring up fast.

**What didn't work**

- Starting the standing brain from zero: he shuffled or marched on the spot.
- Teaching a brain to copy the reflex: he fell. The reflex itself had to stay in.
- A reflex that holds on too long: it makes him fall. It has to let go when he is far from balance.
- Practising all parts together for longer: best after about 7 minutes, then worse. The best copy is the one in the page.
- **What worked:** starting from the Backwards brain, first letting yellow help as much as he liked, then taking that help away little by little.

## 14. Up on one knee

The **Up on one knee** button (28 December 2026). The idea: he gets up first, then goes onto one knee, then pushes himself up onto two feet **without using his back**. Calmer does the first part, because it is the calmest and ends belly down.

- **In the page, 100 heaps:** on two feet 99 times, the knee movement worked on the first go 98 times, standing at 20 s 85 times. About 8 s from heap to standing.
- He rises at about 1.1 m/s (On two feet: 2.1). His back does about 6% of the work.
- In the trainer, 300 fresh tries of the movement: he holds the knee every time and stays up in 91%.

![Two tries, from Calmer's stand onto two feet](pictures/knee.jpg)

**How he learned it.** Trial and error alone wasn't enough here: he learned to kneel within minutes, but toppled at the same moment every time.

1. **A drawn guide**, starting exactly where Calmer leaves him. He follows it with his own muscles.

![The guide](pictures/knee-guide.jpg)

2. **Training wheels:** in practice only, a soft hand keeps him from tipping. It never lifts him.
3. **The wheels come off.** A balance formula is worked out for every moment of the movement, and the movement is refined again and again with a weaker hand, until there is none.
4. **The landing:** refined until he arrives where the standing formula can hold him.
5. **No back:** bending the back was made expensive, and the push refined again. In the refined run it stays within about 2 degrees, and he lands steadier than before. In real tries it bends about 10.
6. **Practice** on top, about 30 minutes: a small brain learns corrections, because every start is a bit different and his tail wags. That took him from 36% to 91%.

**What didn't work**

- None of the brains we had goes onto one knee by itself (0 to 2 of 100).
- A copy of Calmer's brain for the middle part: it kept pulling him back onto four legs.
- Practice without the formula: he toppled as soon as he was upright on the knee.
- The hand-made poses from the plan weren't there yet, so the guide was drawn by a script instead.

**Not solved**

- He turns about 140 degrees on the planted paw as he finishes the push. It looks like a turn, so it stays.
- Always the same knee, and always blue below.
- About one hard knee landing per heap, probably while he gets up with Calmer or when he falls.

### Steadier legs

The owner's note on the first version: the lower legs wobble during the lift, as if they are too weak or the weight is too heavy. Asked for: steadier, with a little tremble left. This is the version in the page now.

**Why he wobbled.** His legs were strong enough, but they were fighting themselves. A calm push needs about 13 to 34% of the strength in his hips and knees most of the time. In the first version the back leg was at full strength a fifth of the time and jerked back and forth. The shaking sat in the refined movement itself: it had only been refined for not falling and not using the back.

| 100 heaps in the page | First version | Steadier |
|---|---|---|
| Jerking of the bottom legs in the push (1,000 degrees/s²) | 5.7 | **2.1** |
| On two feet | 99 | 95 |
| Worked on the first go | 98 | 88 |
| Standing at 20 s | 85 | 82 |
| Rises at | 1.1 m/s | 0.9 m/s |

His legs use about 70% less energy, and his back works no harder than before. In the trainer 89% of 300 fresh tries stay up (first version: 91%).

![The steadier push, before practice](pictures/knee-steady.jpg)

- **What worked:** calmer orders to the muscles in the refinement, so no order may jump far from a smoothed one. He now leans over the front paw first, and that leg does the lifting. Dozens of versions were made and each was tested on random starts, because the calmest ones fell over.
- Then about 45 minutes of practice with points off for jerking. The last 19 saved brains were averaged into one, which did better than the best single one (89% against 84%).
- **What didn't:** practising against the shaking on the old movement. After 18 minutes it was hardly less.
- **The price:** calmer legs save him less quickly, so he needs a second go more often.

Files: [knee/](knee/README.md). The first version is in `knee/first-version/`.

## Next

**Training of the getup onto four legs stopped on 27 December 2026: the goal is reached.** Ideas left for later:

- **On two feet:** a slower rise (they still spring up at about 2 m/s, see section 13). Not started.
- After that: less cooperation, balancing with wide strides, sitting and resting, walking, somersaults.

- **Up on one knee:** even less tremble, if wanted (see section 14). Not started.

## Not tested

- **Speed on an iPhone:** the pages ran smoothly on an iPhone on 27 December 2026, before the Floor slider was added. The newer pages have not been tried there. All numbers in this log come from a computer.
- **Bow** and **Backwards** never practised on other floors.

## 15. The hand-written idle

Once he is up on four legs and calm, a hand-written animation takes over from the brain (`getting-up/idle.js`). No training, and no physics while it plays: the paws are pinned, the body moves, and the legs follow.

- **Why:** the owner saw a paw that wasn't properly on the floor. Two seconds after getting up, at least one paw was tipped in 37 of 60 tries in Round B, and 56 of 60 in Round A.
- **Putting his paws right:** he leans his weight over three legs, lifts the tipped paw and puts it down flat, one paw at a time. In 40 tries every paw ended flat. In about 1 in 7 lifts (1 in 3 for Slow and Calmer) his weight isn't fully over the other three paws.
- **Idling:** one breath for both dogs, a slow sway, and now and then a move: Shift weight, One foot up, Wag, Small stretch. The big ones are rarer: Leg stretch, Low leg stretch, Bow (above the floor), Flop bow (all the way down) and Cat stretch (a bow each way, then the low leg stretch). Each has a button.
- **The bows are stretches** (redone 2026-12-28). They are modelled on the resting bow his brain found in section 5: legs out behind him, the other bum high. Two earlier versions didn't work for the owner. The first walked the paws out in small steps for 16 seconds ("they behave too cautiously"). The second dropped down in 0.8 seconds and then froze ("don't feel like streches"). Now it is one long movement whose parts overlap, so he never stops dead: he leans in while his paws slide out, keeps reaching while his back arches and his tails go up, trembles at the end, lets go with a big breath, and gets up. About 7 seconds, then a small wag.
  - **Bow:** his belly and legs stay off the floor and all four paws stand flat. The owner circled those frames in a strip and crossed out the ones on the floor. In 66 heaps he never came closer than 1.2 cm.
  - **Flop bow:** all the way down, belly and thighs on the floor, legs far out behind him, on his toes. About 9 seconds. A first version was told not to sink into the floor and ended up about 3 cm above it. The owner asked for more touching than before, not less.
  - **Cat stretch:** a bow one way that runs straight into a bow the other way, then the low leg stretch.
  - He works the poses out while he idles, so he starts almost at once. Getting up quickly is still behind its switch. The heights and seconds are in `BOW` in `idle.js`.
- **Low leg stretch:** one leg points straight out at 50 to 80 degrees (0 is the ground, 90 the horizon), toes pointed. The older Leg stretch goes level or a little higher.
- **The tails keep their mood** (2026-12-28). Each heap gives each tail its own speed (0.5 to 3.5 wags a second) and width. The idle used to pick a new, slow one, so the tails slowed down at the switch. The owner noticed. Now the idle carries on with the same speed, width and beat, and they calm down slowly, from 5 to 65 seconds after the switch. A sleepy tail stays sleepy. A happy wag adds to the mood, up to 3.5 wags a second. A push wakes the mood up again.
- **A sink that hardly shows** (2026-12-28). He gets up with his knees bent backwards about 10 to 19 degrees, and his legs can only bend forwards if his hips come down. The idle used to drop him about 7.5 cm in the first 1.5 seconds. The owner noticed. Most of that wasn't needed to keep the paws in place, so now he waits a second, goes down only as far as he needs (3 cm, plus a little for lifting a paw), and takes about 6 seconds over it. A lifted leg's knee now swings forwards gently. The numbers are in `SINK` in `idle.js`.
- **A push** gives him back to the physics and his brain, and then he idles again. With the idle on, he is only dropped in a new heap if he hasn't got up for 30 seconds.

## 16. The idle on two feet

`getting-up/idle-two.js` (2026-12-29). Like section 15: no training, and no physics while it plays.

- **Why it doesn't wait for calm:** on two feet he never is. Half a second to four seconds after getting up he mostly moves at 0.2 to 1 m/s, on tipped paws that are often 0.8 m apart. The owner's idea: take over once he is up. A slider sets after how many seconds.
- **Taking over:** the first version went from 0.76 to 0.03 radians a second in 1.5 seconds and sank about 13 cm in half a second. The owner noticed ("abruptly") and had the idea to look back at how he was moving. Now each part of him carries on with its own sway (its middle, width and speed, measured over the last 3 to 10 seconds, a slider), and gives way to the drawn pose over 0.7 times that long. His steps keep their rhythm and get smaller and rarer. Only the part where he was already standing counts, so soon after getting up there is only about a second to look at; the slider then mostly sets how gradual it is. The first foot only lands as far away as his leg can reach. If his weight is heading more than 27 cm away from his feet, he is falling, and physics keeps him.
- **His weight is what is steered.** The body is placed so that his weight ends up over the chosen spot, so blue makes up for whatever yellow does.
- **Checked:** 40 heaps, 40 seconds of idling each. He idled in 39; in the other he hadn't got up within 30 seconds. A flat planted paw moved less than 1 mm from one step to the next. While he settles, a paw still tipped from the physics may drag, and a fast paw can touch down up to 1.5 cm too deep for a moment.
- **Pushes:** after 144 pushes (from none to 0.8 m/s, both ways of getting up) he stayed up 116 times and got up again the other 28.

## 17. Walking and running on two feet

In `getting-up/idle-two.js` (2026-12-29), drawn by code like the idle, no training. Walk and run are two lists of numbers (`WALK`, `RUN`), and everything between is a mix.

- **Steps:** each paw lands where it will be under his hip halfway through its time on the floor, and stays there. A walking paw is down 62% of the time, a running one 37%, so there is a moment with none down. He lifts his heel and pushes off from his toes.
- **Yellow** swings the leg opposite to blue's, about an eighth of a stride later. The first version swung the same side.
- **Turning:** no joint in his legs can turn a paw, so a paw on the floor turns on the spot with him.
- **A leg at the end of its reach** steps at once, and holds him back until the other paw is down.
- **Checked:** 5 minutes with a joystick jerked about at random and moves started halfway, and 5 minutes of wandering, for both ways of getting up. A planted paw slipped more than 4 mm in 0.15% of steps of the clock at worst with the joystick (4.6 cm once), and 0.02% wandering. Nothing went more than 1.2 cm through the floor.
- **The first run looked choppy** (the owner noticed), for three reasons. He is worked out 50 times a second and a screen draws 60, so every sixth picture was the same twice: now each picture is a mix of his last two moments. The knee went from straight to folding in one step of the clock as the paw left the floor: now it folds while the heel comes up (its sharpest jerk went from about 810 to 230 rad/s²). And the steps were too quick: 0.72 s for a left and a right instead of 0.62.
- **Turning from standing:** his weight and yellow lean towards where he is told to go, 0.2 s later the leg on that side steps out, and only then does he turn. Careful: a positive pitch in yellow's belly and waist leans him *back*.
- **Checked again** the same way: at worst a paw slipped 9 mm in one step of the clock, under the jerked joystick.

## 18. Flat paws on two feet

The copy **Flat paws** (2026-12-29), for **On two feet** and **Up on one knee**. The owner noticed that he often stands on the side of a paw.

Fresh heaps in the page's own code, idle off, every blue paw that carries weight:

| | On two feet, before | Flat paws | Up on one knee, before | Flat paws |
|---|---|---|---|---|
| Heaps | 200 | 200 | 150 | 150 |
| 4 balls down (flat) | 12% | **55%** | 28% | **51%** |
| Only the 2 along one side | 38% | 21% | 37% | 21% |
| 1 ball down | 34% | 4% | 18% | 5% |
| Standing at 10 s (knee: 20 s) | 190 | 198 | 127 | 139 |
| Falls | 177 | 61 | 39 | 17 |
| Steps in 10 s | 26.7 | 13.6 | 15.3 | 15.7 |
| Small hops in 10 s | 3.1 | 4.7 | 2.7 | 5.3 |

`edges.mjs` (25 heaps): flat 18% to 50% on two feet, 45% to 55% after the knee.

**What was wrong**

- **The balance formula stood him on his edges on purpose.** 2 of its 17 stances were worked out with his feet 60 cm apart and both ankles at their 40 degree limit. Flat paws goes without them.
- **The points let it pass.** Training called a ball "down" within 12 mm of the floor, and half a paw still earned half the points.
- **He couldn't feel it.** His ankle angles weren't among his senses. Now they are.
- **He had never practised a real handover** from the getting-up brain, only made-up starts. The recorded ones include his memory of the last quarter second; without that, practice and page disagreed. His own falls had to be mixed in too.

**How:** from the catching brain, 28 minutes with new points, then 29 minutes with the ankle sense and real handovers. Same body, no ankle muscle. After the knee the older catching brain still helps for 2 seconds, because the knee brain practised together with it.

**Not solved**

- **Small hops** (landing within 12 cm) went up, though they cost points in every direction. A third practice of 28 minutes with double the cost gave 3.7 and 4.4, but 51% and 48% flat and more falls (85) on two feet. Not used.
- While the formula alone holds him, a paw is still on its side about a quarter of the time. The formula doesn't learn. Next to try: stances and costs that keep the ankles level, or a stiffer ankle spring (a new body).

Files: [two-feet/flat/](two-feet/flat/README.md).

## 19. Changing between two feet and four

2026-12-29. No new training. The lift is the one from section 14, and the Calmer brain catches him on the way down.

- **Up:** on four legs he steps into the pose the lift begins with (drawn, 0.9 s), then the trained lift takes over in the physics.
- **Down** (replaced the same day, see section 20): the lift played backwards as far as the knee (drawn), then he lets go at step 90 of 214. From there it is physics: the lift's muscle pulls in reverse, and the Calmer brain after 0.8 s.

| | Smooth |
|---|---|
| Two feet to four | 60 of 60 |
| Four to two feet | 60 of 60 |

Smooth means he got there without falling and starting again. The first 72 were run before the shake and tilt code was merged in, the other 48 after, with 2 of the same 3 random seeds. A further 12, each interrupted by a shove, a tilt or a change of mind, all ended where asked, in 4 to 14 s.

**What we learned**

- Falling straight from standing always ended on his belly. He has to be low first, so he kneels.
- His tails decide it. Held still they act as weights that keep him from tipping over. They have to swing into place as he lets go.
- The lift twists him a quarter turn or more. Backwards that looked like a spin, so on the way down the twist is taken out, round the paw he stands on.

## 20. Flips, and yellow underneath

2026-12-29. No new training. Turned half round about the way his belly faces, yellow's body is exactly blue's (checked: paws within 1e-15 m). So when yellow stands underneath, the two trade places and the brains never know.

- Random riding on the joystick with flips, 150 s each, 8 runs: 208 flips, never lost his balance. Paws at most 3 cm into the floor, and at most 4 cm off their spot.
- 36 shoves (1.6 m/s) in the middle of a flip or a change, with either half underneath: 36 times back to idling, in 5 to 21 s.
- Coming down onto four legs is drawn now (0.9 s): 72 of 72 smooth. Up is still the trained lift: 69 of 72, the other 3 stumbled and got up by themselves.
- Wandering for 5 minutes, three ways: 7 to 9 flips by himself, never fell.

## 21. Own balance: standing still and walking by his own muscles

The copy **Own balance** (2026-12-29), under **Up on one knee**, with **Idle once he is up** switched off. Nothing here is drawn: it is all physics, so he can stumble. The drawn walk (section 17) is still the one with the joystick.

**Why he fell:** in 200 heaps he finished the push 199 times, but 64 of those fell within 10 seconds, 46 of them in the first 3. He falls as he arrives. So he practised from 1,022 recorded arrivals, on different floors and strengths.

| 25 fresh heaps in the page, idle off, 20 s | Flat paws | Own balance |
|---|---|---|
| Never fell | 22 | 22 |
| Steps in 10 s, standing | 8.6 | **1.7** |
| Hops in 10 s, standing | 2.1 | **0.4** |
| Loaded paw flat | 49% | 51% |

**Walking:** 0 to 40 cm/s asked (slider **Walk**), up to 34 cm/s reached. In 115 walks of 10 seconds, at three speeds, he fell in none. 20 steps and 0 hops in 10 s. The paws pass each other: at 40 cm/s one lands 16 cm ahead and the other 12.

**The hop rule** (the owner's): a paw that lands again while the other hasn't stepped in between is a hop, whichever way it went. It costs a lot, both paws in the air too, and a single catch step only a little.

**How:** small corrections on top of the catching brain and the formula, for both dogs. Standing took 45 minutes. Walking also has a simple stepping pattern to follow (16 numbers, found by search) and a soft hand against tipping that fades to nothing.

**What didn't work**

- Walking on points alone: first one paw dragged while the other hopped, then he stood still and took the penalty.
- The first search for a pattern: it swayed without lifting a paw. Only real left-right steps count now.
- The numbers hid a limp: one paw always stayed in front. Seen in pictures, fixed with a rule about where each paw lands.
- **Turning:** 20 minutes with points for it, no change. No joint in his legs can turn a paw.

**Not solved**

- A shove of 0.4 m/s is fine (20 of 20 kept walking), 0.8 m/s is not (4 of 20; the others got up again).
- Told to stop, he stands still in 16 of 18.
- Walking, a loaded paw is flat only 34 to 40% of the time, and the paws still skid.
- On carpet the push itself fails, before any of this starts.

Files: [two-feet/steady/](two-feet/steady/README.md).

## 21. Getting up, drawn

2026-12-29. Going from four legs to two used the trained lift of section 14. In 18 lifts his ankles wobbled at about 120 degrees a second, both feet together shuffled about 1.4 m, and he took 4 or 5 small steps. It was rewarded for getting up, not for quiet feet. Now it is drawn, with his paws pinned: 48 of 48 got up (standing, walking, trotting, running), shuffling 1 to 2 cm in all. The trained lift is still what he uses out of a heap.
