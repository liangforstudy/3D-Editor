/* Owner-only editor for this page, the same idea as liangforstudy.github.io/#edit.
   Open /3D-Editor/experiments/#edit. Visitors can't change anything: saving makes a commit on GitHub,
   which needs a token that can write to this repo, and edit mode won't open without one.
   It rewrites only what is between the CARDS markers in index.html. */
(() => {
const OWNER = 'liangforstudy', REPO = '3D-Editor', DIR = 'experiments/', FILE = DIR + 'index.html';
const API = 'https://api.github.com/repos/' + OWNER + '/' + REPO;
const OWN_KEY = '3dEditorSiteToken';   // a token pasted on this page
const HOME_KEY = 'siteEditToken';      // the homepage's token: same web address, so this page can use it too
const START = '<!-- CARDS:START', END = '<!-- CARDS:END -->';
const page = document.getElementById('cards');
if (!page) return;

const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const fail = (text) => Object.assign(new Error(text), { plain: true });

// ---------- Page -> clean HTML ----------
const ED = '.ed-handle,.ed-ph,.ed-row-add';
const pathOf = img => img ? img.dataset.path || img.getAttribute('src') || '' : '';
const textOf = n => { if (!n) return ''; const c = n.cloneNode(true); c.querySelectorAll(ED).forEach(x => x.remove()); return c.textContent.trim(); };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = s => esc(s).replace(/"/g, '&quot;');
function cardVals(a) {
  const img = a.querySelector('img');
  return { title: textOf(a.querySelector('h2')), desc: textOf(a.querySelector('p')), link: a.getAttribute('href') || '', pic: pathOf(img), alt: img ? img.alt : '' };
}
function build(doc) {
  const box = doc.getElementById('cards');
  if (!box) return null;
  let o = START + ' - edit at experiments/#edit, or by hand; keep these two marker lines -->\n<div id="cards">\n';
  o += '<h1>' + esc(textOf(box.querySelector('h1'))) + '</h1>\n<p class="intro">' + esc(textOf(box.querySelector('.intro'))) + '</p>\n';
  box.querySelectorAll(':scope > section').forEach(s => {
    const t = textOf(s.querySelector(':scope > .st'));
    o += '<section>\n' + (t ? '<h2 class="st">' + esc(t) + '</h2>\n' : '') + '<div class="g">\n';
    s.querySelectorAll('.g > a').forEach(a => {
      const v = cardVals(a);
      o += '<a href="' + attr(v.link) + '">' + (v.pic ? '<img src="' + attr(v.pic) + '" alt="' + attr(v.alt) + '">' : '') +
        '<div><h2>' + esc(v.title) + '</h2><p>' + esc(v.desc) + '</p></div></a>\n';
    });
    o += '</div>\n</section>\n';
  });
  return o + '</div>\n' + END;
}
let baseline = build(document);

// ---------- GitHub ----------
let token = null, branch = 'main';
async function gh(path, method, body) {
  const headers = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token };
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(API + path, { method: method || 'GET', headers, cache: 'no-store', body: body && JSON.stringify(body) });
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) throw Object.assign(new Error((data && data.message) || 'HTTP ' + res.status), { status: res.status });
  return data;
}
async function checkAccess() {
  branch = (await gh('')).default_branch || 'main';
  // The repo's own answer shows what the account may do, not the token. Storing a loose scrap of
  // text really tests the token, and nothing shows up in the repo.
  await gh('/git/blobs', 'POST', { content: 'edit check', encoding: 'utf-8' });
}
function friendly(e) {
  if (e.plain) return e.message;
  if (e.status === 401) return 'GitHub rejected the token (expired or wrong?).';
  if (e.status === 403 || e.status === 404) return 'This token can’t write to ' + REPO + ' yet.';
  if (e.status === 409 || e.status === 422) return 'Something else was saved to GitHub at the same moment. Tap Save again.';
  if (!e.status) return 'Couldn’t connect to GitHub. Check your internet and try again.';
  return 'GitHub error: ' + e.message;
}
const fromB64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));

