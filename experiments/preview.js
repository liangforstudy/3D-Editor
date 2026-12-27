/* Moving thumbnails. A card whose picture is listed here gets frames to show instead:
   with a mouse, it rests on the middle frame, and moving across the card runs through the frames, like hovering a clip in Premiere Pro's bin;
   without a mouse, it shows a random still (first, middle or last frame of a random set).
   It goes by the picture's name, so choosing another picture for the card in edit mode turns this off. */
(() => {
const FRAMES = 11, CLIPS = { 'cat-dog.jpg': ['standing', 'legs-out', 'knees-out'].map(p => 'cat-dog/' + p + '/') };
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches, pick = n => Math.floor(Math.random() * n), MID = (FRAMES - 1) / 2;
document.querySelectorAll('#cards .g > a').forEach(card => {
  const img = card.querySelector('img'), name = img && img.getAttribute('src'), sets = CLIPS[name];
  if (!sets) return;
  const dir = sets[pick(sets.length)], url = i => dir + String(i + 1).padStart(2, '0') + '.jpg';
  const rest = mouse ? MID : [0, MID, FRAMES - 1][pick(3)];
  img.dataset.path = name;   // what the editor saves
  img.onerror = () => { img.onerror = null; img.src = name; };
  img.src = url(rest);
  let frames = null, want = rest, cv = null;
  const active = () => !document.body.classList.contains('editing') && img.isConnected && img.dataset.path === name;
  const show = () => {
    if (!cv) return;
    cv.hidden = want === rest || !active();
    const f = frames[want];
    if (cv.hidden || !f.ready) return;   // still loading: keep the last frame until it arrives
    cv.getContext('2d').drawImage(f, 0, 0, cv.width, cv.height);
  };
  const load = () => {
    if (frames) return;
    frames = Array.from({ length: FRAMES }, (_, i) => { const f = new Image(); f.src = url(i); f.decode().then(() => { f.ready = true; if (i === want) show(); }, () => {}); return f; });
  };
  const move = e => {
    if (e.pointerType !== 'mouse' || !active()) return;
    load();
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = 864; cv.height = 540;
      cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;aspect-ratio:16/10;pointer-events:none';
      card.style.position = 'relative'; img.after(cv);
    }
    const r = card.getBoundingClientRect();
    want = Math.max(0, Math.min(FRAMES - 1, Math.floor((e.clientX - r.left) / r.width * FRAMES))); show();
  };
  card.addEventListener('pointerenter', move);
  card.addEventListener('pointermove', move);
  card.addEventListener('pointerleave', () => { want = rest; show(); });
  if (mouse) addEventListener('load', () => setTimeout(load, 600));   // so the first hover doesn't wait
});
})();
