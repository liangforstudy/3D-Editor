// Draws labels/soda.jpg and labels/coffee.jpg from labels.js:  node experiments/takeout-cup/tools/make-labels.mjs
import fs from 'fs'; import {open} from '../../../tools/lib.mjs';
const here=new URL('..',import.meta.url), s=await open({width:400,height:400});
await s.page.goto(s.url+'tools/blank');
for(const kind of ['soda','coffee']){ const u=await s.page.evaluate(async kind=>{ const T='/experiments/takeout-cup/tools/'; for(const [n,f,w] of [['Bebas Neue','bebas-neue-latin-400-normal','400'],['Barlow Condensed','barlow-condensed-latin-600-normal','600'],['Nunito','nunito-latin-700-normal','700']]){ const q=new FontFace(n,`url(${T}fonts/${f}.woff2)`,{weight:w}); document.fonts.add(await q.load()); }
    return (await import(T+'labels.js')).draw(kind).toDataURL('image/jpeg',.86); },kind);
  const b=Buffer.from(u.split(',')[1],'base64'); fs.writeFileSync(new URL(`labels/${kind}.jpg`,here),b); console.log(kind,(b.length/1e6).toFixed(2)+' MB'); }
if(s.errors.length) console.error(s.errors); await s.close();
