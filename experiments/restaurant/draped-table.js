// A cheap, still, dressed round table for the background: no simulation. Same sizes as the main table, centred on the origin, floor at y = 0.
// drapedTable(seed) -> {cloth, skirt, top}: three BufferGeometries (position, normal, uv), under 3500 triangles in all.
//   cloth: the red cloth, flat top and hanging folds (needs a DoubleSide material). skirt: the white pleated under-skirt (DoubleSide).
//   top: the low wooden turntable that stands in the middle of the cloth; leave it out for a bare table.
import * as THREE from 'three';
import {TABLE} from './layout.js';
const TAU=Math.PI*2;
export function random(seed){ let s=(seed*2654435761+1013904223)>>>0; return ()=>{ s=(s+0x6D2B79F5)>>>0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
// rows of n+1 points round the axis; the last column repeats the first so that the uvs can wrap. Normals are averaged over that seam.
export function sheet(rows,n,at){ const P=[],U=[],I=[],w=n+1,p=[0,0,0,0,0]; for(let j=0;j<rows;j++) for(let i=0;i<w;i++){ at(j,i%n,i/n,p); P.push(p[0],p[1],p[2]); U.push(p[3],p[4]); }
  for(let j=0;j<rows-1;j++) for(let i=0;i<n;i++){ const a=j*w+i,b=a+1,c=a+w,d=c+1; I.push(a,c,b,b,c,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals();
  const N=g.attributes.normal; for(let j=0;j<rows;j++){ const a=j*w,b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1; N.setXYZ(a,x/l,y/l,z/l); N.setXYZ(b,x/l,y/l,z/l); } return g; }
export function drapedTable(seed=1){ const rnd=random(seed), r=TABLE.r, y0=TABLE.cloth, turn=rnd()*TAU, soft=t=>t*t*(3-2*t);
  // folds: irregular, each with its own place, width and depth
  const n=15+Math.floor(rnd()*4), folds=[]; for(let i=0;i<n;i++) folds.push({a:(i+(rnd()-.5)*.5)/n*TAU,w:.055+rnd()*.035,d:.55+rnd()*.6});
  const fold=a=>{ let v=0; for(const f of folds){ let d=Math.abs(a-f.a)%TAU; if(d>Math.PI) d=TAU-d; v+=f.d*Math.exp(-d*d/(2*f.w*f.w)); } return Math.min(1.15,v); };
  const hang=a=>.305+.055*Math.cos(4*(a-turn))+.012*Math.sin(3*a+turn);
  // [part of the way in from the rim or down the hang, ring]
  const rows=[['top',0],['top',.72],['rim',0],['rim',.5],['rim',1],['hang',.22],['hang',.48],['hang',.74],['hang',1]], bend=.022;
  const cloth=sheet(rows.length,104,(j,i,u,p)=>{ const a=u*TAU,[k,t]=rows[j]; let q,y;
    if(k==='top'){ q=(r-bend)*t; y=y0; } else if(k==='rim'){ q=r-bend+Math.sin(t*Math.PI/2)*(bend+.006); y=y0-(1-Math.cos(t*Math.PI/2))*bend; }
    else { const f=fold(a),s=soft(Math.min(1,t*1.15)); q=r+.006+s*(.1*f-.006); y=y0-bend-(hang(a)-bend)*t*(1-.02*f); }
    p[0]=Math.sin(a)*q; p[1]=y; p[2]=Math.cos(a)*q; p[3]=p[0]/.5; p[4]=(k==='hang'?p[2]+Math.cos(a)*t*.3:p[2])/.5; });
  const pleats=44, skirt=sheet(3,pleats*4,(j,i,u,p)=>{ const a=u*TAU,t=j/2,q=.768+.02*t+Math.sin(u*pleats*TAU+Math.sin(a*5+turn)*.5)*(.009+.014*t); p[0]=Math.sin(a)*q; p[1]=.7-t*(.7-.025); p[2]=Math.cos(a)*q; p[3]=u*pleats/4; p[4]=1-t; });
  const pts=[[0,.03],[.3,.03],[.316,.026],[.32,.018],[.312,.008],[.31,0]], top=new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y0+y)).reverse(),40);
  return {cloth,skirt,top}; }
