# Merge playground

https://liangforstudy.github.io/3D-Editor/experiments/merge-playground/

An empty room and a wooden drawer. Pull the drawer open, drag characters into the room, and merge up to three of them from any side or from above. There are no words on the page; add `?debug` or `/debug` to the address for names, sliders and pictures a second.

- **The drawer** is on the right: pull or tap its front. Drag a character out, back in, or to another place in it; that is remembered on the device. The round button puts everybody back.
- **A body:** drag to move him. Tap him twice to stand him on his head. Near somebody he merges, by the side he came from. Push on right through and one of them takes over. Who faces the side of another one can't merge with him: they bump.
- **Legs of one alone:** pull them and he splits into two of himself. Five characters at most. Put back in the drawer, two of the same are one again.
- **Above somebody:** let go and he falls onto him and merges. Pull him up by his upper half to take him out.
- **Upside down:** while you hold somebody, tap the round button on the left, or anywhere with a second finger. Drop him like that on another one and they are joined at the waist.
- **Merged, they are one character:** drag the body to move him, the legs to pull him apart, flick the upper half and they jump apart, drag slowly up or down to reveal one side.
- **A turntable** (the arrows): drag to turn him.
- **Sliders:** a row for each join, left merge (the middle is half and half, further on whoever has more takes over), right reveal. The thick row moves all of them.
- **Buttons with heads:** how many heads they have together.
- **Debug** (`/debug`): `doExpnsiveClac` works everything out for every picture, to compare the speed; a button for each character says whether he can split. Who can't has a copy in the drawer the next time it is opened.

Made from the branch `merging-characters`, `tools/catdog/any/`. Don't edit it here: change it there, run `page.mjs`, and copy `out/playground/` here. The plan: [`plans/one-body.md`](../../plans/one-body.md), "Rewrite".