// ---------- Small helpers ----------
function el(tag, props, ...kids) { const n = Object.assign(document.createElement(tag), props || {}); n.append(...kids); return n; }
const btn = (text, cls) => el('button', { type: 'button', className: 'ed-btn ' + (cls || ''), textContent: text });
function armed(b, label, sure, action) {   // two taps instead of a browser confirm box
  let t;
  const off = () => { clearTimeout(t); b.classList.remove('armed'); b.textContent = label; };
  b.textContent = label;
  b.addEventListener('click', () => {
    if (b.classList.contains('armed')) { off(); action(); return; }
    b.classList.add('armed'); b.textContent = sure; t = setTimeout(off, 3000);
  });
  return b;
}

let sheet = null;
function closeSheet() { if (sheet) { sheet.remove(); sheet = null; } }
function openSheet(title, ...kids) {
  closeSheet();
  sheet = el('div', { id: 'edSheet' }, el('div', { className: 'ed-box' }, el('h3', { textContent: title }), ...kids));
  sheet.firstChild.setAttribute('role', 'dialog'); sheet.firstChild.setAttribute('aria-label', title);
  document.body.append(sheet);
}
function field(label, value, ph, tall) {
  const input = el(tall ? 'textarea' : 'input', { value, placeholder: ph || '', spellcheck: !!tall, autocomplete: 'off' });
  if (tall) input.rows = 3;
  return [el('label', {}, label, input), input];
}

// ---------- Login ----------
const leaveHash = () => history.replaceState(null, '', location.pathname + location.search);
let editing = false, busy = false, opening = false, bar, msgEl, saveBtn, discardBtn;
function showGate(errText) {
  const input = el('input', { type: 'password', placeholder: 'github_pat_…', autocomplete: 'off' });
  const err = el('div', { className: 'ed-err', textContent: errText || '' });
  const go = btn('Unlock', 'primary'), cancel = btn('Cancel');
  const a = (href, t) => el('a', { href, target: '_blank', rel: 'noopener', textContent: t });
  const home = !!lsGet(HOME_KEY);
  const help = home
    ? el('div', {}, 'Easiest: ', a('https://github.com/settings/personal-access-tokens', 'open your tokens on GitHub'), ', edit the one your homepage uses, add ' + REPO + ' under “Only select repositories”, and save. Then come back and tap Unlock with the box empty.')
    : el('div', {}, a('https://github.com/settings/personal-access-tokens/new', 'Make a fine-grained token'), '. Repository access: ' + REPO + '. Permissions: Contents, Read and write.');
  openSheet('Edit mode', el('div', { textContent: 'Editing this page needs a GitHub token that can write to the ' + REPO + ' repo. It is kept only in this browser.' }), help,
    el('label', {}, home ? 'Or paste a different token' : 'Token', input), err, el('div', { className: 'ed-row' }, cancel, go));
  const tryIt = async () => {
    const own = input.value.trim(), t = own || lsGet(OWN_KEY) || lsGet(HOME_KEY);
    if (!t) { err.textContent = 'Paste a token first.'; return; }
    go.disabled = true; err.textContent = 'Checking with GitHub…';
    token = t;
    try { await checkAccess(); if (!sheet || !sheet.contains(input)) return; if (own) lsSet(OWN_KEY, own); closeSheet(); enterEdit(); }
    catch (e) { token = null; err.textContent = friendly(e); go.disabled = false; }
  };
  go.addEventListener('click', tryIt);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') tryIt(); });
  cancel.addEventListener('click', () => { closeSheet(); leaveHash(); });
}
async function openEditor() {
  if (editing || sheet || opening) return;
  opening = true;
  let last = null;
  for (const k of [OWN_KEY, HOME_KEY]) {
    const t = lsGet(k);
    if (!t) continue;
    token = t;
    try { await checkAccess(); opening = false; enterEdit(); return; }
    catch (e) { token = null; last = e; if (e.status === 401 && k === OWN_KEY) lsSet(k, null); }
  }
  opening = false;
  showGate(last ? friendly(last) : '');
}

