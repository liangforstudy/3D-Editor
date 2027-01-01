# Merge playground

https://liangforstudy.github.io/3D-Editor/experiments/merge-playground/

An empty room and a wooden drawer. Pull the drawer open, drag characters into the room, and merge up to three of them from any side or from above. There are no words on the page; add `?debug` or `/debug` to the address for names, sliders and pictures a second, or `/fps` for only pictures a second.

- **The drawer** is on the right: pull or tap its front. It stays where you let go, comes out further if you keep pulling, and scrolls with a swipe on the wood. It closes when somebody is put out and opens when you hold somebody over its handle. Drag a character out, back in, or to another place in it; that is remembered on the device. Several of the same pile up in it; closed and opened again there is one of each, and none of whoever is still out. Whoever comes out is put beside the others, not into them. The round button puts everybody back.
- **A body:** drag to move him. Dashed lines show when he is in line with somebody, and he snaps to them. Near somebody he merges, by the side he came from. Push on right through and one of them takes over. Near somebody he turns and snaps to the nearest way in which they can be merged: side by side facing the same way, or front and back.
- **Two of the same:** the third button splits a character in two. Merged again they are one; for two heads press the button with two heads first. Twelve characters at most.
- **Above somebody:** let go and he falls onto him and merges. Pull him up by his upper half to take him out.
- **Buttons:** tap somebody who stands alone, then turn him upside down, put him on all fours or split him. They are on the left, or under his turntable together with his sliders: the button in the top left corner goes from one layout to the other.
- **A phone on its side:** the buttons and heads are in one row along the top, the sliders of both joins beside each other at the bottom, and the camera stands a little further back. With the buttons under the turntable, the picture moves up to make room.
- **Heads:** the two arrows beside the number: one, two or three heads for the character you tapped, two at most when he is upside down. Or drag his head: it becomes two, drag it again and it is three. Pull the legs, or press the split button, to take him apart.
- **On all fours:** bring him up behind somebody and they become a taur. One more behind that and it is a train.
- **Upside down:** also with a second finger while you hold somebody. Drop him like that on another one and they are joined at the waist.
- **Taking them apart:** the split button (two figures with arrows outwards) shows as soon as some are merged or you drag them; tap it and everybody stands on his own again. If it isn't there, tap them first.
- **Merged, they are one character:** drag the body to move him, the legs to pull him apart, flick the upper half and they jump apart, drag slowly up or down to reveal one side.
- **A turntable** (the arrows): drag sideways to turn him, up or down to move the camera. The paws are his front and back, the red dots his sides.
- **Whose buttons:** the plate with the face shows who the buttons are for, of several who are one all their faces; his turntable has a ring of gold. The faces at the ends of a merge slider show who it is between. Whoever stands on the left is at the left end, also when you turn the view. The split button: a figure with a plus makes another one of him, a figure cut in two takes those who are merged apart.
- **Palms or fingertips:** the button with the hands, beside the one in the top left corner (below it with the phone on its side), for everybody. Its picture shows what they do now.
- **Lights on the turntables:** the paw or red dot on the side by which somebody is about to merge lights up, on both turntables, until they are one.
- **Two who are only part way in each other:** push a third one into one of them and he takes them along, until they are one.
- **No room beside somebody:** hold whoever you bring at the edge of the screen. He goes to that side, and the camera moves over and back until both fit. Once he is put down it comes in again.
- **Sliders:** two for each join, in portrait one under the other, on a phone on its side next to each other: first merge (the middle is half and half, further on whoever has more takes over), then reveal. The thick one with all the faces merges everybody at once; the small button above its middle (behind the faces with the phone on its side) takes everybody apart.
- **Buttons with heads:** how many heads they have together.
- **Debug** (`/debug`): `doExpnsiveClac` works everything out for every picture, to compare the speed; a button for each character says whether he can split. Who can't has a copy in the drawer the next time it is opened.

Made from the branch `merging-characters`, `tools/catdog/any/`. Don't edit it here: change it there, run `page.mjs`, and copy `out/playground/` here. The plan: [`plans/one-body.md`](../../plans/one-body.md), "Rewrite".
