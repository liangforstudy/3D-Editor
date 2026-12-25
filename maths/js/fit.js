// iOS Safari: a tab that slept can come back with a shifted page or an old screen height, so the
// whole app sits too high with a blank strip below. Nothing here is meant to scroll, so put the
// page back and give the app (--appH, see css/app.css) the height that is really visible.
// A plain script in <head>, not a module: it must work before, and without, three.js.
(()=>{
  const d=document.documentElement; let w=innerWidth, h=innerHeight;
  const vis=()=>{ const v=window.visualViewport; return v&&v.height>0?{h:v.height*v.scale,top:v.offsetTop,left:v.offsetLeft,zoom:v.scale>1.01}:{h:innerHeight,top:0,left:0,zoom:false}; };
  const typing=()=>{ const a=document.activeElement; return !!a&&(a.tagName==='TEXTAREA'||a.isContentEditable||a.tagName==='INPUT'&&/^(text|number|search|email|url|tel|password)$/.test(a.type)); };
  // The height without any keyboard. Coming from a tab whose keyboard was open, Safari can go on reporting that tab's
  // short, shifted view here. With no text box in use there is no keyboard, so a view that short is not believed.
  const probe=d.appendChild(document.createElement('i')); probe.style.cssText='position:fixed;left:0;top:0;width:0;height:100dvh;visibility:hidden;pointer-events:none';
  const KEYS=120, tall=v=>{ const full=probe.offsetHeight||innerHeight; return !typing()&&!v.zoom&&v.h<full-KEYS?full:v.h; };
  // back: just returned to the app. A box can still be focused then with its keyboard gone, so look for the keyboard itself.
  function fit(back){ const v=vis(); if(typing()&&(!back||v.h<innerHeight-120)) return;
    const H=Math.round(tall(v))+'px'; if(d.style.getPropertyValue('--appH')!==H) d.style.setProperty('--appH',H);
    if(!v.zoom&&(scrollX||scrollY||v.top>1||v.left>1)) scrollTo(0,0);
    for(const n of [d,document.body]) if(n&&n.scrollTop) n.scrollTop=0;
    if(innerWidth!==w||innerHeight!==h){ w=innerWidth; h=innerHeight; if(back) dispatchEvent(new Event('resize')); } }   // Safari can skip this event; the 3D view needs it
  // Safari can settle late, so look again a few times
  const back=()=>{ fit(true); requestAnimationFrame(()=>fit(true)); for(const t of [150,500,1200]) setTimeout(fit,t,true); };
  for(const t of ['pageshow','focus','orientationchange']) addEventListener(t,e=>{ if(e.target===window||e.target===document) back(); });
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) back(); });
  document.addEventListener('focusout',()=>setTimeout(fit,300));   // keyboard closed
  addEventListener('resize',()=>fit()); addEventListener('DOMContentLoaded',()=>fit());
  if(window.visualViewport) for(const t of ['resize','scroll']) visualViewport.addEventListener(t,()=>fit());
  // Safari can also shift the page later on without any event, so keep an eye on it. Never in the middle of a touch.
  let down=0; for(const t of ['touchstart','touchend','touchcancel']) addEventListener(t,e=>{ down=e.touches.length; },{capture:true,passive:true});
  setInterval(()=>{ if(!document.hidden&&!down) fit(true); },1000);
  // For the test versions: what Safari says, to compare with what is seen (main.js shows it after coming back).
  window.fitReport=()=>{ const v=vis(), n=Math.round; return `screen ${innerHeight} · seen ${n(v.h)} · full ${probe.offsetHeight}\nshift ${n(v.top)} · scroll ${n(scrollY)} · page ${n(document.body.getBoundingClientRect().top)}\napp ${d.style.getPropertyValue('--appH')} · typing ${typing()?'yes':'no'}`; };
  fit();
})();
