// The rules of the Merge playground, version 2: what can be one with what. Nothing in here changes anything, it only answers, so it can be checked without a page (rules.test.mjs).
// A character as the rules see him: {yaw, turned, fours, kind, at:{x,y,z}}. A join: {no, s, d, above, taur, part, live:{sum}}. Who decided what, and when: ../README.md, "The Merge playground".
export const RULES=(()=>{
 // MOST: this many characters can be one. SKINS: this many skins, since every further head is a hidden copy of him that doesn't count as a character (the user, 2027-01-01: three heads for whoever lies on top of two others)
 const MOST=3, TOWER=4 /* with somebody above somebody: two who are one on two who are one (the user, 2027-01-01) */, SKINS=5, MERGED=47;
 const along=(c,n)=>c.at.x*n.x+c.at.y*n.y+c.at.z*n.z, flip=n=>({x:-n.x,y:-n.y,z:-n.z});
 // whoever of them is nearest to the other side
 const nearest=(l,n)=>[...l].sort((a,b)=>along(b,n)-along(a,n))[0];
 // which of his four sides he has in the direction n
 const sideOf=(c,n)=>{ const s=Math.sin(-c.yaw), k=Math.cos(-c.yaw), X=n.x*k+n.z*s, Z=-n.x*s+n.z*k; return Math.abs(X)>Math.abs(Z)?'side':Z>0?'front':'back'; };
 /* Can A and B be one, if B is in the direction n of A? no: it can't be. taur: 1 B is the back half of a taur, -1 A is, 0 none.
    | side with side    | yes, if both face the same way (one of each is enough if several are one) |
    | front, back       | with a front or a back, every way round |
    | side with front or back | no; of several who are one every one counts |
    | on all fours      | from behind: his front to somebody's back, a taur; or nose to nose, both on all fours (the user, 2027-01-01, with a picture): heads and arms go into each other, and hips with legs are left at both ends |
    |                   | or beside each other, facing the same way (the user, 2027-01-02, with two pictures): one and one, or two taurs, if on all fours is beside on all fours |
    | one upside down   | only from above; both upside down as if both were upright |
    | above each other  | always | */
 // one or several as they stand from front to back: who lies in the same place counts once
 const row=l=>{ const f={x:Math.sin(l[0].yaw),y:0,z:Math.cos(l[0].yaw)}, out=[]; for(const c of [...l].sort((a,b)=>along(b,f)-along(a,f))){ const p=along(c,f), o=out.at(-1); if(!o||o.p-p>.08/* merged the back half of a taur is only 17 cm behind the front one */||o.fours!==c.fours) out.push({p,fours:c.fours}); } return out; };
 const pairs=(A,B,n)=>{ const l=[...A,...B], m=flip(n); if(l.some(c=>c.turned||c.over!=null||Math.cos(c.yaw-l[0].yaw)<.9)||A.some(c=>sideOf(c,n)!=='side')||B.some(c=>sideOf(c,m)!=='side')) return false; const a=row(A), b=row(B); return a.length===b.length&&l.length<=(a.length>1?4:MOST)&&a.every((x,i)=>x.fours===b[i].fours&&(a.length<2||Math.abs(x.p-b[i].p)<.4)); };
 const meet=(A,B,n)=>{ if(Math.abs(n.y)>.5) return {no:false,taur:0}; const ridden=[...A,...B].some(c=>c.over!=null); /* whoever is carried by the front one of a taur has no say in whether it is one */ if([...A,...B].some(c=>c.fours&&c.over==null)){ const low=l=>{ const f=l.filter(c=>c.over==null); return f.length?f:l; }; A=low(A); B=low(B); } /* made of two, one above the other, and on all fours: he keeps to himself for now */ if([...A,...B].some(c=>c.fours&&c.over!=null)) return {no:true,taur:0}; if(!ridden&&[...A,...B].some(c=>c.fours)&&pairs(A,B,n)) return {no:false,taur:0,beside:true}; const m=flip(n), a=nearest(A,n), b=nearest(B,m);
  /* two on all fours beside each other: nobody goes on behind or in front of them */ if([[A,a],[B,b]].some(([l,c])=>l.filter(k=>k.fours&&Math.abs(along(k,n)-along(c,n))<.08).length>1)) return {no:true,taur:0};
  if(b.fours&&!a.turned&&sideOf(b,m)==='front'&&sideOf(a,n)==='back') return {no:false,taur:1}; if(a.fours&&!b.turned&&sideOf(a,n)==='front'&&sideOf(b,m)==='back') return {no:false,taur:-1};
  const no={no:true,taur:0}; if(a.fours&&b.fours&&!a.turned&&!b.turned&&sideOf(a,n)==='front'&&sideOf(b,m)==='front') return {no:false,taur:0,nose:true}; if([...A,...B].some(c=>c.fours)) return no; if(A.some(c=>c.turned)!==B.some(c=>c.turned)) return no;
  const X=A.filter(c=>sideOf(c,n)==='side'), Y=B.filter(c=>sideOf(c,m)==='side'); if(!X.length&&!Y.length) return {no:false,taur:0};
  return X.length===A.length&&Y.length===B.length&&X.some(x=>Y.some(y=>Math.cos(x.yaw-y.yaw)>0))?{no:false,taur:0}:no; };
 // the state of a join. Everything asks here; nobody else knows the numbers
 const merged=j=>!!j&&!j.no&&j.s>=MERGED, closed=j=>!!j&&(merged(j)||j.above?j.s>0:j.s>0&&j.d<=(j.live.sum??0)+.02), state=j=>j.part?'separating':j.no||j.s<=0?'apart':merged(j)?'merged':closed(j)?'merging':'touching';
 // may two groups come together? Of each: how many characters and how many skins
 const fits=(a,b,above)=>above?a.characters+b.characters<=TOWER&&a.skins+b.skins<=SKINS:a.skins+b.skins<=MOST;
 // upside down two heads at most (the user, 2026-12-31)
 const mostHeads=c=>c.fours?1:c.turned?2:3;
 // two of the same, the same way round, become one again
 const alike=(a,b)=>a.kind===b.kind&&a.turned===b.turned&&!a.fours&&!b.fours;
 // two on all fours, nose to nose
 const noses=j=>!j.no&&!j.above&&!j.taur&&!!j.nose;
 /* A train has no limit but the room (the user, 2026-12-31): a and b go one behind the other, or nose to nose, or two taurs beside each other. TRAIN: the most there is place for */ const TRAIN=12, trains=(A,B,n)=>{ if(A.length+B.length>TRAIN) return false; const m=meet(A,B,n); return !!(m.taur||m.nose||m.beside); };
 return {TRAIN,trains,noses,MOST,SKINS,MERGED,sideOf,nearest,meet,merged,closed,state,fits,mostHeads,alike}; })();