// ---------- Edit mode ----------
const handle = kind => { const h = el('span', { className: 'ed-handle', textContent: '⠇', title: 'Drag to move' }); h.dataset.kind = kind; return h; };
function dressSection(s) {
  let h = s.querySelector(':scope > .st');
  if (!h) { h = el('h2', { className: 'st' }); s.prepend(h); }
  if (!textOf(h)) h.append(el('span', { className: 'ed-ph', textContent: 'No title (tap to add one)' }));
  h.prepend(handle('section'));
  s.append(el('div', { className: 'ed-row-add' }, btn('+ Add card', 'dash ed-add'), btn('+ Add section', 'dash ed-add-sec')));
}
function enterEdit() {
  editing = true;
  document.body.classList.add('editing');
  page.querySelectorAll('.g > a').forEach(a => a.append(handle('card')));
  page.querySelectorAll(':scope > section').forEach(dressSection);
  msgEl = el('div', { className: 'ed-msg' }); msgEl.setAttribute('role', 'status');
  saveBtn = btn('Save to GitHub', 'primary'); saveBtn.addEventListener('click', save);
  discardBtn = armed(btn(''), 'Discard', 'Tap again to discard', () => location.reload());
  const done = btn('Done');
  done.addEventListener('click', () => { if (busy) return; if (dirty()) say('You have unsaved changes. Save them, or tap Discard.'); else exitEdit(); });
  const out = armed(btn(''), 'Log out here', token === lsGet(HOME_KEY) ? 'Tap again: homepage too' : 'Tap again to log out', () => {
    if (busy) return;
    if (token === lsGet(HOME_KEY)) lsSet(HOME_KEY, null);
    lsSet(OWN_KEY, null);
    if (dirty()) { location.href = location.pathname; return; }
    exitEdit(); const o = document.getElementById('edOpen'); if (o && !lsGet(HOME_KEY)) o.remove();
  });
  bar = el('div', { id: 'edBar' }, msgEl, saveBtn, discardBtn, done, out);
  document.body.append(bar);
  refresh();
}
function exitEdit() {
  editing = false; token = null;
  document.body.classList.remove('editing');
  page.querySelectorAll(ED).forEach(n => n.remove());
  page.querySelectorAll('.st').forEach(h => { if (!h.textContent.trim()) h.remove(); });
  bar.remove(); leaveHash();
}
const say = t => { msgEl.textContent = t; };
const dirty = () => build(document) !== baseline;
function refresh(text) {
  const d = dirty();
  saveBtn.disabled = discardBtn.disabled = !d || busy;
  say(text || (d ? 'Unsaved changes.' : 'Drag ⠇ to move. Tap a card or any title to edit it.'));
}

// ---------- Save: the page and its new pictures go up together, as one commit ----------
const staged = new Map();   // 'pictures/x.jpg' -> { b64, url }
async function save() {
  if (busy) return;
  busy = true; refresh('Saving…');
  try {
    const head = (await gh('/git/ref/heads/' + encodeURIComponent(branch))).object.sha;
    const text = fromB64((await gh('/contents/' + FILE + '?ref=' + head)).content);
    const s = text.indexOf(START), e = text.indexOf(END);
    if (s < 0 || e < s) throw fail('The CARDS markers are missing from ' + FILE + ' on GitHub.');
    if (build(new DOMParser().parseFromString(text, 'text/html')) !== baseline)
      throw fail('The cards on GitHub don’t match this page: the site may still be updating, or Claude or another device changed it. Reload in a minute and redo the edit.');
    const region = build(document), tree = [];
    for (const [path, p] of staged) {
      if (!region.includes('"' + path + '"')) continue;
      say('Uploading picture…');
      tree.push({ path: DIR + path, mode: '100644', type: 'blob', sha: (await gh('/git/blobs', 'POST', { content: p.b64, encoding: 'base64' })).sha });
    }
    say('Saving…');
    tree.push({ path: FILE, mode: '100644', type: 'blob', content: text.slice(0, s) + region + text.slice(e + END.length) });
    const base = (await gh('/git/commits/' + head)).tree.sha;
    const t = await gh('/git/trees', 'POST', { base_tree: base, tree });
    const c = await gh('/git/commits', 'POST', { message: 'Update Experiments page (edit mode)', tree: t.sha, parents: [head] });
    await gh('/git/refs/heads/' + encodeURIComponent(branch), 'PATCH', { sha: c.sha });   // refused if anyone pushed since
    baseline = region; staged.clear(); busy = false;
    refresh('Saved ✓ The live site updates in about a minute.');
  } catch (err) { busy = false; refresh('Not saved. ' + friendly(err)); }
}

