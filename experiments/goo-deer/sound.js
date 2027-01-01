// sound: the sound effects, worked out in code, so there is nothing to download. bake() needs no browser: it gives the samples of one sound. createEars() plays them.
// What is heard when comes from the act: helper.js and bucket.js put the names in `heard`, main.js hands them over.
// kick: a paw against the hollow plastic bucket. land: it drops on the grass and rolls aside. press: a paw pad going down into thick paint. peel: the paint letting go of it
export const SOUNDS={kick:1,land:1,press:4,peel:3};   // how many versions of each, so two steps never sound quite the same
const random=s=>()=>{ s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
export function bake(name,version=0,rate=44100){ const R=random(name.length*977+name.charCodeAt(0)*31+version*7919+5), T=Math.PI*2, long={kick:.9,land:1.7,press:.42,peel:.5}[name], n=Math.round(long*rate), o=new Float32Array(n), mix=(a,b,k)=>a+(b-a)*k;
  // a tone that bends from f to g and dies away
  const tone=(at,f,g,dur,loud,fall=5,soft=.002)=>{ let p=0; const a=Math.round(at*rate), m=Math.round(dur*rate); for(let i=0;i<m&&a+i<n;i++){ const u=i/m; p+=T*mix(f,g,u)/rate; o[a+i]+=Math.sin(p)*loud*Math.exp(-fall*u)*Math.min(1,i/rate/soft)*Math.min(1,(1-u)*12); } };
  // hiss through a narrow opening (a state variable filter): freq(u) is where it rings, loud(u) how loud, tight how much it rings
  const hiss=(at,dur,freq,loud,tight=.5,high=false)=>{ let lo=0,ba=0; const a=Math.round(at*rate), m=Math.round(dur*rate); for(let i=0;i<m&&a+i<n;i++){ const u=i/m, f=2*Math.sin(Math.PI*Math.min(.16,freq(u)/rate)), x=R()*2-1; lo+=f*ba; const hi=x-lo-tight*ba; ba+=f*hi; o[a+i]+=(high?hi*.3:ba*tight)*loud(u); } };
  const bubble=(at,f,loud)=>tone(at,f,f*(1.5+R()*.9),.012+R()*.022,loud,2.2,.0015);   // a small wet pop: it goes up as the bubble closes
  if(name==='kick'){ // the soft paw, then the hollow body ringing in its own notes, then its handle rattling
    tone(0,170,75,.11,.5,4); hiss(0,.03,()=>1900,u=>1.1*(1-u),.9); for(const [f,l,d] of [[262,.75,.3],[418,.55,.24],[655,.34,.17],[1015,.2,.11],[1490,.1,.07]]) tone(.002,f*1.05,f,d,l,5,.001);
    let t=.11; for(let i=0;i<9;i++){ const l=.16*Math.exp(-i*.3); for(const f of [1830,2710,4120]) tone(t,f*(1+R()*.03),f,.045,l*(.5+R()*.5),6,.0006); t+=.034+R()*.03+i*.004; } }
  if(name==='land'){ // grass takes the edge off. Then the rim rumbles along, in two slow turns that die out
    tone(0,150,70,.13,.45,4); hiss(0,.13,()=>750,u=>.9*(1-u)**2,.8); for(const [f,l,d] of [[250,.42,.2],[402,.24,.14],[640,.1,.09]]) tone(.003,f*1.04,f,d,l,5);
    hiss(.1,1.45,u=>310-60*u,u=>.5*Math.sin(Math.PI*Math.min(1,u*5)/2)*(1-u)**1.3*(.55+.45*Math.sin(u*T*2.4)),.22); hiss(.1,1.4,()=>2600,u=>.16*(1-u)**1.5*(.5+.5*Math.sin(u*T*2.4)),.8);
    for(const q of [.36,.68,1.02]) tone(q,240,228,.1,.13*(1-q*.6),5); }
  if(name==='press'){ // squelch: the pad sinks in, paint is squeezed out past the toes
    const v=.88+R()*.3; tone(0,150*v,75*v,.11,.32,3.5,.006); hiss(.008,.24,u=>v*(360+1250*Math.sin(Math.PI*Math.min(1,u*1.15))**2+160*Math.sin(u*41)),u=>1.5*Math.sin(Math.PI*Math.sqrt(u))*(.7+.3*Math.sin(u*63)),.2);
    for(let i=0;i<13;i++){ const u=R()**1.3; bubble(.025+u*.27,(330+R()*780)*v,.3*(1-u*.65)*(.4+R()*.6)); } }
  if(name==='peel'){ // sticky: it holds on, gives way bit by bit, quicker and quicker, and lets go with a pop
    const v=.9+R()*.25; hiss(0,.34,u=>v*(300+900*u*u),u=>.75*u*(.45+.55*Math.abs(Math.sin(u*u*46))),.18); let t=.02; for(let i=0;i<17&&t<.32;i++){ bubble(t,(260+R()*420+t*900)*v,.13+.5*t*(.5+R()*.5)); t+=.046*(1-t*2.3)+R()*.012; }
    tone(.335,230*v,760*v,.055,.75,1.6,.003); hiss(.338,.05,()=>1500,u=>.5*(1-u),.5); }
  let top=0; for(const s of o) top=Math.max(top,Math.abs(s)); const loud={kick:.9,land:.55,press:.62,peel:.42}[name]/top, tail=Math.round(.03*rate); for(let i=0;i<n;i++) o[i]*=loud*Math.min(1,(n-1-i)/tail); return o; }
// A phone only lets a page make sound after the first touch, so what happens before that is silent, and not played late
export function createEars(){ let box=null, out=null, on=true; const made={}, last={};
  const wake=()=>{ if(!on||document.hidden) return; try{ if(!box){ box=new (window.AudioContext||window.webkitAudioContext)(); out=box.createGain(); out.gain.value=.8; out.connect(box.destination); for(const name in SOUNDS) made[name]=Array.from({length:SOUNDS[name]},(_,v)=>{ const s=bake(name,v,box.sampleRate), b=box.createBuffer(1,s.length,box.sampleRate); b.copyToChannel(s,0); return b; }); } if(box.state!=='running') box.resume().catch(()=>{}); }catch(e){ console.warn(e); } };
  for(const t of ['pointerup','touchend','click','keydown']) addEventListener(t,wake,{capture:true,passive:true}); document.addEventListener('visibilitychange',()=>{ if(document.hidden) box?.suspend().catch(()=>{}); else wake(); });
  return {played:[],get on(){ return on; },set on(v){ on=v; if(v) wake(); else box?.suspend().catch(()=>{}); },
    play(name){ if(!on||box?.state!=='running') return; const all=made[name]; let v=Math.floor(Math.random()*all.length); if(v===last[name]) v=(v+1)%all.length; last[name]=v; const s=box.createBufferSource(); s.buffer=all[v]; s.playbackRate.value=.96+Math.random()*.08; s.connect(out); s.start(); this.played.push(name); if(this.played.length>50) this.played.shift(); }}; }
