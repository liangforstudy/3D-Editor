// The deer's hair: a fringe of six locks and a mane of six, put on top of the finished bald deer (deer.mjs --hair).
// Intended behaviour:
//  - nothing on the bald deer changes. Hair is two parts of its own, Fringe and Mane, so each can be hidden, restyled or swapped
//  - every lock is a chain of two bones, "Fringe 1" then "Fringe 1 end", that swing by themselves (js/swing.js). The roots stay with the head or neck.
//    They are stiff: he keeps his spikes. STIFF below is the one number to change
//  - 12 locks x 2 bones is the most that fits: a character can have 64 joints, and the deer himself has 38
// Points were read off the front, side and back views, x from the front and z from the side.
import {tube,curve,ell} from '../kit.mjs';
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), norm=v=>{ const l=Math.hypot(...v)||1; return v.map(x=>x/l); }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], r4=x=>+x.toFixed(4), P4=p=>p.map(r4);
const PINK='#b84f74', SHADE='#8a3558', LIGHT='#df86a1';
// name, parent bone, half width at its widest, points from root to tip, the way its flat side faces
export const LOCKS=[
  ['Fringe 1','Head',.056,[[.012,1.372,.3],[-.055,1.392,.385],[-.115,1.347,.45],[-.158,1.243,.505]],[-.35,.45,.8]],
  ['Fringe 2','Head',.043,[[.005,1.39,.27],[-.065,1.432,.36],[-.135,1.428,.435],[-.2,1.367,.498]],[-.5,.3,.8]],
  ['Fringe 3','Head',.05,[[.012,1.38,.225],[.0,1.452,.255],[-.045,1.487,.315],[-.122,1.497,.388]],[-.6,-.1,.8]],
  ['Fringe 4','Head',.038,[[.045,1.365,.205],[.062,1.428,.2],[.058,1.468,.213],[.034,1.503,.238]],[.5,.1,.85]],
  ['Fringe 5','Head',.029,[[.07,1.345,.19],[.086,1.39,.172],[.104,1.415,.165],[.133,1.434,.16]],[.3,.2,.9]],
  ['Fringe 6','Head',.043,[[.045,1.37,.3],[.036,1.362,.385],[.01,1.318,.428],[-.022,1.25,.452]],[.25,.3,.9]],
  ['Mane 1','Head',.033,[[-.02,1.36,.13],[-.045,1.32,.098],[-.066,1.285,.082],[-.086,1.243,.07]],[-.3,.2,-.9]],
  ['Mane 2','Head',.033,[[.02,1.31,.118],[.045,1.27,.092],[.066,1.235,.08],[.088,1.192,.07]],[.3,.1,-.9]],
  ['Mane 3','Head',.031,[[-.008,1.262,.11],[-.02,1.225,.08],[-.034,1.195,.062],[-.05,1.155,.044]],[-.5,.2,-.85]],
  ['Mane 4','Neck 2',.029,[[.012,1.18,.112],[.02,1.14,.094],[.026,1.108,.087],[.036,1.062,.083]],[.5,.1,-.85]],
  ['Mane 5','Neck 2',.026,[[-.01,1.115,.122],[-.018,1.075,.111],[-.024,1.045,.107],[-.032,1.0,.104]],[-.5,.1,-.85]],
  ['Mane 6','Neck 2',.031,[[0,1.13,.125],[0,1.075,.129],[0,1.03,.132],[0,.968,.13]],[0,.1,-1]]];
