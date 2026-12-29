// The room: the only renderer, scene, camera, lights, floor and big turntable of the page (step 2 of plans/one-room.md on main). It knows nothing about cats.
// Who stands in it is a `set`: a group of models that somebody else moves. One set is shown at a time: the characters on the turntables (open/open.html), or the whole bodies that merge (full/scene.js).
// To draw: set the light, the camera and the models, then `show(set)` and `draw()`. Mix still has a room of its own in page.html, until step 3; LIGHTS.light and SHOTS.mix are its numbers.

// A lighting profile (the user, 2026-12-29: one room with two of them). sun: colour, strength, place, and the height it shines at. rim: strength, the light from behind. sky: from above, from below, strength. fog: where it begins and ends
const LIGHTS={
 dark:{bg:0x3a4249,floor:0x4a545c,sun:[0xfff4e6,2.7,[-2.6,3.6,3],.85],rim:.7,sky:[0xeaf2ff,0x5a5049,1.05],fog:[11,22]},
 light:{bg:0x59636b,floor:0x7a848c,sun:[0xffffff,2.2,[-1.5,3.44,1.985],.8],rim:0,sky:[0xffffff,0x8a8580,1.3],fog:[60,120]}};
// Where the camera is: az and el turn and tilt it round a point `y` up, `di` away
const SHOTS={choose:{az:.1,el:.06,di:5.9,y:.92},merge:{az:.1,el:.06,di:5.9,y:.92},mix:{az:0,el:.12,di:4.8,y:.95}};

