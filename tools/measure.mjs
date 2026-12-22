// Measures a reference sheet. See tools/README.md.
//   node tools/measure.mjs sheet.png work/ --views front,side,back --side-faces left --marks "#1d1b1c"
//   node tools/measure.mjs front=a.png side=b.png work/        (one picture per view)
import fs from 'fs'; import path from 'path'; import {open,dataUrl,savePng,args} from './lib.mjs';
const {pos,opt}=args(), out=pos.pop(); if(!pos.length||!out||/\.(png|jpe?g|webp)$/i.test(out)){ console.error('Usage: node tools/measure.mjs sheet.png work/ [--views front,side,back] [--side-faces left|right] [--marks "#rrggbb"] [--tol 16] [--height 1.8]'); process.exit(2); }
fs.mkdirSync(out,{recursive:true}); const H=+(opt.height||1.8), faces=opt['side-faces']||'left', single=pos.every(p=>/^(front|side|back)=/.test(p));
const jobs=single?pos.map(p=>({url:dataUrl(p.slice(p.indexOf('=')+1)),views:[p.split('=')[0]]})):[{url:dataUrl(pos[0]),views:String(opt.views||'front,side,back').split(',')}];
const b=await open(); try{ await b.page.goto(b.url+'tools/blank');
  const res=await b.page.evaluate(async({jobs,H,faces,tol,mk,mtol})=>{ const I=await import('/tools/image.js'), V={};
    for(const job of jobs){ const im=await I.pixels(job.url), bg=I.backdrop(im), M=I.figureMask(im,tol,bg), all=I.blobs(M,im.w,im.h,200), tall=Math.max(...all.map(f=>f.y1-f.y0)), figs=all.filter(f=>f.y1-f.y0>tall*.6).sort((p,q)=>p.x0-q.x0);
      if(figs.length!==job.views.length) throw Error(`Found ${figs.length} figures but ${job.views.length} view names (${job.views}). List every figure from left to right with --views (use "skip" for ones to ignore), or change --tol (now ${tol}): higher if background is stuck to a figure, lower if part of a figure is missing.`);
      figs.forEach((f,k)=>{ const v=job.views[k]; if(v==='skip') return; const h=f.y1-f.y0+1, s=H/h, only=new Uint8Array(im.w*im.h); for(const i of f.px) only[i]=1; const others=new Uint8Array(im.w*im.h); for(const o of all) if(o!==f) for(const i of o.px) for(let a=-3;a<4;a++) for(let e=-3;e<4;e++) others[i+a+e*im.w]=1;
        const rowRuns=y=>I.runs(x=>only[y*im.w+x],im.w), mids=[]; for(let y=f.y0+(v==='side'?h*.35:h*.05)|0;y<f.y0+h*(v==='side'?.55:.95);y++){ const r=rowRuns(y); if(r.length) mids.push((r[0][0]+r.at(-1)[1])/2); } mids.sort((p,q)=>p-q); const cx=mids[mids.length>>1];
        // across: +x to the right from the front, reversed from behind; from the side it is z, forward positive
        const sg=v==='back'||(v==='side'&&faces==='left')?-1:1, U=x=>+(sg*(x-cx)*s).toFixed(4), Y=y=>+((f.y1+1-y)*s).toFixed(4), pair=(p,q)=>[U(p),U(q)].sort((m,n)=>m-n), tiny=h*.006;
        const rows=[],cols=[]; for(let k=1;k<100;k++){ const y=Math.round(f.y0+h*k/100); rows.push({y:Y(y),runs:rowRuns(y).filter(r=>r[1]-r[0]>tiny).map(r=>pair(...r)).sort((p,q)=>p[0]-q[0])}); }
        const W=f.x1-f.x0; for(let k=1;k<100;k++){ const x=Math.round(f.x0+W*k/100), r=I.runs(y=>only[y*im.w+x],im.h).filter(r=>r[1]-r[0]>tiny); cols.push({at:U(x),runs:r.map(r=>[Y(r[1]),Y(r[0])])}); }
        // the figure alone, with a 4% margin above and below: ready for Add reference
        const m=Math.round(h*.04), hw=Math.ceil(Math.max(cx-f.x0,f.x1-cx)+m), c=document.createElement('canvas'); c.width=hw*2; c.height=h+2*m; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(im.c,Math.round(cx-hw),f.y0-m,c.width,c.height,0,0,c.width,c.height);
        const D=g.getImageData(0,0,c.width,c.height), mask=document.createElement('canvas'); mask.width=c.width; mask.height=c.height; const mg=mask.getContext('2d'), md=mg.createImageData(c.width,c.height); for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++){ const X=x+Math.round(cx-hw), YY=y+f.y0-m, on=X>=0&&X<im.w&&YY>=0&&YY<im.h&&only[YY*im.w+X], i=(y*c.width+x)*4; md.data[i]=md.data[i+1]=md.data[i+2]=on?255:0; md.data[i+3]=255; if(!on&&(X<0||X>=im.w||YY<0||YY>=im.h||others[YY*im.w+X])){ const c=bg(X,YY); D.data[i]=c[0]; D.data[i+1]=c[1]; D.data[i+2]=c[2]; D.data[i+3]=255; } } mg.putImageData(md,0,0); g.putImageData(D,0,0);
        const mark=mk?I.marks(im,only,mk,mtol,Math.max(6,h*h*2e-5)).map(q=>({at:[U(q.x),Y(q.y)],a:+(q.a*s).toFixed(4),b:+(q.b*s).toFixed(4),dir:[+(sg*q.dir[0]).toFixed(3),+(-q.dir[1]).toFixed(3)],...(q.circles?{circles:q.circles.map(z=>[U(z[0]),Y(z[1]),+(z[2]*s).toFixed(4)])}:{})})):[];
        V[v]={img:c.toDataURL('image/png'),mask:mask.toDataURL('image/png'),scale:s,cx:hw,top:m,h,rows,cols,marks:mark}; }); }
    return V; },{jobs,H,faces,tol:+(opt.tol||16),mk:opt.marks||null,mtol:+(opt['marks-tol']||90)});
  const f=n=>(n<0?'':' ')+n.toFixed(3); let txt=`Height ${H}, feet at y = 0. Front/back: x (character's left is +). Side: z (forward is +).\n`;
  for(const [v,o] of Object.entries(res)){ savePng(path.join(out,v+'.png'),o.img); savePng(path.join(out,v+'.mask.png'),o.mask); delete o.img; delete o.mask;
    txt+=`\n${v.toUpperCase()}: outline at each height\n`; o.rows.forEach((r,i)=>{ if(i%3===1) txt+=`  y ${f(r.y)}  ${r.runs.map(q=>`[${f(q[0])}, ${f(q[1])}]`).join('  ')}\n`; });
    if(v!=='side'){ txt+=`${v.toUpperCase()}: bottom and top at each x\n`; o.cols.forEach((r,i)=>{ if(i%5===2) txt+=`  x ${f(r.at)}  ${r.runs.map(q=>`[${f(q[0])}, ${f(q[1])}]`).join('  ')}\n`; }); }
    if(opt.marks) txt+=`${v.toUpperCase()}: ${o.marks.length} marks (full list in measure.json)\n`; }
  fs.writeFileSync(path.join(out,'measure.json'),JSON.stringify({height:H,faces,marksColour:opt.marks||null,marksTol:+(opt['marks-tol']||90),views:res})); fs.writeFileSync(path.join(out,'measure.txt'),txt); console.log(txt);
  console.log(`Saved ${Object.keys(res).map(v=>v+'.png').join(', ')}, measure.txt and measure.json in ${out}\nNow LOOK at each *.mask.png: white must be the whole figure and nothing else.`);
} finally{ await b.close(); }