// ---------- Pictures ----------
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'picture';
const readB64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(r.error); r.readAsDataURL(f); });
async function stagePicture(file) {
  if (!/^image\//.test(file.type)) throw fail(file.name + ' isn’t a picture.');
  let out = file, ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/\W.*/, '');
  if (!/gif|svg/.test(file.type)) {   // shrink photos so the page stays quick; GIFs keep moving
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight));
      const c = el('canvas', { width: Math.round(im.naturalWidth * k), height: Math.round(im.naturalHeight * k) }), g = c.getContext('2d');
      g.fillStyle = '#241d1b'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88));
      if (b) { out = b; ext = 'jpg'; }
    } catch (e) { throw fail('This browser can’t open ' + file.name + '. Try a JPG or PNG.'); }
    finally { URL.revokeObjectURL(url); }
  }
  if (out.size > 25 * 1024 * 1024) throw fail(file.name + ' is over 25 MB.');
  const path = 'pictures/' + slug(file.name.replace(/\.[^.]+$/, '')) + '-' + Date.now().toString(36) + '.' + ext;
  staged.set(path, { b64: await readB64(out) });
  previews.set(path, URL.createObjectURL(out));
  return path;
}
const previews = new Map();   // kept after saving, until GitHub Pages has the file

// ---------- Cards ----------
function fillCard(a, v) {
  a.setAttribute('href', v.link);
  let img = a.querySelector('img');
  if (v.pic) {
    if (!img) { img = el('img'); a.prepend(img); }
    if (pathOf(img) !== v.pic) {
      img.alt = '';
      if (previews.has(v.pic)) { img.dataset.path = v.pic; img.src = previews.get(v.pic); }
      else { delete img.dataset.path; img.setAttribute('src', v.pic); }
    }
  } else if (img) img.remove();
  if (!a.querySelector('h2')) a.append(el('div', {}, el('h2'), el('p')));
  a.querySelector('h2').textContent = v.title;
  a.querySelector('p').textContent = v.desc;
}
function cardForm(grid, card, startPic) {
  const v0 = card ? cardVals(card) : { title: '', desc: '', link: '', pic: startPic || '' };
  const [l1, title] = field('Title', v0.title, 'My new experiment');
  const [l2, desc] = field('Description', v0.desc, 'One or two short lines about it.', true);
  const [l3, link] = field('Link', v0.link, '../my-test/ or https://…');
  const [l4, pic] = field('Picture', v0.pic, 'Use Choose picture below');
  const err = el('div', { className: 'ed-err' });
  const pick = el('input', { type: 'file', accept: 'image/*', hidden: true }), up = btn('Choose picture…');
  const ok = btn(card ? 'Update card' : 'Add card', 'primary'), cancel = btn('Cancel');
  up.addEventListener('click', () => pick.click());
  pick.addEventListener('change', async () => {
    const f = pick.files[0]; if (!f) return;
    up.disabled = ok.disabled = true; err.textContent = 'Reading ' + f.name + '…';
    try { pic.value = await stagePicture(f); err.textContent = 'Picture ready ✓ It uploads when you save.'; } catch (e) { err.textContent = friendly(e); }
    up.disabled = ok.disabled = false; pick.value = '';
  });
  const row = el('div', { className: 'ed-row' });
  if (card) row.append(armed(btn(''), 'Delete card', 'Tap again to delete', () => { card.remove(); closeSheet(); refresh(); }), el('span', { className: 'ed-gap' }));
  row.append(cancel, ok);
  openSheet(card ? 'Edit card' : 'New card', l1, l2, l3, l4, el('div', { className: 'ed-row left' }, up, pick), err, row);
  cancel.addEventListener('click', closeSheet);
  ok.addEventListener('click', () => {
    const one = i => i.value.replace(/\s+/g, ' ').trim();
    const v = { title: one(title), desc: one(desc), link: link.value.trim(), pic: pic.value.trim() };
    if (!v.title) { err.textContent = 'Give it a title.'; title.focus(); return; }
    if (!v.link) { err.textContent = 'Add a link (a folder like ../my-test/, or a full https:// address).'; link.focus(); return; }
    if (/^[\s\0-\x1f]*(javascript|data|vbscript):/i.test(v.link.replace(/[\t\n\r]/g, ''))) { err.textContent = 'That link type isn’t allowed.'; return; }
    const a = card || el('a');
    fillCard(a, v);
    if (!card) { a.append(handle('card')); grid.append(a); }
    closeSheet(); refresh((card ? 'Card updated.' : 'Card added.') + ' Tap Save to GitHub when you’re done.');
  });
}

