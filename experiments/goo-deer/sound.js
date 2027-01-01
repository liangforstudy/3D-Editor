// sound: the sound effects, worked out in code, so there is nothing to download. bake() needs no browser: it gives the samples of one sound. createEars() plays them.
// What is heard when comes from the act: helper.js and bucket.js put the names in `heard`, main.js hands them over.
// A name comes with how loud (0 to 1) and how high (1 as made).
// kick: a paw against the hollow plastic bucket. land: it drops on the grass and rolls aside. press: a paw pad going down into thick paint. peel: the paint letting go of it, tacky. No bubbles in these two (the user). squeeze: the wet towel being twisted. pour: a short piece of the stream running into the bucket, many of them make the stream. drip: a last drop falling in
export const SOUNDS={kick:1,land:1,press:6,peel:4,squeeze:3,pour:6,drip:4};   // how many versions of each, so two steps never sound quite the same
const random=s=>()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
export function bake(name,version=0,rate=44100){ const R=random(name.length*977+name.charCodeAt(0)*31+version*7919+5), T=Math.PI*2, long={kick:.9,land:1.7,press:.26,peel:.26,squeeze:.62,pour:.36,drip:.3}[name], n=Math.round(long*rate), o=new Float32Array(n), mix=(a,b,k)=>a+(b-a)*k;
  // a tone that bends from f to g and dies away
  const tone=(at,f,g,dur,loud,fall=5,soft=.002)=>{ let p=0; const a=Math.round(at*rate), m=Math.round(dur*rate); for(let i=0;i<m&&a+i<n;i++){ const u=i/m; p+=T*mix(f,g,u)/rate; o[a+i]+=Math.sin(p)*loud*Math.exp(-fall*u)*Math.min(1,i/rate/soft)*Math.min(1,(1-u)*12); } };
  // hiss through a narrow opening (a state variable filter): freq(u) is where it rings, loud(u) how loud, tight how much it rings
  const hiss=(at,dur,freq,loud,tight=.5,high=false)=>{ let lo=0,ba=0; const a=Math.round(at*rate), m=Math.round(dur*rate); for(let i=0;i<m&&a+i<n;i++){ const u=i/m, f=2*Math.sin(Math.PI*Math.min(.16,freq(u)/rate)), x=R()*2-1; lo+=f*ba; const hi=x-lo-tight*ba; ba+=f*hi; o[a+i]+=(high?hi*.3:ba*tight)*loud(u); } };
  if(name==='kick'){ // the soft paw, then the hollow body ringing in its own notes, then its handle rattling
    tone(0,170,75,.11,.5,4); hiss(0,.03,()=>1900,u=>1.1*(1-u),.9); for(const [f,l,d] of [[262,.75,.3],[418,.55,.24],[655,.34,.17],[1015,.2,.11],[1490,.1,.07]]) tone(.002,f*1.05,f,d,l,5,.001);
    let t=.11; for(let i=0;i<9;i++){ const l=.16*Math.exp(-i*.3); for(const f of [1830,2710,4120]) tone(t,f*(1+R()*.03),f,.045,l*(.5+R()*.5),6,.0006); t+=.034+R()*.03+i*.004; } }
  if(name==='land'){ // grass takes the edge off. Then the rim rumbles along, in two slow turns that die out
    tone(0,150,70,.13,.45,4); hiss(0,.13,()=>750,u=>.9*(1-u)**2,.8); for(const [f,l,d] of [[250,.42,.2],[402,.24,.14],[640,.1,.09]]) tone(.003,f*1.04,f,d,l,5);
    hiss(.1,1.45,u=>310-60*u,u=>.5*Math.sin(Math.PI*Math.min(1,u*5)/2)*(1-u)**1.3*(.55+.45*Math.sin(u*T*2.4)),.22); hiss(.1,1.4,()=>2600,u=>.16*(1-u)**1.5*(.5+.5*Math.sin(u*T*2.4)),.8);
    for(const q of [.36,.68,1.02]) tone(q,240,228,.1,.13*(1-q*.6),5); }
  if(name==='press'){ // a soft, heavy pat, and the thick paint giving way under it: a dull smear that closes up
    const v=.85+R()*.3; let g=.7; const rough=()=>g+=((R()<.5?.35:1)-g)*.02; tone(0,165*v,80*v,.07,.34,4,.004); hiss(0,.04,u=>v*(700-350*u),u=>1.2*(1-u)**2,.6); hiss(.01,.19,u=>v*(820-520*u**.7),u=>1.5*Math.sin(Math.PI*u**.55)*rough(),.2); hiss(.02,.15,u=>v*(1750-800*u),u=>.75*Math.sin(Math.PI*u**.5)*rough(),.16); }
  if(name==='peel'){ // tacky: a fine tearing, denser and brighter until it lets go
    const v=.9+R()*.25; let g=0; hiss(0,.19,u=>v*(700+1500*u),u=>{ if(R()<.012+.02*u) g=.5+R()*.5; g*=.985; return g*(.35+1.1*u); },.7); hiss(.185,.045,u=>v*(1500-700*u),u=>.9*(1-u)**2,.8); }
  if(name==='squeeze'){ // wet cloth: a slow, rough rub, and the water pressed out of it
    const v=.9+R()*.2; let g=0; hiss(0,.56,u=>v*(520+420*Math.sin(Math.PI*u)),u=>{ if(R()<.006) g=.5+R()*.5; g*=.992; return Math.sin(Math.PI*u)**.8*(.35+g); },.55); hiss(.05,.5,()=>3200*v,u=>.28*Math.sin(Math.PI*u)*(.5+.5*R()),.9); }
  if(name==='pour'){ // comes and goes softly, so the pieces run into one another. The hollow bucket rings along
    const w=u=>Math.sin(Math.PI*u)**2; let g=.7; const rough=()=>g+=((R()<.5?.3:1.1)-g)*.006; hiss(0,.35,u=>360+70*Math.sin(u*9+version),u=>1.2*w(u)*rough(),.14); hiss(0,.35,u=>820+190*Math.sin(u*13+version*2),u=>.6*w(u)*rough(),.16); hiss(0,.35,()=>2300,u=>.1*w(u),.9); for(let i=0;i<7;i++){ const q=.04+R()*.24, f=260+R()*380; tone(q,f,f*1.3,.035+R()*.04,.2*w(q/.35),2.2,.008); } }
  if(name==='drip'){ // the drop hits, and a moment later the note of the little hole it made, with the bucket around it
    const v=[1,1.18,.9,1.32][version%4]; hiss(0,.012,()=>3000,u=>.5*(1-u),.9); tone(.014,620*v,1180*v,.06,.8,2.6,.002); tone(.016,410*v,405*v,.2,.2,5,.003); tone(.085,760*v,1240*v,.035,.18,2.5,.002); }
  let top=0; for(const s of o) top=Math.max(top,Math.abs(s)); const loud={kick:.9,land:.55,press:.55,peel:.26,squeeze:.3,pour:.2,drip:.42}[name]/top, tail=Math.round(.03*rate); for(let i=0;i<n;i++) o[i]*=loud*Math.min(1,(n-1-i)/tail); return o; }
