// Puts the page together as one file: node tools/spirit/make.mjs [where]
import fs from 'fs'; const here=new URL('.',import.meta.url), r=f=>fs.readFileSync(new URL(f,here),'utf8'), to=process.argv[2]||new URL('../../out/spirit/index.html',here);
fs.writeFileSync(to,r('page.html').replace('/*DATA*/',()=>r('../../out/spirit/data.json')).replace('/*MAIN*/',()=>r('main.js'))); console.log((fs.statSync(to).size/1e6).toFixed(1)+' MB');