// ---------- Sections and the page's own title ----------
function sectionForm(sec, after) {
  const h = sec && sec.querySelector(':scope > .st');
  const [l, name] = field('Title', h ? textOf(h) : '', 'e.g. Leg brains');
  const err = el('div', { className: 'ed-err' });
  const ok = btn(sec ? 'Update section' : 'Add section', 'primary'), cancel = btn('Cancel'), row = el('div', { className: 'ed-row' });
  if (sec && page.querySelectorAll(':scope > section').length > 1) {
    const n = sec.querySelectorAll('.g > a').length;
    row.append(armed(btn(''), 'Delete section', n ? 'Tap again: deletes ' + n + ' card' + (n > 1 ? 's' : '') + ' too' : 'Tap again to delete', () => { sec.remove(); closeSheet(); refresh(); }), el('span', { className: 'ed-gap' }));
  }
  row.append(cancel, ok);
  openSheet(sec ? 'Edit section' : 'New section', l, el('div', { className: 'ed-note', textContent: 'A title is optional. Visitors don’t see a section until it has a card.' }), err, row);
  cancel.addEventListener('click', closeSheet);
  ok.addEventListener('click', () => {
    const t = name.value.replace(/\s+/g, ' ').trim();
    let s = sec;
    if (!s) { s = el('section', {}, el('h2', { className: 'st', textContent: t }), el('div', { className: 'g' })); after.after(s); dressSection(s); }
    else h.replaceChildren(h.querySelector('.ed-handle'), t || el('span', { className: 'ed-ph', textContent: 'No title (tap to add one)' }));
    closeSheet(); refresh();
    if (!sec) s.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
}
function topForm() {
  const h = page.querySelector('h1'), p = page.querySelector('.intro');
  const [l1, t] = field('Page title', textOf(h)), [l2, d] = field('Text under it', textOf(p), '', true);
  const ok = btn('Update', 'primary'), cancel = btn('Cancel'), err = el('div', { className: 'ed-err' });
  openSheet('Top of the page', l1, l2, err, el('div', { className: 'ed-row' }, cancel, ok));
  cancel.addEventListener('click', closeSheet);
  ok.addEventListener('click', () => {
    if (!t.value.trim()) { err.textContent = 'Give the page a title.'; return; }
    h.textContent = t.value.trim(); p.textContent = d.value.replace(/\s+/g, ' ').trim(); closeSheet(); refresh();
  });
}

// ---------- Taps ----------
document.addEventListener('click', e => {
  if (!editing || e.target.closest('#edBar, #edSheet')) return;
  if (e.target.closest('a')) e.preventDefault();   // links are off while editing, so a stray tap can't lose work
  if (busy || sheet || drag || e.target.closest('.ed-handle')) return;
  const at = s => e.target.closest('#cards ' + s);
  let n;
  if (n = at('.ed-add')) cardForm(n.closest('section').querySelector('.g'));
  else if (n = at('.ed-add-sec')) sectionForm(null, n.closest('section'));
  else if (n = at('.st')) sectionForm(n.closest('section'));
  else if (n = at('.g > a')) cardForm(n.parentNode, n);
  else if (at('h1') || at('.intro')) topForm();
}, true);
document.addEventListener('dragstart', e => { if (editing && e.target.closest && e.target.closest('#cards')) e.preventDefault(); });
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !editing) return; if (drag) endDrag(true); else closeSheet(); });

// ---------- Drop a picture file on a card or section (computer) ----------
let dropEl = null;
const setDrop = n => { if (dropEl) dropEl.classList.remove('ed-drop'); dropEl = n; if (n) n.classList.add('ed-drop'); };
const isFiles = e => editing && e.dataTransfer && [...e.dataTransfer.types].includes('Files');
document.addEventListener('dragover', e => {
  if (!isFiles(e)) return;
  e.preventDefault();
  setDrop(busy || sheet ? null : e.target.closest('#cards .g > a') || e.target.closest('#cards section'));
  e.dataTransfer.dropEffect = dropEl ? 'copy' : 'none';
});
document.addEventListener('dragleave', e => { if (!e.relatedTarget) setDrop(null); });
document.addEventListener('drop', async e => {
  if (!isFiles(e)) return;
  e.preventDefault();
  const t = dropEl, f = e.dataTransfer.files[0]; setDrop(null);
  if (!t || !f) return;
  try {
    const pic = await stagePicture(f);
    if (t.matches('a')) { fillCard(t, Object.assign(cardVals(t), { pic })); refresh('Picture swapped. Tap Save to GitHub when you’re done.'); }
    else cardForm(t.querySelector('.g'), null, pic);
  } catch (err) { say(friendly(err)); }
});

