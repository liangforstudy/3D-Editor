// Dalmatian, last step: joins the Head and Body into one skin, so there is no line round his neck.
//   node tools/examples/dalmatian-skin.mjs in.json out.json
// Works on the closed or open mouth, with or without bones. `fine` keeps the face as detailed as it
// was while the body stays light. Two objects that only overlap always show an edge, however close.
import fs from 'fs'; import {save} from '../kit.mjs';
const [,,IN,OUT]=process.argv, R=JSON.parse(fs.readFileSync(IN)), part=n=>R.parts.find(p=>p.name===n), body=part('Body'), head=part('Head');
const own=(p,l=p.shapes)=>l.map(s=>({...s,blend:s.blend??p.blend,...(p.reach&&!s.cut?{reach:p.reach}:{})}));
// Both had the neck. Keep one copy, in the Head's place in the order, at whichever size was bigger.
const row=s=>s.type==='ellipsoid'&&!s.cut&&s.at[0]===0&&s.at[2]<.03&&s.at[1]<1.53, same=(a,b)=>a.at.every((v,i)=>v===b.at[i]);
const twin=body.shapes.filter(s=>row(s)&&head.shapes.some(h=>row(h)&&same(h,s))), low=own(body,body.shapes.filter(s=>!twin.includes(s)));
const merge=(l,under=low)=>[...under,...l.map(h=>{ const t=row(h)&&twin.find(b=>same(b,h)); return t?{...h,size:h.size.map((v,i)=>Math.max(v,t.size[i]))}:h; })];
const nearNeck=s=>s.at&&s.at[1]>1.15&&Math.abs(s.at[0])<.2; // all the shut mouth needs to know of the body
const seen=new Set(), once=l=>l.filter(s=>{ const k=JSON.stringify(s); return !seen.has(k)&&seen.add(k); }), spots=p=>p.paint.find(q=>q.layer==='Spots');
const skin={name:'Body',color:body.color,blend:body.blend,smooth:body.smooth,detail:.0069,fine:{detail:head.detail,smooth:head.smooth,from:[-.12,1.33,.03],to:[.12,1.76,.36]},...(head.soften?{soften:head.soften}:{}),
  shapes:merge(own(head)),paint:[...body.paint.filter(p=>p!==spots(body)),...head.paint.filter(p=>p!==spots(head)),{...spots(body),shapes:once([...spots(body).shapes,...spots(head).shapes])}]};
R.parts=R.parts.filter(p=>p!==head).map(p=>p===body?skin:p);
for(const s of R.shapes||[]) if(s.parts.Head){ const {Head:h,...rest}=s.parts; s.parts={...rest,Body:{...h,match:merge(own({blend:h.blend},h.match),low.filter(nearNeck)).map(({joint,reach,...q})=>q)}}; }
const {format,version,...rest}=R; save(OUT,rest);