// A phone only lets a page make sound after the first touch, so what happens before that is silent, and not played late
export function createEars(){ let box=null, out=null, on=true; const made={}, last={}, since={};
  const wake=()=>{ if(!on||document.hidden) return; try{ if(!box){ box=new (window.AudioContext||window.webkitAudioContext)(); out=box.createGain(); out.gain.value=.8; out.connect(box.destination); for(const name in SOUNDS) made[name]=Array.from({length:SOUNDS[name]},(_,v)=>{ const s=bake(name,v,box.sampleRate), b=box.createBuffer(1,s.length,box.sampleRate); b.copyToChannel(s,0); return b; }); } if(box.state!=='running') box.resume().catch(()=>{}); }catch(e){ console.warn(e); } };
  for(const t of ['pointerup','touchend','click','keydown']) addEventListener(t,wake,{capture:true,passive:true}); document.addEventListener('visibilitychange',()=>{ if(document.hidden) box?.suspend().catch(()=>{}); else wake(); });
  return {played:[],get on(){ return on; },set on(v){ on=v; if(v) wake(); else box?.suspend().catch(()=>{}); },
    play(name,loud=1,high=1){ if(!on||box?.state!=='running'||box.currentTime-(since[name]??-1)<.05) return; since[name]=box.currentTime; const all=made[name]; let v=Math.floor(Math.random()*all.length); if(v===last[name]) v=(v+1)%all.length; last[name]=v; const s=box.createBufferSource(); s.buffer=all[v]; s.playbackRate.value=high*(.96+Math.random()*.08); const g=box.createGain(); g.gain.value=loud; s.connect(g); g.connect(out); s.start(); this.played.push(name); if(this.played.length>50) this.played.shift(); }}; }