// ---------- Dragging (mouse, touch and pen) ----------
let drag = null;
page.addEventListener('pointerdown', e => {
  const h = e.target.closest('.ed-handle');
  if (!h || !editing || busy || sheet || drag) return;   // a second finger can't steal the drag
  if (e.pointerType === 'mouse' && e.button) return;
  e.preventDefault();
  const sec = h.dataset.kind === 'section', item = h.closest(sec ? 'section' : 'a'), shown = sec ? h.parentNode : item;
  const r = shown.getBoundingClientRect(), ghost = el('div', { className: 'ed-ghost' + (sec ? ' sec' : ' g') }, shown.cloneNode(true));
  ghost.style.width = r.width + 'px';
  drag = { id: e.pointerId, sec, item, shown, ghost, h, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, parent: item.parentNode, next: item.nextElementSibling };
  try { h.setPointerCapture(e.pointerId); } catch (err) {}
  document.body.append(ghost);
  item.classList.add('ed-lift');
  if (sec) { page.classList.add('ed-fold'); scrollBy(0, shown.getBoundingClientRect().top - r.top); }
  moveGhost(); drag.raf = requestAnimationFrame(autoScroll);
});
document.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { drag.x = e.clientX; drag.y = e.clientY; moveGhost(); place(); } });
document.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) endDrag(false); });
document.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) endDrag(true); });
document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });   // iOS: no scroll or zoom under a drag
function moveGhost() { drag.ghost.style.transform = 'translate(' + (drag.x - drag.dx) + 'px,' + (drag.y - drag.dy) + 'px) rotate(1.5deg)'; }
function put(parent, ref) { if (ref !== drag.item && !(drag.item.parentNode === parent && drag.item.nextElementSibling === ref)) parent.insertBefore(drag.item, ref); }
function place() {
  const { x, item } = drag, y = Math.max(1, Math.min(drag.y, innerHeight - bar.offsetHeight - 2));   // over the bar counts as just above it
  if (drag.sec) {
    const ref = [...page.querySelectorAll(':scope > section')].find(s => { if (s === item) return false; const r = s.getBoundingClientRect(); return y < r.top + r.height / 2; });
    put(page, ref || null); return;
  }
  const under = document.elementFromPoint(x, y), sec = under && under.closest('#cards section');
  if (!sec || item.contains(under)) return;
  const grid = sec.querySelector('.g');
  let best = null, bd = Infinity;
  for (const c of grid.children) {
    if (c === item) continue;
    const r = c.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d < bd) { bd = d; best = { c, r }; }
  }
  if (!best) { put(grid, null); return; }
  const r = best.r, oneCol = r.width > grid.clientWidth * 0.8;
  const after = y < r.top ? false : y > r.bottom ? true : oneCol ? y > r.top + r.height / 2 : x > r.left + r.width / 2;
  let ref = after ? best.c.nextElementSibling : best.c;
  if (ref === item) ref = item.nextElementSibling;
  put(grid, ref);
}
function autoScroll() {
  if (!drag) return;
  const zone = 70, low = innerHeight - bar.offsetHeight - zone;
  const v = drag.y < zone ? -Math.min(20, (zone - drag.y) / 3) : drag.y > low ? Math.min(20, (drag.y - low) / 3) : 0;
  if (v) { scrollBy(0, v); place(); }
  drag.raf = requestAnimationFrame(autoScroll);
}
function endDrag(cancel) {
  const d = drag;
  cancelAnimationFrame(d.raf);
  if (cancel) d.parent.insertBefore(d.item, d.next);
  d.ghost.remove(); d.item.classList.remove('ed-lift');
  if (d.sec) { page.classList.remove('ed-fold'); scrollBy(0, d.shown.getBoundingClientRect().top - (d.y - d.dy)); }
  drag = null; refresh();
}

