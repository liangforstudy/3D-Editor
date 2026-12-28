# PLAN: spirit paws (snow leopard's magic hands and paws)

Status, 2026-12-25: first test page built, and put on GitHub as a standalone page when the user asked for it as HTML: https://liangforstudy.github.io/3D-Editor/spirit-paws/ (folder `spirit-paws/` on `main`; source in `tools/spirit/` on the branch `spirit-paws`, with a README). The artifact "Spirit paws test" is the same page. Waiting for the user's verdict and an iPhone test. Not in the app: ask first.

## Decided by the user, 2026-12-25
- Three looks, all giving off light: the current **blue ghost**, a **yellow glow**, and **fire**. Animated like a Houdini simulation.
- **Fire is realistic:** hot orange glow under the paws (the source), burning up into red, then smoke. The smoke starts at the top of the paw.
- **The fire paw is made entirely of flame**, nothing solid inside. Hands too, not only paws.
- Less smoke over the parts that should be readable.
- Reference: Corridor Crew's talks on what makes movie fire look good or bad.
- They are looks to pick from, but the user loves the idea of **moods** as well.
- First version: the three looks, the movement, the fire entrance. **The user loves the extras below; they come later.**

## The user's feedback on the first version, 2026-12-25 (done in version 2)
- **Every slider belongs to its own look.** Fire's light is 250%, blue and gold 100%.
- **No swiping back and forth:** all controls fit on one phone screen. A row of looks, a grid of setting names, one slider. Vanish, movement, view and coat are buttons on the picture.
- **Medium kept dropping to Low on the iPhone 15.** Now about half the work a frame: the simulation runs 30 times a second, and empty air is skipped. If it is still slow, only the flames get softer; the chosen quality never changes. **Timed by the user on their iPhone, 2026-12-26, Medium: 55 fps for All of her, 50 fps for A paw** (four paws in view). Not checked whether the flames had been softened at the time.
- **Hidden in the dark: the user likes it.** A black panther in the dark, only the ghost paws and hands showing. The Room slider goes from hidden (0%) to lit. The first version's fog, which hides her more the further out you zoom, is kept as a Fog button (asked for by the user); it starts off.
- **Black panther skin:** a recolour first (built as the Panther coat: near black, faint spots), **an actual fursuit later**.

## Claude's choices, not confirmed
- Gold is a paler honey yellow with hardly any smoke, so it differs from the orange fire.
- Toes stay readable through dark red creases, bright edges, the hottest spots at the pads, and smoke thinned out in front of a paw.
- Vanishing in fire: it burns out through red coals into smoke. Blue and gold only fade in and out for now.

## The extras: built 2026-12-26 on their own branch, as the user asked
**The user stopped here on 2026-12-26 ("let's wrap up").** Branch `spirit-paws-extras` (source in `tools/spirit/`). Live as its own page beside the first one: https://liangforstudy.github.io/3D-Editor/spirit-paws-extras/ . The artifact "Spirit paws, with extras" is the same page. Not in the app. The user's screenshot of the first extras version showed 58 fps on their iPhone; the version below isn't timed there yet.

Asked for by the user on 2026-12-26, all built:
- Swipe, Punch and Clap as separate, stronger moves. Punch closes a real fist.
- Slither flows one way, from her head to her tail, body and glow together.
- Going down and getting up: front first.
- Her body glows whenever her paws are lit. Each part takes the colours of the nearest paws.
- Paws button: pick any of the six, give each its own look or mood, or hide it. Hands button: show or hide both hands.
- Fixed: a fire paw pushed into the floor split in two.
- To check a hard-to-see shape, draw it on a coloured background with a different colour where parts hit each other (`tools/spirit/fist-check.py`).

Changed by the user later on 2026-12-26, built:
- **Clap:** the shockwave in the air stays right at the clap; only the one on the ground comes later (0.26 s), because the clap is its source.
- **Punch:** no claw streaks, as the claws are tucked into the fist. One broad, soft smear instead. Claw streaks stay for open hands.

**Next move, asked for by the user for later (not built): a ground slam.** She slams her paws on the ground and shockwaves come from the feet. The ring, shake and floor code in `land` can be reused.

Open: whether the moves feel right in motion. Fingers still pass slightly into the palm at the knuckles, hidden inside the fist. The app's own Slither still has the old mixed timing in her head, chest and waist: offered, not decided. A real fursuit for the panther is for later.

Everything in the list below is in it too. Claude's choices, not confirmed:
- Five moods: Calm, Sad (blue), Happy (gold), Annoyed, Furious (fire). A mood picks the look and turns its settings up or down on top of the user's sliders; tapping a look clears the mood.
- Blue to fire: heat climbs the paw from the pads for about a second, then it catches. Fire to blue or gold: burns out to smoke first.
- The body glow and eyes stay visible at Room 0%. The Body slider at 0 leaves only the paws.
- Slither lies as in the app, but its wave was made again for this page. The paws vanish and the light runs down her spots to the tail tip.
- Paw prints appear in Run, or when a paw is dragged to the floor.

