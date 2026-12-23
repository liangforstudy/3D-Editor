// iOS Safari: a tab that slept can come back with a shifted page or an old screen height, so the
// whole app sits too high with a blank strip below. Nothing here is meant to scroll, so put the
// page back and give the app (--appH, see css/app.css) the height that is really visible.
// A plain script in <head>, not a module: it must work before, and without, three.js.
(()=>{
  const d=document.documentElement; let w=innerWidth, h=innerHeight;
  const vis=()=>{ const v=window.visualViewport; return v&&v.height>0?{h:v.height*v.scale,top:v.offsetTop,left:v.offsetLeft,zoom:v.scale>1.01}:{h:innerHeight,top:0,left:0,zoom:false}; };
  const typing=()=>{ const a=document.activeElement; return !!a&&(a.tagName==='TEXTAREA'||a.isContentEditable||a.tagName==='INPUT'&&/^(text|number|search|email|url|tel|password)$/.test(a.type)); };
  // back: just returned to the app. A box can still be focused then with its keyboard gone, so look for the keyboard itself.
  function fit(back){ const v=vis(); if(typing()&&(!back||v.h<innerHeight-120)) return;
    const H=Math.round(v.h)+'px'; if(d.style.getPropertyValue('--appH')!==H) d.style.setProperty('--appH',H);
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
  fit();
})();
