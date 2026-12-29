// Table for two (experiments/restaurant): nobody goes through anything in any pose, no chair stands in another, and the buttons work on a phone.
import assert from 'assert'; import Tm from './timer.cjs'; import {open} from '../tools/lib.mjs';
Tm.group('restaurant');
const test=async(name,fn)=>{ if(!Tm.begin(name)) return; await fn(); console.log('ok',name,Tm.end()); };
const start=async(page,url)=>{ await page.goto(url); await page.waitForFunction(()=>window.app?.ready||window.app?.error,null,{timeout:120000}); assert.equal(await page.evaluate(()=>app.error||''),''); };
const DOGS=['other','raised'], CATS=['showing','hiding','stretch','showingLow','hidingLow','stretchLow'], DEEPEST=3;   // cm: skin that folds in a bent armpit or neck, see the README

// ---- the poses and the furniture, with the drawing loop off
const s=await open({width:200,height:200}), p=s.page;
try{
  await start(p,s.url+'experiments/restaurant/index.html?still=1&light=studio');
  // The tails go through the opening in the chair's back, which the check sees as solid, and the dog's tail root is built into his body.
  const look=(d,c)=>p.evaluate(([d,c])=>{ app.parts.dog.setPose(d); app.parts.cat.setPose(c); return app.check().filter(l=>!/Tail|chair back/.test(l)); },[d,c]), deep=l=>+l.match(/: ([\d.]+) cm/)[1];
  await test('every pose there is gets tested',async()=>{ const h=await p.evaluate(()=>[Object.keys(app.parts.dog.poses),Object.keys(app.parts.cat.poses)]); assert.deepEqual(h.map(l=>l.sort()),[[...DOGS].sort(),[...CATS].sort()],'a pose was added or renamed: change DOGS or CATS here'); });
  for(const d of DOGS) await test(`dog "${d}" with all ${CATS.length} cat poses: nothing goes inside anything`,async()=>{ for(const c of CATS){ const l=await look(d,c); assert.deepEqual(l.filter(x=>x.includes("'s ")),[],`${d} + ${c}: the dog and the cat touch`); assert.deepEqual(l.filter(x=>deep(x)>DEEPEST),[],`${d} + ${c}: deeper than ${DEEPEST} cm`); } });
  await test('an arm put through the body is noticed',async()=>{ const l=await p.evaluate(()=>{ app.parts.dog.setPose('other'); const b=app.parts.dog.bone, q=b.Shoulder_R.quaternion.clone(); b.Shoulder_R.rotation.set(0,0,2.2); b.Elbow_R.rotation.set(0,0,0); const l=app.check(); b.Shoulder_R.quaternion.copy(q); app.parts.dog.setPose('other'); return l; }); assert(l.some(x=>/^dog: Right (arm|hand) inside Body/.test(x)&&deep(x)>DEEPEST),l.join('\n')); });
  await test('no background chair stands in anything',async()=>{ const l=await p.evaluate(()=>app.furniture()); assert(l.length,'the check listed nothing at all, not even the closest pairs'); assert.deepEqual(l.filter(x=>x.includes('into it')),[]); });
  await test('two chairs in each other are noticed',async()=>{ const l=await p.evaluate(async()=>{ const {clashes}=await import('./check.js'); return clashes([],[[-1.3,-6.3,30,4],[.12,-3.72,38,4]]).map(c=>c.text); }); assert(l.some(x=>/chair \d+ of table 0 \/ chair \d+ of table 1: \d+ cm into it/.test(x)),l.join('\n')||'nothing noticed'); });
  assert.deepEqual(s.errors,[]);
} finally{ await s.close(); }

