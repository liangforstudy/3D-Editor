// A light tick on button taps. Android: navigator.vibrate. iPhone: Safari has no vibrate(),
// but toggling a native <input type=checkbox switch> plays the system tick, so buttons
// get an invisible one on top (.hapOv): the finger hits the switch, iOS ticks, and the click
// bubbles to the button. Clicking #hapLb from code is the backup for older iOS.
// No tick when a tap does nothing: disabled, or already chosen (same selectors in app.css).
// Nothing inside a scrolling area gets a switch: iOS gives the drag to the switch, so the area
// can't be scrolled from its buttons. Those still use the backup, which never touches the finger.
// data-nohaptic opts out (file pickers). Classic script, so it works even if main.js fails.
(()=>{
const ANDROID_TICK_MS=8;   // length only: a page can't set the strength
const CHOSEN='[data-choice][aria-pressed=true],[aria-current=page]';
const quiet=b=>b.disabled||b.matches('[data-nohaptic],'+CHOSEN);
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const scrolls=b=>{ for(let n=b.parentElement;n&&n!==document.body;n=n.parentElement){ const c=getComputedStyle(n); if(/auto|scroll/.test(c.overflowX+c.overflowY)) return true; } return false; };
function add(b){ if(b.hasAttribute('data-nohaptic')||b.querySelector(':scope>.hapOv')||scrolls(b)) return;
  const i=document.createElement('input'); i.type='checkbox'; i.setAttribute('switch',''); i.className='hapOv'; i.tabIndex=-1; i.setAttribute('aria-hidden','true'); b.append(i); }
if(IOS){ document.documentElement.classList.add('hap'); document.querySelectorAll('button').forEach(add);
  // Toolbars and lists are rebuilt often, and setting a button's text removes its switch.
  new MutationObserver(ms=>{ for(const m of ms){ if(m.target.tagName==='BUTTON') add(m.target);
    for(const n of m.addedNodes) if(n.nodeType===1){ if(n.tagName==='BUTTON') add(n); else n.querySelectorAll('button').forEach(add); } } }).observe(document.body,{childList:true,subtree:true}); }
document.addEventListener('click',e=>{ if(!e.isTrusted) return; const b=e.target.closest?.('button'); if(!b||quiet(b)) return;
  try{ if(navigator.vibrate){ navigator.vibrate(ANDROID_TICK_MS); return; } }catch{}
  if(!IOS) return;
  if(e.target.classList.contains('hapOv')){ b.focus({preventScroll:true}); return; }   // the real switch already ticked
  const f=document.activeElement; document.getElementById('hapLb').click(); f?.focus?.({preventScroll:true}); },true);
})();
