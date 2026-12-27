/* Moving thumbnails. A card whose picture is listed here gets frames to show instead:
   with a mouse, the line between the two follows the mouse from anywhere on the page (left of them: two dogs, right of them: two cats).
   It starts on the middle frame, and stays where it was when the mouse leaves the window;
   without a mouse, it shows a random still (first, middle or last frame of a random set).
   It goes by the picture's name, so choosing another picture for the card in edit mode turns this off. */
(() => {
const FRAMES = 11, CLIPS = { 'cat-dog.jpg': ['standing', 'legs-out', 'knees-out'].map(p => 'cat-dog/' + p + '/') };
// where the line stands in each frame, across the picture (0 left edge, 1 right edge), measured from the frames
const LINE = [.34, .385, .41, .448, .485, .5, .515, .552, .59, .64, .68];
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches, pick = n => Math.floor(Math.random() * n), MID = (FRAMES - 1) / 2;
document.querySelectorAll('#cards .g > a').forEach(card => {
  const img = card.querySelector('img'), name = img && img.getAttribute('src'), sets = CLIPS[name];
  if (!sets) return;
  const dir = sets[pick(sets.length)], url = i => dir + String(i + 1).padStart(2, '0') + '.jpg';
  const rest = mouse ? MID : [0, MID, FRAMES - 1][pick(3)];
  img.dataset.path = name;   // what the editor saves
  img.onerror = () => { img.onerror = null; img.src = name; };
  img.src = url(rest);
  let frames = null, want = rest, now = rest, cv = null, raf = 0;
  const active = () => !document.body.classList.contains('editing') && img.isConnected && img.dataset.path === name;
  const show = () => {
    if (!cv) return;
    cv.hidden = !active();
    if (!cv.hidden && frames[now].ready) cv.getContext('2d').drawImage(frames[now], 0, 0, cv.width, cv.height);   // still loading: keep the last one
  };
  // one keyframe per screen refresh, so a big jump of the mouse wipes across instead of popping
  const step = () => { raf = 0; now += Math.sign(want - now); show(); if (now !== want) raf = requestAnimationFrame(step); };
  const load = () => {
    if (frames) return;
    frames = Array.from({ length: FRAMES }, (_, i) => { const f = new Image(); f.src = url(i); f.decode().then(() => { f.ready = true; if (i === now) show(); }, () => {}); return f; });
  };
  const move = e => {
    if (e.pointerType !== 'mouse' || !active()) return;
    load();
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = 864; cv.height = 540;
      cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;aspect-ratio:16/10;pointer-events:none';
      card.style.position = 'relative'; img.after(cv);
    }
    const r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    want = LINE.reduce((best, l, i) => Math.abs(l - x) < Math.abs(LINE[best] - x) ? i : best, 0);
    if (!raf) raf = requestAnimationFrame(step);
  };
  addEventListener('pointermove', move);
  if (mouse) addEventListener('load', () => setTimeout(load, 600));   // so the first move doesn't wait
});
})();
