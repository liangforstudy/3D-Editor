// The two layouts of the page: Classic (the gear and one long list) and New (four tabs along the bottom, or down the side on a wide screen).
// Every control exists once. New only moves the same elements into its tabs, and Classic puts each one back at the marker it left behind.
const $=i=>document.getElementById(i), root=document.documentElement, KEY='gettingUp.ui', row=i=>$(i).closest('.sl,.sw');
export const isNew=()=>root.classList.contains('new');

const WAY_GROUPS={ 'Ends on four legs':{fours:'Belly down, at half strength',floors:'Practised from tiles to carpet',a:'Quick, with less sliding',b:'Like Round A, with more grip',slow:'One pair of legs after the other',calm:'Like Slow, with slower muscles'},
  'Ends on two feet':{two:'Straight up from the heap',knee:'All fours, then up on one knee'},
  'Odd ones':{bow:'One bum up, the other dog flat',back:'Up on three legs',tail:'His very first attempt',crab:'Gets up belly up'} };
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const TABS={ moves:['Moves',icon('<ellipse cx="12" cy="16" rx="4.6" ry="3.8"/><circle cx="5.6" cy="11" r="1.7"/><circle cx="9.6" cy="6.8" r="1.8"/><circle cx="14.4" cy="6.8" r="1.8"/><circle cx="18.4" cy="11" r="1.7"/>')], drop:['Drop',icon('<path d="M12 3v11M7.5 10 12 14.5 16.5 10M4 20h16"/>')],
  replay:['Replay',icon('<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4h4M12 8v4.5l3 1.8"/>')], settings:['Settings',icon('<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.6"/><circle cx="9" cy="17" r="2.6"/>')] };