// `keep`: the picture can still be read later, for scripts that copy it
const STAGE=(T,canvas,{w=1,h=1,ratio=1,keep=false}={})=>{
 const V=(x,y,z)=>new T.Vector3(x,y,z), mix=(a,b,t)=>a+(b-a)*t, FOV=26, C=c=>new T.Color(c);
 const rd=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:keep}), sc=new T.Scene(), cam=new T.PerspectiveCamera(FOV,w/h,.1,40); rd.shadowMap.enabled=true; rd.shadowMap.type=T.PCFShadowMap; sc.background=C(0); sc.fog=new T.Fog(0,1,2);
 const sun=new T.DirectionalLight(), rim=new T.DirectionalLight(0xbcd4ff), sky=new T.HemisphereLight(); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-1.7,right:1.7,top:1.6,bottom:-1.4,near:.5,far:10}); sun.shadow.bias=-.0006; sun.shadow.normalBias=.01; sun.shadow.radius=4; sc.add(sun,sun.target,rim,sky);
 const wood=new T.MeshStandardMaterial({color:0x6b4a33,roughness:.75}), disc=r=>{ const m=new T.Mesh(new T.CylinderGeometry(r,r+.03,.05,96),wood); m.position.y=-.025; m.receiveShadow=true; return m; };
 const floor=new T.Mesh(new T.CircleGeometry(16,48),new T.MeshStandardMaterial({roughness:1})), board=disc(1.2); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; board.visible=false; sc.add(floor,board);

 /* ---------- light: profile `a`, or on the way from it to `b`. turn: how far the camera has gone round; the light goes with it. reach: how far to each side shadows fall ---------- */
 const inks=Object.fromEntries(Object.entries(LIGHTS).map(([k,l])=>[k,{bg:C(l.bg),floor:C(l.floor),sun:C(l.sun[0]),sky:C(l.sky[0]),low:C(l.sky[1])}])), about=(p,a)=>V(p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a));
 const light=(a,b=a,k=0,{turn=0,reach=1.7}={})=>{ const A=LIGHTS[a], B=LIGHTS[b], tint=(t,n)=>t.lerpColors(inks[a][n],inks[b][n],k); tint(sun.color,'sun'); tint(sky.color,'sky'); tint(sky.groundColor,'low'); tint(sc.background,'bg'); tint(sc.fog.color,'bg'); tint(floor.material.color,'floor');
  sun.position.copy(about(A.sun[2],turn)).lerp(V(...B.sun[2]),k); sun.target.position.set(0,mix(A.sun[3],B.sun[3],k),0); rim.position.copy(about([2.4,2.6,-3.4],turn)); sun.intensity=mix(A.sun[1],B.sun[1],k); rim.intensity=mix(A.rim,B.rim,k); sky.intensity=mix(A.sky[2],B.sky[2],k); sc.fog.near=mix(A.fog[0],B.fog[0],k); sc.fog.far=mix(A.fog[1],B.fog[1],k);
  const c=sun.shadow.camera; if(c.right!==reach){ c.left=-reach; c.right=reach; c.updateProjectionMatrix(); } };

 /* ---------- the camera ----------
    A window that is taller than wide shows as much from side to side as a square one. */
 const fov=aspect=>2*Math.atan(Math.tan(FOV/2*Math.PI/180)*Math.max(1,1.05/aspect))*180/Math.PI;
 const stand=(az,el,di,y,x=0)=>{ const c=Math.cos(el)*di; cam.position.set(Math.sin(az)*c+x,y+Math.sin(el)*di,Math.cos(az)*c); cam.lookAt(x,y,0); };
 // The room as it is during a merge, seen from `orbit`. way: on the way to Mix, whose picture is another one: {k: 0 here, 1 there; W,H: the window; to:{x,y,w,h}: where that picture is in it; up, small: how far this one is moved up and its size, to make room for words}, in CSS pixels.
 const aim=(orbit,way,aspect,x=0)=>{ const Q=way, k=Q?Q.k:0, M=SHOTS.mix, z=Q?.to, near=Math.atan2(Math.sin(orbit.az),Math.cos(orbit.az)), az=mix(near,M.az,k), el=mix(orbit.el,M.el,k), di=mix(orbit.di,z?M.di*Math.max(1,.98*z.h/z.w):orbit.di,k), y=mix(orbit.y,M.y,k); cam.clearViewOffset();
  if(Q){ const f0=Q.H/2/Math.tan(fov(aspect)*Math.PI/360)*(Q.small||1), f1=z.h/2/Math.tan(FOV/2*Math.PI/180), f=Math.exp(mix(Math.log(f0),Math.log(f1),k)); cam.aspect=Q.W/Q.H; cam.fov=2*Math.atan(Q.H/2/f)*180/Math.PI; cam.setViewOffset(Q.W,Q.H,Q.W/2-mix(Q.W/2,z.x+z.w/2,k),Q.H/2-mix(Q.H/2-Q.up,z.y+z.h/2,k),Q.W,Q.H); } else { cam.aspect=aspect; cam.fov=fov(aspect); cam.updateProjectionMatrix(); }
  light('dark','light',k,{turn:az-SHOTS.merge.az,reach:1.5}); floor.position.y=mix(-.052,0,k); floor.scale.setScalar(mix(1,.25,k)); board.position.y=-.025-.02*k; board.scale.set(1,1,1); /* the floor comes up to the top of the turntable */ stand(az,el,di,y,x); floor.visible=board.visible=el>-.02; };

 /* ---------- the picture: how big, and which part of the window it is in (none: all of it) ---------- */
 let W=0, H=0, R=0, part=null; const size=(w,h,r=1)=>{ if(w===W&&h===H&&r===R) return; W=w; H=h; R=r; rd.setPixelRatio(r+1e-7); rd.setSize(w,h,false); }; size(w,h,ratio);
 const sets=new Set(), show=set=>{ for(const s of sets) s.visible=s===set; };
 const stage={T,rd,sc,cam,sun,floor,board,disc,light,fov,stand,aim,size,show,again:null, // again: draws the last picture once more
  add:set=>{ sets.add(set); set.visible=false; sc.add(set); return set; }, region:p=>{ part=p; },
  draw:()=>{ if(part) rd.setViewport(part.x,H-part.y-part.h,part.w,part.h); else rd.setViewport(0,0,W,H); rd.render(sc,cam); },
  // Hands a set to the graphics card while another one is on show, in small steps so that it doesn't stutter (GTX 1050): first its programs, in the background, then one mesh a frame, drawn into a corner. After each the real picture is drawn over it at once, so nobody sees it.
  warm:async set=>{ const pause=()=>new Promise(r=>{ const t=setTimeout(r,120); requestAnimationFrame(()=>setTimeout(()=>{ clearTimeout(t); r(); })); }), M=[]; set.traverse(o=>{ if(o.isMesh&&o.visible) M.push(o); });
   await rd.compileAsync(set,cam,sc).catch(()=>{}); await pause();
   const own=M.filter(m=>m.castShadow&&m.customDepthMaterial); if(own.length){ const S=new T.Scene(), to=new T.WebGLRenderTarget(4,4); for(const l of [sun,rim,sky]) S.add(l.clone()); for(const m of own) S.add(new T.Mesh(m.geometry,m.customDepthMaterial)); rd.setRenderTarget(to); const done=rd.compileAsync(S,cam).catch(()=>{}); rd.setRenderTarget(null); await done; to.dispose(); await pause(); }
   for(const m of M){ if(!sets.has(set)) return; const was=[...sets].map(s=>[s,s.visible]), seen=M.map(x=>x.visible); show(set); for(const x of M) x.visible=x===m; rd.setViewport(0,0,4,4); rd.render(sc,cam); M.forEach((x,i)=>{ x.visible=seen[i]; }); for(const [s,v] of was) s.visible=v; stage.again?.(); await pause(); } },
  // Lets go of a set for good, here and on the graphics card. The room stays
  free:set=>{ sets.delete(set); sc.remove(set); set.traverse(o=>{ const g=o.geometry; if(!g) return; g.dispose(); for(const a of [g.index,...Object.values(g.attributes)]) if(a) a.array=new a.array.constructor(0); for(const m of [o.material,o.customDepthMaterial]) m?.dispose(); if(o.isInstancedMesh) o.dispose(); }); }};
 light('dark'); return stage; };