const STIFF=6;   // springs back this many times a second, for a lock .2 long. Lower is softer
export function addHair(R){
  // A lock: three tubes side by side that run together at the tip, so it is broad and flat like the drawn ones.
  const lock=([name,up,w,P,face])=>{ const C=curve(P,6), n=C.length-1, L=[-1,0,1].map(s=>{ const pts=[], r=[]; C.forEach((c,i)=>{ const t=i/n, d=norm(add(C[Math.min(n,i+1)],C[Math.max(0,i-1)],-1)), W=norm(cross(d,face)), wide=w*(t<.35?.72+.28*Math.sin(Math.PI/2*t/.35):Math.pow(1-((t-.35)/.65)**1.35,.95)); pts.push(P4(add(c,W,s*wide*.62))); r.push(r4(Math.max(.0016,wide*(s?.38:.43)))); }); return tube(pts,r,{joint:[up,name,name+' end'],blend:s?.006:.011}); }); return {C,L,W:t=>{ const i=Math.min(n-1,Math.round(t*n)); return norm(cross(norm(add(C[i+1],C[Math.max(0,i-1)],-1)),face)); },w,face:norm(face),n}; };
  const all=Object.fromEntries(LOCKS.map(l=>[l[0],lock(l)])), pick=k=>LOCKS.filter(l=>l[0].startsWith(k)).flatMap(l=>all[l[0]].L);
  // Along a lock from t0 to t1, `s` of its half width to one side and `o` out from its flat face.
  const along=(name,t0,t1,s,o,r0,r1)=>{ const l=all[name], N=9; return tube([...Array(N)].map((_,i)=>{ const t=t0+(t1-t0)*i/(N-1), k=t*l.n, j=Math.min(l.n-1,Math.floor(k)), c=l.C[j].map((v,a)=>v+(l.C[j+1][a]-v)*(k-j)); const W=l.W(t), d=norm(add(l.C[j+1],l.C[j],-1)), out=norm(cross(W,d)), up=out.reduce((a,v,q)=>a+v*l.face[q],0)<0?-1:1; return P4(add(add(c,W,s*l.w*(1-.75*t*t)),out,up*o*l.w*(1-.7*t*t))); }),[...Array(N)].map((_,i)=>r4(r0+(r1-r0)*i/(N-1)))); };
  const cap=[ell([-.004,1.352,.262],[.086,.056,.1],{joint:'Head',blend:.02}),ell([.034,1.343,.235],[.066,.05,.075],{joint:'Head',blend:.02})];
  const strip=curve([[0,1.375,.2],[0,1.352,.145],[0,1.29,.119],[0,1.21,.117],[0,1.14,.128],[0,1.08,.14]],4), sr=curve([[.05,0],[.047,0],[.04,0],[.034,0],[.026,0],[.014,0]],4).map(p=>p[0]);
  const band=[-1,1].map(s=>tube(strip.map((p,i)=>P4([s*sr[i]*.42,p[1],p[2]])),sr.map(r=>r4(r*.72)),{joint:['Neck 2','Head'],blend:.012}));
  const look={color:PINK,shine:.4,detail:.0056,blend:.01,smooth:3,reach:.022,soften:14,fadeBones:true};
  R.parts.push({name:'Fringe',...look,shapes:[...cap,...pick('Fringe')],paint:[{color:SHADE,soft:.006,shapes:[along('Fringe 1',.1,.97,-.95,0,.017,.004),along('Fringe 2',.3,.97,-.95,0,.012,.003),along('Fringe 6',.25,.95,-.9,0,.012,.003),along('Fringe 3',.2,.9,.95,0,.011,.003)]},
      {color:LIGHT,soft:.003,shapes:[along('Fringe 1',.16,.6,.18,.46,.007,.001),along('Fringe 2',.2,.66,.1,.46,.0065,.001),along('Fringe 6',.2,.6,.3,.46,.0045,.001),along('Fringe 1',.3,.72,.62,.46,.004,.001)]}]},
    {name:'Mane',...look,shapes:[...band,...pick('Mane')],paint:[{color:SHADE,soft:.006,shapes:['Mane 1','Mane 2','Mane 3','Mane 4','Mane 5'].map((n,i)=>along(n,.15,.95,i%2?.9:-.9,0,.011,.003)).concat([along('Mane 6',.2,.95,.8,0,.008,.003),along('Mane 6',.2,.95,-.8,0,.008,.003)])},
      {color:LIGHT,soft:.003,shapes:[along('Mane 1',.25,.7,0,.46,.004,.001),along('Mane 2',.25,.7,0,.46,.004,.001),along('Mane 3',.25,.7,0,.46,.0035,.001)]}]});
  for(const [name,up,,P] of LOCKS){ const C=curve(P,6), at=t=>P4(C[Math.round(t*(C.length-1))]); // Stiff (the user, 2026-12-30): a lock keeps its spike, gives a little and springs back. Short locks are quicker than long ones.
    const long=P.slice(1).reduce((n,q,i)=>n+Math.hypot(...q.map((v,a)=>v-P[i][a])),0), hz=STIFF*Math.sqrt(.2/long);
    R.joints.push({name,at:at(.2),parent:up,bend:.05,swing:{hz:r4(hz),damp:.36,hang:.1,limit:20}},{name:name+' end',at:at(.58),parent:name,bend:.05,swing:{hz:r4(hz*1.15),damp:.33,hang:.12,limit:22,tip:P4(P.at(-1))}}); }
  // What the tips stay out of: skull, forehead and neck.
  for(const [n,l] of [['Head',[[0,1.247,.232,.12],[0,1.25,.325,.088]]],['Neck 2',[[0,1.08,.235,.088]]]]) R.joints.find(j=>j.name===n).round=l;
  R.about+=' With a fringe and a mane; every lock has bones of its own.';
}