// host: what the page lends us. now() says how he is doing, leaveReplay() goes back to the live dogs, menu(open) opens or closes the panel, resized() is for the divider.
export function makeLayout(host){
  $('panel').insertAdjacentHTML('beforeend',`<div class="tab nt" id="n-moves" hidden><p id="mWhy" role="status"></p><h2 id="mGo">Go</h2><h2 id="mFlip">Flips</h2><h2 id="mSmall">Small moves</h2></div>
   <div class="tab nt" id="n-drop" hidden><div class="three" id="dTop"></div><button type="button" id="wOpen"><span>How he gets up</span><b id="wNow"></b><i aria-hidden="true">›</i></button></div>
   <div class="tab nt" id="n-ways" hidden><div class="pt"><button type="button" id="wBack">‹ Drop</button><b>How he gets up</b><span></span></div>${Object.keys(WAY_GROUPS).map((g,i)=>`<h2>${g}</h2><div class="ways" id="w${i}" role="group" aria-label="${g}"></div>`).join('')}</div>
   <div class="tab nt" id="n-replay" hidden></div><div class="tab nt" id="n-settings" hidden></div>
   <nav id="dock" aria-label="Menu">${Object.entries(TABS).map(([k,[n,i]])=>`<button type="button" data-tab="${k}" aria-expanded="false">${i}<span>${n}</span></button>`).join('')}</nav>`);
  $('t-all').insertAdjacentHTML('afterbegin','<div class="ui"><span id="uiL">Layout</span><div class="seg" role="group" aria-labelledby="uiL"><button type="button" data-ui="new">New</button><button type="button" data-ui="classic">Classic</button></div></div>');
  for(const [i,ways] of Object.values(WAY_GROUPS).entries()) for(const [k,say] of Object.entries(ways)) document.querySelector(`[data-way="${k}"]`).insertAdjacentHTML('beforeend',`<small>${say}</small>`);

  // what goes where in New, in order. after: put it after that element, instead of at the end of the tab
  const plan=[]; const put=(to,els,after)=>{ for(const el of els) plan.push({el,to:$(to),after:after&&$(after),home:null}); };
  put('n-moves',[row('pace'),$('going4'),$('going'),row('wander'),row('stroll')].reverse(),'mGo'); put('n-moves',[$('flips')],'mFlip'); put('n-moves',[$('moves2'),$('moves')],'mSmall');
  put('dTop',[$('bNew'),$('bSame'),$('bPush')]); put('n-drop',['age','power','floor','speed','quick','fours','again'].map(row));
  Object.values(WAY_GROUPS).forEach((g,i)=>put('w'+i,Object.keys(g).map(k=>document.querySelector(`[data-way="${k}"]`))));
  put('n-replay',[$('track'),$('play'),$('bBook').parentElement]);
  put('n-settings',[document.querySelector('.ui'),row('idle'),row('after'),row('look'),row('sore'),...[$('n-tip')].filter(Boolean),row('shake'),row('tilt'),row('who'),row('noHints'),$('bReset')]);
  const bare=el=>el.querySelectorAll('.hapOv').forEach(o=>o.remove());      // the iPhone tick is put on again to suit the new place (index.html)

  let tab='moves', ways=false, shelf=false;
  function show(){ const open=isNew()&&$('app').classList.contains('open'), at=!open?'':shelf?'':ways&&tab==='drop'?'n-ways':'n-'+tab;
    for(const t of document.querySelectorAll('.nt')) t.hidden=t.id!==at;
    for(const b of document.querySelectorAll('[data-tab]')){ const on=open&&b.dataset.tab===tab; b.classList.toggle('on',on); b.setAttribute('aria-expanded',on); }
    dispatchEvent(new Event('resize')); }
  function go(k){ if(k===tab&&$('app').classList.contains('open')&&!(k==='replay'&&shelf)&&!(k==='drop'&&ways)){ host.menu(false); return; }      // the open tab closes, or first goes back to its own front page
    ways=false; const from=tab; tab=k; if(shelf) host.shelve(false); if(from==='replay'&&k!=='replay'||k==='moves'||k==='drop') host.leaveReplay();      // the play button is in Replay, so he would stay frozen
     host.menu(true); show(); $('n-'+k).scrollTop=0; }
  for(const b of document.querySelectorAll('[data-tab]')) b.onclick=()=>go(b.dataset.tab);
  $('wOpen').onclick=()=>{ ways=true; show(); $('n-ways').scrollTop=0; $('wBack').focus({preventScroll:true}); }; $('wBack').onclick=()=>{ ways=false; show(); $('wOpen').focus({preventScroll:true}); };
  for(const b of document.querySelectorAll('[data-way]')) b.addEventListener('click',()=>{ if(!isNew()) return; ways=false; show(); });

  function use(k,keep=true){ const nw=k==='new', was=isNew(); if(keep) try{ localStorage.setItem(KEY,k); }catch{}
    root.classList.toggle('new',nw);
    for(const b of document.querySelectorAll('[data-ui]')){ const on=b.dataset.ui===k; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }
    if(nw) for(const p of plan){ if(p.home) continue; p.home=document.createComment(''); p.el.before(p.home); bare(p.el); if(p.after) p.after.after(p.el); else p.to.append(p.el); }
    else for(const p of plan){ if(!p.home) continue; bare(p.el); p.home.replaceWith(p.el); p.home=null; }
    for(const i of ['pBack','cBack']) $(i).textContent=nw?'‹ Replay':'‹ Settings';
    if(nw!==was){ tab='settings'; ways=false; }
    $('t-all').scrollTop=0; host.resized(); show(); }
  for(const b of document.querySelectorAll('[data-ui]')) b.onclick=()=>{ if(b.classList.contains('on')) return; use(b.dataset.ui); document.querySelector('[data-ui].on').focus({preventScroll:true}); };

  const say=(el,t)=>{ if(el.textContent!==t) el.textContent=t; }, hide=(el,h)=>{ if(el.hidden!==h) el.hidden=h; };
  const api={ use, show,
    shelved(on){ shelf=!!on; if(shelf){ tab='replay'; ways=false; } if(isNew()) show(); },
    // called with the words on the picture, several times a second
    update(){ if(!isNew()) return; const n=host.now(); say($('wNow'),n.way);
      hide($('mGo'),!n.stands); hide($('mSmall'),!n.stands); hide($('mFlip'),!n.stands||!n.idle);
      say($('mWhy'),!n.stands?`He has no moves after "${n.way}". In Drop, pick a way that ends on four legs or on two feet.`:!n.idle?'Turn on "Idle once he is up" in Settings and he can do these.':!n.live?'He is in the recording. Press Live in Replay to use these.':n.ready?'':'He can do these once he is up and steady.'); hide($('mWhy'),!$('mWhy').textContent); } };
  use(isNew()?'new':'classic',false); tab='moves'; show();
  return api; }
