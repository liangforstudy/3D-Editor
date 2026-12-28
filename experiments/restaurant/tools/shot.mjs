// Takes pictures of the scene, or of one piece of it, in a headless browser.
// node experiments/restaurant/tools/shot.mjs <out.png> [--part table,chair] [--cam x,y,z] [--at x,y,z] [--fov 38] [--size 700x900] [--js "code run with app in scope"] [--light studio] [--codes] [--check]
// --codes paints every body part its own colour (key in check.js). --check measures body parts that go inside each other, the chair, the table or the other character, and chairs that stand in something.
// Several views in one go: --cam "0,1,3;3,1,0" writes out-0.png, out-1.png.
import {open,args} from '../../../tools/lib.mjs';
const {pos,opt}=args(), [w,h]=(opt.size||'700x900').split('x').map(Number), out=pos[0]||'shot.png';
const s=await open({width:w,height:h}); let code=0;
try{ const q=new URLSearchParams({still:1}); if(opt.part) q.set('part',opt.part); if(opt.light) q.set('light',opt.light);
  await s.page.goto(s.url+'experiments/restaurant/index.html?'+q); await s.page.waitForFunction(()=>window.app?.ready||window.app?.error,null,{timeout:120000});
  const err=await s.page.evaluate(()=>app.error); if(err) throw Error(err);
  if(opt.js) console.log('js:',JSON.stringify(await s.page.evaluate(async c=>await (new Function('app','return (async()=>{'+c+'})()'))(app),opt.js)));
  if(opt.check){ const r=await s.page.evaluate(()=>app.check()); for(const l of r.concat(await s.page.evaluate(()=>app.parts.room?app.furniture():[]))) console.log('CHECK',l); if(!r.length) console.log('CHECK nothing goes inside anything'); }
  if(opt.codes) await s.page.evaluate(()=>app.codes(true));
  const cams=(opt.cam||'').split(';').filter(Boolean), v=t=>t.split(',').map(Number), many=cams.length>1;
  for(let i=0;i<Math.max(1,cams.length);i++){ const u=await s.page.evaluate(([c,a,f])=>app.still(c,a,f),[cams[i]&&v(cams[i]),opt.at&&v(opt.at.split(';')[i]||opt.at.split(';')[0]),opt.fov&&+opt.fov]);
    const f=many?out.replace(/(\.\w+)$/,`-${i}$1`):out; (await import('fs')).writeFileSync(f,Buffer.from(u.split(',')[1],'base64')); console.log('wrote',f); }
  console.log('triangles and draws:',await s.page.evaluate(()=>app.count()));
}catch(e){ console.error(e.message); code=1; }
if(s.errors.length) console.error('page errors:\n'+[...new Set(s.errors)].slice(0,8).join('\n')); await s.close(); process.exit(code);
