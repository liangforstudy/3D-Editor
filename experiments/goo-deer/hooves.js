// hooves: a hoof that is on the ground stays exactly where it is until it lifts again, and the leg reaches for it.
// While walking, the walk from the recipe says when each hoof is down (DOWN). Standing or turning on the spot, a hoof that has ended up too far from where it belongs takes a small step of its own.
// Works on stumps too: what is pinned is the lowest solid bit of the leg. With no leg left there is nothing to pin, and it slides.
const DOWN={front:[6/24,20.5/24],hind:[0,12.5/24]}, STEP=.24, HIGH=.035, FAR=.2, soft=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const STRIDE=.468;   // metres a whole round of steps covers: how far the hooves really sweep back while they are down
export function createHooves(D,sk){
  const J=n=>D.joints[sk.id[n]].at, legs=[['L',0,1],['R',.5,-1]].flatMap(([s,late])=>[['front',['Shoulder','Elbow','Knee','Fetlock','Hoof']],['hind',['Hip','Stifle','Hock','Hind fetlock','Hind hoof']]].map(([end,n])=>{ const names=n.map(x=>x+' '+s), chain=names.map(x=>sk.id[x]); return {end,late,chain,rest:names.map(J),pair:(end==='front')===(s==='L')?0:1}; }));
  // which drops are in which leg, below its top
  const own=new Int8Array(D.drops).fill(-1); for(let i=0;i<D.drops;i++){ let best=0; for(let k=0;k<4;k++) if(D.dsw[i*4+k]>D.dsw[i*4+best]) best=k; const b=D.dsi[i*4+best]; legs.forEach((l,k)=>{ if(l.chain.indexOf(b)>=0) own[i]=k; }); }
  // the end of what is left of a leg: a place on one of its bones, as it was built
  function cut(l,y){ if(y<=l.rest[3][1]) return {bone:3,at:l.rest[4],whole:true}; for(let b=2;b>=0;b--) if(y<=l.rest[b][1]||b===0){ const lo=l.rest[b+1], hi=l.rest[b], k=Math.min(1,Math.max(0,(y-lo[1])/(hi[1]-lo[1]||1))); return {bone:b,at:[0,1,2].map(c=>lo[c]+(hi[c]-lo[c])*k),whole:false}; } }
  const reset=()=>legs.forEach(l=>{ l.y=0; l.tip=cut(l,0); l.down=true; l.p=null; l.o=[0,0]; l.turn=0; l.t=0; l.auto=false; l.gone=false; });
  reset();
  // after the bones are set. walk: 0 to 1, round: where in the walk, yaw: which way it faces, hold: 0 to 1 per end, how firmly hooves are pinned
  function plant(goo,dt,{walk,round,yaw,hold,moving}){ const low=legs.map(()=>9); for(let i=0;i<D.drops;i++) if(own[i]>=0&&!goo.free[i]&&goo.m[i]<.5&&D.dpos[i*3+1]<low[own[i]]) low[own[i]]=D.dpos[i*3+1];
    const air=legs.filter(l=>!l.down&&l.auto); legs.forEach((l,k)=>{ const top=l.rest[0][1]; l.gone=low[k]>top-.12; if(l.gone){ l.p=null; l.down=true; return; }
      const y=Math.max(l.y,low[k]-goo.S*.5<.06?0:low[k]-goo.S*.5); if(y>l.y+.004){ const was=l.p&&l.last?l.last:null; l.y=y; l.tip=cut(l,y); if(was) l.p=null; }
      const e=sk.spot(l.chain[l.tip.bone],l.tip.at), firm=hold[l.end]; if(!l.p){ l.p=[e[0]+(l.gap?.[0]||0),e[2]+(l.gap?.[1]||0)]; l.face=yaw-(l.turned||0); }
      const len=top-l.y, r=((round+l.late)%1+1)%1, [a,b]=DOWN[l.end], should=r>=a&&r<b, gap=()=>[l.p[0]-e[0],l.p[1]-e[2]], swing=((r-b+1)%1)/((a-b+1)%1);
      if(l.down){ const g=gap(), far=Math.hypot(...g), bent=Math.abs(wrap(yaw-l.face)); let go=null; if(walk>.5&&!should) go='walk'; else if(far>FAR*len/.7) go='step'; else if(walk<=.5&&(far>(moving?.055:.03)||bent>.3)&&air.every(o=>o.pair===l.pair&&o!==l)) go='step'; if(go){ l.down=false; l.auto=go==='step'; if(l.auto) air.push(l); l.o=g; l.turn=wrap(l.face-yaw); l.t=0; } }
      let g=[0,0], turn=0, up=0; if(!l.down){ if(!l.auto&&walk<=.5){ const k=1-soft(swing); l.o=[l.o[0]*k,l.o[1]*k]; l.turn*=k; l.auto=true; l.t=.4; }
        if(l.auto){ l.t+=dt/STEP; const k=1-soft(l.t); g=[l.o[0]*k,l.o[1]*k]; turn=l.turn*k; up=HIGH*Math.sin(Math.PI*Math.min(1,l.t))*Math.min(1,len/.4); if(l.t>=1&&!(walk>.5&&!should)) l.down=true; else if(l.t>=1){ l.auto=false; l.o=[0,0]; l.turn=0; } }
        else{ const k=1-soft(swing*1.1); g=[l.o[0]*k,l.o[1]*k]; turn=l.turn*k; up=(1-walk)*HIGH*Math.sin(Math.PI*swing); if(should) l.down=true; }
        if(l.down){ l.p=[e[0]+g[0],e[2]+g[1]]; l.face=yaw+turn; } }
      if(l.down){ g=gap(); turn=wrap(l.face-yaw); }
      l.gap=g; l.turned=-turn; g=[g[0]*firm,g[1]*firm]; turn*=firm; l.air=!l.down; l.last=true;
      const goal=[e[0]+g[0],e[1]+up,e[2]+g[1]]; if(l.tip.whole){ // the whole hoof: it keeps the way it faces, and the leg reaches for the joint above it
        const q=sk.Q[l.chain[3]], f=sk.P[l.chain[3]], c=Math.cos(turn), s=Math.sin(turn), dx=f[0]-e[0], dz=f[2]-e[2]; const facing=sk.mul([0,Math.sin(turn/2),0,Math.cos(turn/2)],q); sk.reach(l.chain,2,l.rest[3],[goal[0]+c*dx+s*dz,goal[1]+f[1]-e[1],goal[2]-s*dx+c*dz]); sk.face(l.chain,3,facing); }
      else sk.reach(l.chain,Math.min(2,l.tip.bone),l.tip.at,goal); const n=sk.spot(l.chain[l.tip.bone],l.tip.at); l.at=n; }); }
  return {plant,reset,legs}; }