// ---------- Look ----------
document.head.append(el('style', { textContent: `
#edOpen{display:block;min-height:44px;min-width:44px;padding:10px 0;border:0;background:none;color:#ff9a80;font:inherit;text-align:left;text-decoration:underline;cursor:pointer}
#edOpen:focus-visible{outline:2px solid #ff7a5c;outline-offset:2px}
.editing #edOpen{display:none}
.ed-btn{min-height:44px;min-width:44px;padding:0 16px;border-radius:10px;border:1px solid #5a4943;background:#352a27;color:#fbf4ee;font:inherit;font-size:15px;font-weight:600;line-height:1.2;cursor:pointer;touch-action:manipulation}
.ed-btn.primary{background:#b93424;border-color:#b93424;color:#fff}.ed-btn.armed{background:#fbf4ee;border-color:#fbf4ee;color:#8f1d10}.ed-btn:disabled{opacity:.45;cursor:default}
.ed-btn.dash{background:none;border-style:dashed}
.ed-btn:focus-visible,#edSheet :focus-visible{outline:2px solid #ff7a5c;outline-offset:2px}
body.editing{padding-bottom:190px}
.editing #cards section{border:1px dashed #5a4943;border-radius:16px;padding:10px;margin-top:14px}
.editing .g{min-height:60px}.editing .g a{position:relative}.editing .g a,.editing .st,.editing h1,.editing .intro{cursor:pointer}
.editing .g a{-webkit-touch-callout:none;-webkit-user-drag:none}
.editing .st{display:flex;align-items:center;gap:10px;margin:0 0 10px}.ed-ph{color:#a8968c;font-weight:400;font-size:17px}
.ed-handle{display:flex;align-items:center;justify-content:center;flex:0 0 44px;width:44px;height:44px;border-radius:10px;background:rgba(26,21,20,.88);border:1px solid #7a655d;color:#fbf4ee;font-size:22px;line-height:1;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
a>.ed-handle{position:absolute;top:8px;right:8px}
.ed-row-add{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.ed-lift{opacity:.35}.ed-drop{outline:3px solid #ff7a5c;outline-offset:3px}
.ed-fold .g,.ed-fold .ed-row-add{display:none!important}.editing .ed-fold .st{margin:0}
.ed-ghost{position:fixed;left:0;top:0;z-index:120;pointer-events:none;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.6)}.ed-ghost.g{display:block}.ed-ghost.sec{background:#352a27}.ed-ghost .st{margin:0!important}
#edBar{position:fixed;left:0;right:0;bottom:0;z-index:90;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#241d1b;border-top:1px solid #4a3b36;font-size:15px}
.ed-msg{flex:1 1 240px;color:#d9c9bf;line-height:1.35}
#edSheet{position:fixed;inset:0;z-index:110;background:rgba(0,0,0,.7);display:flex;padding:16px;overflow-y:auto;overscroll-behavior:contain}
.ed-box{margin:auto;width:100%;max-width:460px;padding:18px;background:#2b2220;border:1px solid #4a3b36;border-radius:14px;font-size:15px;line-height:1.45}
.ed-box h3{margin:0 0 8px;font-size:20px}.ed-box a{color:#ff9a80}.ed-box div+div{margin-top:8px}.ed-box label{display:block;margin-top:10px;font-weight:600}
.ed-box input,.ed-box textarea{display:block;width:100%;min-height:44px;margin-top:4px;padding:10px 12px;font:inherit;font-size:16px;font-weight:400;line-height:1.35;background:#1a1514;color:#fbf4ee;border:1px solid #5a4943;border-radius:10px;resize:vertical}
.ed-box input[hidden]{display:none}.ed-err{color:#ffb09c;min-height:1.45em}.ed-note{color:#c9b8ad}
.ed-row{margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.ed-row.left{justify-content:flex-start}.ed-gap{flex:1}
` }));

if (lsGet(OWN_KEY) || lsGet(HOME_KEY)) {   // only a browser that has logged in sees the button
  const o = el('button', { type: 'button', id: 'edOpen', textContent: 'Edit' });   // plain text, under the links at the bottom
  o.addEventListener('click', () => { if (location.hash === '#edit') openEditor(); else location.hash = 'edit'; });
  (document.querySelector('main > .d') || document.body).append(o);
}
addEventListener('hashchange', () => { if (location.hash === '#edit') openEditor(); });
if (location.hash === '#edit') openEditor();
})();