## The extras as planned (the user loves these)
- **Moods:** calm or sad = blue (sad is dimmer, mist sinks); happy or proud = gold; angry = fire (annoyed = dim red coals, paw still clear, smoke only off the top; furious = full blaze). Changing mood: the mist heats up from under the paws until it catches. Later her expressions could set it off (another agent does faces).
- Entrances for blue (mist gathers and tightens into a hand) and gold (sparks fly in and join).
- Paw prints that fade: embers, frosty mist, soft shine.
- Heat shimmer above the fire.
- Glow inside her body where the arms and legs went in (Claude's favourite).
- Eyes with a glint in the same colour.
- Slither: no ghost paws, so a faint glow runs down her spots with the wave.

## How the test page works
- One HTML page, three.js from jsDelivr. She is a still model in the Floating form; only the paws move.
- Six small boxes of air (one per paw), each a real fluid simulation on the graphics chip: heat, smoke, mist, swirls, pressure. Medium is 36 x 54 x 36 cells a box. The box moves with the paw, so flames trail.
- The paw shape is a stored distance field made from the app's own Ghost hands and Ghost paws, plus the distance to the real paw pads and a map of the creases between toes. The flames on the paw are drawn from that; the loose flames and smoke come from the simulation.
- Under 36 fps for 2 seconds, the flames are drawn at a lower resolution, step by step, and sharpen again at 56 or more.

## To bring it into the app
- It needs the paw shapes prepared when the character is built, and a way to run only while the ghost paws show. Check the phone's speed first.

## New layout and new movement, live on the extras page since 2026-12-27
**Layout, for new users:** four tabs at the bottom, Moves, Look, Paws, Scene. It opens on Moves. The Moves icon is one of four cat taurs, two of them drawn by the user: random each visit, or picked under Scene > Icon. Swipe, Punch, Clap, Slam and Jump play once a tap. Tips are under "?", and Start over asks first.

**The user's rules for how she moves:**
- In the slither the front of her cat half never leaves the floor. The lower she goes, the more of her front touches, down to her chest, while she looks at what's in front of her.
- No bulging belly when she lowers.
- Standing while doing moves, her paws are on the floor.
- Run on 6: her whole upper body slides back, and curls and stretches with each stride.
- Run to slither: she dives like a penguin. Touching the ground slows her down, she slithers very fast to keep her momentum, then slowly gets up to the angle set in Front up, never mechanically.
- Slither to run: the same in reverse, a surge forward.
- Her tail flows behind her smoothly. A hard limit on how far each tail bone turns made it snap from pose to pose: don't do that again.

**Still open:** a small patch in the crease under the tail stretches to about 3.5 times. Stand to Slither still goes down the old way. The main app does not have any of this.

## Buttons grouped, live on the extras page since 2026-12-28
- Moves: **Gait** (Stand, Run on 4, Run on 6, Slither) and **Actions** (Swipe, Punch, Clap, Slam, Jump), with a **Loop** switch that repeats the action. Turned off, she finishes the round she is in, then stands.
- **Speed** goes up to 400%. **Slither front up** (was Front up) sits below it and shows only in the slither.
- Fine-tune: **Lighting** (Brightness, Body glow, Haze) and **Effects** (Energy, Smoke, Turbulence, Paw prints). Turbulence was Wildness: that word, and Violence, could mean how she behaves instead of how the paw effects look.
- **Coat** is one Leopard / Panther toggle, Leopard by default.
- **A hand dragged to the floor** lies flat on its palm, fingertips touching first. In the code: `FLAT`, `PALM`.
- **Handprints:** her hands leave a print of their own, life size: four fingertips with a pad behind each, a thumb, and a palm with two creases. The user loves how it shows that hands and paws are different yet related. In the code: `hand` in the prints' shader.

## Colour designs, live on the extras page since 2026-12-28
**Decided by the user, 2026-12-28:** use only the looks there are (blue, gold, fire); Fire to ice and Split in half can also be reversed; in Diagonal and Odd one out you choose the position, or leave it random. Favourites: Police (blue and fire swapping) and Rainbow (the three looks going round, with fire going out and lighting again). Wanted it straight on the live page.
- Paws, Designs: Random, Traffic lights, Fire to ice, Split in half, Diagonal, Odd one out, Police, Rainbow. In the code: `DESIGNS`.
- Traffic lights: fire is red, blue is green, gold is amber. The pairs light in turn; the others are dim (coals).
- **Run on 4:** the smoke of her hands follows physics and trails behind her, like that of her other paws (the user, 2026-12-28; it was drawn to her shoulders for a short while).
- Claude's choices, not confirmed: a look or mood picked by hand takes those paws out of the design; with some paws picked, only those change; Random only reshuffles when tapped; changes every 3 s (Police, Traffic lights) or 5 s (Rainbow), 2 to 12 s, with a Stop button; paws light and burn out faster in Police (2.2 times).
- Not timed on the user's iPhone yet.

**Next, new looks one at a time, to be talked through first (the user's ideas):** Frost, an icy blue (today's blue looks ghostly, not icy; it stays as it is); Water, a misty paw made of water; Earth, green like grass, with earthly energy. Not sure about pink and purple. Claude suggests starting with Frost.
