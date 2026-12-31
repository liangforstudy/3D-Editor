# Merge playground

https://liangforstudy.github.io/3D-Editor/experiments/merge-playground/

An empty room and a wooden drawer. Pull the drawer open, drag characters into the room, and merge up to three of them from any side or from above. There are no words on the page; add `?debug` or `/debug` to the address for names, sliders and pictures a second.

- **The drawer** is on the right: pull or tap its front. Drag a character out, back in, or to another place in it; that is remembered on the device. The round button puts everybody back.
- **A body:** drag to move him. Near somebody he merges, by the side he came from. Push on right through and one of them takes over.
- **Above somebody:** let go and he falls onto him and merges. Pull him up by his upper half to take him out.
- **Merged:** pull one half away to take him out, push to move both, swipe up or down to reveal one side.
- **A turntable:** drag to turn him.
- **Sliders:** a row for each join, left merge (the middle is half and half, further on whoever has more takes over), right reveal. The thick row moves all of them.
- **Buttons with heads:** how many heads they have together.

Made from the branch `merging-characters`, `tools/catdog/any/`. Don't edit it here: change it there, run `page.mjs`, and copy `out/playground/` here. The plan: [`plans/one-body.md`](../../plans/one-body.md), "Rewrite".
