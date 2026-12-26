// Thin cat with a left side of his own (the user, 2026-12-26: "not symmetrical, for comparability"). Used by the merges only; examples/thin-cat*.json stay as they are.
// His right side, his head and neck stay as drawn. From the shoulders down on his left: the top arm band is brown, the forearm has one wide band instead of two,
// the thigh band sits lower with a brown patch where it was, the light oval on his back is brown, the brown patches on his back sit lower and there is one more on his flank.
import {field,shapeList} from '../../js/maths.js';
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), sub=(a,b)=>add(a,b,-1), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), len=a=>Math.hypot(...a);
const flip=s=>{ const o={...s}; delete o.mirror; for(const k of ['at','from','to']) if(o[k]) o[k]=[-o[k][0],o[k][1],o[k][2]]; if(o.points) o.points=o.points.map(p=>[-p[0],p[1],p[2]]); return o; };
const spot=s=>s.at||s.points?.[s.points.length>>1]||s.from, LIME='#d3d450', BROWN='#8b7138';
export function ownSides(R){ const J=Object.fromEntries(R.joints.map(j=>[j.name,j.at])), body=R.parts.find(p=>p.name==='Body'), skin=field(shapeList(body.shapes,'sides'),body.blend??.03,true);
  // Along a limb: which stretch of it a point is beside, and the same place `d` metres further down, back on the skin.
  const near=(p,C)=>{ let b=null; for(let i=1;i<C.length;i++){ const A=C[i-1], D=sub(C[i],A), l=len(D), u=D.map(v=>v/l), h=Math.max(0,Math.min(l,dot(sub(p,A),u))), q=add(A,u,h), e=len(sub(p,q)); if(!b||e<b.e) b={e,q,u,i,h,l}; } return b; };
  const down=(p,C,d)=>{ const b=near(p,C); let {i,h}=b, out=sub(p,b.q); h+=d; while(i<C.length-1&&h>len(sub(C[i],C[i-1]))){ h-=len(sub(C[i],C[i-1])); i++; } const D=sub(C[i],C[i-1]), u=D.map(v=>v/len(D)), q=add(C[i-1],u,h); out=add(out,u,-dot(out,u)); const w=out.map(v=>v/len(out)); let t=0; while(t<.2&&skin(add(q,w,t))<0) t+=.002; return add(q,w,t); };
  const seat=p=>{ for(let i=0;i<12;i++){ const e=skin(p), g=[0,1,2].map(k=>{ const a=[...p],b=[...p]; a[k]+=.003; b[k]-=.003; return skin(a)-skin(b); }), l=len(g)||1; if(Math.abs(e)<3e-4) break; p=add(p,g,-Math.max(-.02,Math.min(.02,e))/l); } return p; };
  const ARM=[J.Shoulder,J.Elbow,J.Wrist], LEG=[J.Hip,J.Knee,J.Hock];
  // What becomes of one mark on his left: null = gone, or [layer it goes to, shape].
  const change=(s,lime)=>{ const [x,y,z]=spot(s), arm=(x>.2||(x>.14&&z>.05))&&y<1.4&&y>.84, leg=x<.28&&x>.03&&y<.85&&y>.45&&z>-.2, back=x<=.2&&z<0&&y>=.88&&y<1.36, clear=x-(Array.isArray(s.r)?Math.max(...s.r):s.r)>.012, move=(C,d)=>({...s,at:down(s.at,C,d)});
    if(lime){ if(arm&&y>1.19) return ['brown',s]; if(arm&&y>1.05) return ['lime',s]; if(arm&&y>.925) return ['lime',{...move(ARM,.05),r:s.r*1.55}]; if(arm) return null; if(leg&&y>.6) return ['lime',move(LEG,.115)]; if(back&&clear&&y<1.17&&y>1.045&&x<.125) return ['brown',s]; return ['lime',s]; }
    if(leg&&y<.72) return null; if(leg&&z>-.06) return ['brown',move(LEG,.075)]; if(back&&clear&&y>1.02) return ['brown',{...s,at:seat(add(s.at,[.012,-.055,0]))}]; return ['brown',s]; };
  const flank=[[.15,1.02,.06,.03],[.15,.985,.075,.034],[.15,.95,.07,.028],[.15,1.05,.03,.022],[.15,.93,.035,.022]].map(([x,y,z,r])=>({type:'sphere',at:seat([x,y,z]),r}));
  for(const p of R.parts){ if(p.name!=='Body'&&p.name!=='Fur') continue; const extra=[], grow=p.name==='Fur'?.0015:0, find=c=>p.paint.find(l=>l.color===c), B=find(BROWN), L=find(LIME), touched=[];
    for(const [l,lime] of [[B,false],[L,true]]) l.shapes=l.shapes.flatMap(s=>{ const c=spot(s); if(c[1]>1.42||(!s.mirror&&(c[0]<=.03||c[1]<.88))) return [s]; const his={...s}; delete his.mirror; const right=s.mirror?[flip(s)]:[]; if(!s.at&&!(lime&&c[2]<0&&c[1]<1.17&&c[1]>1.045&&c[0]<.125)) return [s]; const to=change(his,lime); if(!to||to[1]!==his||(to[0]==='lime')!==lime) touched.push([c,[his.r].flat()[0]]); if(!to) return right; if((to[0]==='lime')===lime) return [...right,to[1]]; extra.push(to[1]); return right; });
    B.shapes.push(...extra,...flank.map(s=>({...s,r:s.r+grow})));
    // The light and dark streaks belong to the mark they are on: the ones on a mark that went away go too.
    for(const l of p.paint) if(/Brown|Yellow/.test(l.layer||'')&&l!==B&&l!==L) l.shapes=l.shapes.flatMap(s=>{ if(!s.mirror||!s.points) return [s]; const c=spot(s); return touched.some(([q,r])=>len(sub(q,c))<r+.012)?[flip(s)]:[s]; }); }
  return R; }
