(()=>{ // keeps the page in place when coming back to it in iOS Safari
  const d=document.documentElement; let w=innerWidth, h=innerHeight;
  const vis=()=>{ const v=window.visualViewport; return v&&v.height>0?{h:v.height*v.scale,top:v.offsetTop,left:v.offsetLeft,zoom:v.scale>1.01}:{h:innerHeight,top:0,left:0,zoom:false}; };
  function fit(back){ const v=vis(), H=Math.round(v.h)+'px'; if(d.style.getPropertyValue('--appH')!==H) d.style.setProperty('--appH',H);
    if(!v.zoom&&(scrollX||scrollY||v.top>1||v.left>1)) scrollTo(0,0);
    for(const n of [d,document.body]) if(n&&n.scrollTop) n.scrollTop=0;
    if(innerWidth!==w||innerHeight!==h){ w=innerWidth; h=innerHeight; if(back) dispatchEvent(new Event('resize')); } }
  const back=()=>{ fit(true); requestAnimationFrame(()=>fit(true)); for(const t of [150,500,1200]) setTimeout(fit,t,true); };
  for(const t of ['pageshow','focus','orientationchange']) addEventListener(t,e=>{ if(e.target===window||e.target===document) back(); });
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) back(); });
  addEventListener('resize',()=>fit()); addEventListener('DOMContentLoaded',()=>fit());
  if(window.visualViewport) for(const t of ['resize','scroll']) visualViewport.addEventListener(t,()=>fit());
  fit();
})();