// ---- the page as it is on a phone
const t=await open({width:393,height:760}), q=t.page;
try{
  await test('phone: the splash shows a loading bar that only goes forward, then leaves with the first picture',async()=>{ await q.addInitScript(()=>{ window.seen=[]; const look=()=>{ const b=document.querySelector('#bar'); if(b){ const v=+b.getAttribute('aria-valuenow'); if(seen.at(-1)!==v) seen.push(v); } setTimeout(look,20); }; look(); });
    await start(q,t.url+'experiments/restaurant/'); await q.waitForSelector('#splash',{state:'hidden',timeout:60000}); const l=await q.evaluate(()=>seen); assert(l.length>5,'too few steps: '+l); assert(l.every((v,i)=>!i||v>l[i-1]),'it went back: '+l); assert.equal(l.at(-1),100); });
  await test('phone: a character that cannot be downloaded says so on the splash',async()=>{ const c=await q.context().newPage(); await c.route('**/models/cat.glb*',r=>r.abort()); await c.goto(t.url+'experiments/restaurant/'); await c.waitForFunction(()=>document.getElementById('lost').textContent,null,{timeout:120000}); assert(await c.isVisible('#splash')); assert(!await c.isVisible('#bar')); await c.close(); });
  await start(q,t.url+'experiments/restaurant/');
  await q.evaluate(()=>{ app.renderer.shadowMap.enabled=false; app.renderer.setPixelRatio(.3); app.resize(); });   // these look at what happens, not at the picture, and a test machine draws slowly
  const on=x=>q.getAttribute(x,'aria-pressed'), eye=()=>q.evaluate(()=>app.camera.position.toArray()), far=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])), hip=()=>q.evaluate(()=>app.parts.cat.group.position.toArray()), neck=()=>q.evaluate(()=>app.parts.cat.bone.Neck.quaternion.toArray());
  await test('phone: every button is on the screen and at least 44 px high',async()=>{ const b=await q.$$eval('button',l=>l.map(b=>{ const r=b.getBoundingClientRect(); return {n:b.textContent,h:r.height,in:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}; })); assert(b.length>=11); assert.deepEqual(b.filter(x=>x.h<44||!x.in),[]); });
  await test('phone: Dog, Cat and Back change the pose',async()=>{ assert.equal(await on('[data-dog=other]'),'true'); await q.click('[data-dog=raised]'); assert.equal(await on('[data-dog=raised]'),'true'); assert.equal(await on('[data-dog=other]'),'false'); assert.equal(await q.evaluate(()=>app.parts.dog.now),'raised');
    let was=await neck(); for(const c of ['hiding','stretch','showing']){ await q.click(`[data-cat=${c}]`); assert.equal(await on(`[data-cat=${c}]`),'true'); const now=await neck(); assert(far(was,now)>1e-3,c+' looks like the pose before it'); was=now; }
    const at=await hip(); await q.click('[data-back=Low]'); assert.equal(await on('[data-back=Low]'),'true'); assert(far(at,await hip())>.1,'his chair moves back'); assert.deepEqual(await q.evaluate(()=>app.parts.chairs.catChair.position.toArray()),await hip()); await q.click('[data-back=""]'); assert(far(at,await hip())<1e-6); });
  await test('phone: Body colours goes on and off',async()=>{ const plain=()=>q.evaluate(()=>{ let n=0; app.parts.dog.group.traverse(o=>{ if(o.userData.plain) n++; }); return n; }); await q.click('#codes'); assert(await q.isVisible('#key')); assert(await plain()>0); await q.click('#codes'); assert(!await q.isVisible('#key')); assert.equal(await plain(),0); });
  // The hanging cloth: a point of it that is on the screen, at the front.
  const hem=()=>q.evaluate(()=>{ const v=new app.THREE.Vector3(0,.55,.86).project(app.camera), r=document.getElementById('c').getBoundingClientRect(); return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]; }), shape=()=>q.evaluate(()=>Array.from(app.parts.cloth.mesh.geometry.attributes.position.array)), moved=(a,b)=>a.reduce((m,x,i)=>Math.max(m,Math.abs(x-b[i])),0);
  const drag=async()=>{ const [x,y]=await hem(); await q.mouse.move(x,y); await q.mouse.down(); await q.mouse.move(x-50,y+30,{steps:5}); await q.waitForTimeout(1500); };
  await test('phone: Pull cloth moves the cloth and not the camera',async()=>{ await q.waitForFunction(()=>!app.parts.cloth.awake,null,{timeout:60000}); await q.click('#pull'); const a=await shape(), e=await eye(); await drag(); assert(moved(a,await shape())>.02,'the cloth did not move'); assert(far(e,await eye())<1e-3,'the camera moved'); await q.mouse.up(); await q.click('#pull'); });
  await test('phone: a drag turns the view, Reset view brings it back',async()=>{ const e=await eye(); await drag(); await q.mouse.up(); assert(far(e,await eye())>.1,'the view did not turn');
    await q.mouse.move(200,400); await q.mouse.down(); await q.mouse.move(320,400,{steps:3}); await q.mouse.up(); await q.evaluate(()=>document.getElementById('home').click());   // straight after a swipe, while the view still glides
    await q.waitForTimeout(800); assert(far(e,await eye())<.05,'the view is not back'); });
  await test('phone: Drop cloth clears the table, then puts everything back',async()=>{ const seen=()=>q.evaluate(()=>[app.parts.dog.group.visible,app.parts.cat.group.visible,app.parts.table.lazySusan.visible]); await q.click('#drop'); assert.deepEqual(await seen(),[false,false,false]); assert(await q.isDisabled('#drop')); await q.waitForFunction(()=>!document.getElementById('drop').disabled,null,{timeout:90000}); assert.deepEqual(await seen(),[true,true,true]); });
  assert.deepEqual(t.errors,[]);
} finally{ await t.close(); }
