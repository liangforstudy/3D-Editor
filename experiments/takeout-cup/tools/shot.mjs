// Takes pictures of the cup in a headless browser.
// node experiments/takeout-cup/tools/shot.mjs out.png [--cup coffee] [--size 800x1000] [--js "S.pull=60"] [--cam "x,y,z;x,y,z" --at 0,.09,0 --fov 26] [--cut]
import fs from 'fs'; import {open,args} from '../../../tools/lib.mjs';
const {pos,opt}=args(), [w,h]=(opt.size||'800x1000').split('x').map(Number), s=await open({width:w,height:h}), v=t=>t.split(',').map(Number);
await s.page.goto(s.url+'experiments/takeout-cup/index.html?still=1&cup='+(opt.cup||'soda')); await s.page.addStyleTag({content:'#panel,#say{display:none!important}'}); await s.page.waitForFunction(()=>app.ready||app.error,null,{timeout:120000});
await s.page.evaluate(([js,cut])=>{ const S=app.S; S.cut=!!cut; new Function('S','app',js||'')(S,app); app.clip(); app.place(); },[opt.js,opt.cut]);
const cams=(opt.cam||'').split(';'); for(const [i,c] of cams.entries()){ await s.page.evaluate(([c,a,f])=>{ app.still(c,a,f); },[c?v(c):null,opt.at?v(opt.at.split(';')[i]||opt.at.split(';')[0]):[0,.092,0],opt.fov?+opt.fov:26]); fs.writeFileSync(cams.length>1?pos[0].replace(/(\.\w+)$/,`-${i}$1`):pos[0],await s.page.screenshot()); }
if(s.errors.length) console.error([...new Set(s.errors)].join('\n')); await s.close();
