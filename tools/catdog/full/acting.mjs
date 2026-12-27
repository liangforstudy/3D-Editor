// The busts' timing, faces and squash and stretch, taken out of ../../squish/film.mjs so there is only one copy of them.
import fs from 'fs'; const film=fs.readFileSync(new URL('../../squish/film.mjs',import.meta.url),'utf8');
export const full=()=>{ const a=film.indexOf(' const cl=(x,a=0,b=1)'), b=film.indexOf(' const GP=globalThis.FASTGPU'); if(a<0||b<a) throw Error('film.mjs has changed'); const acting=film.slice(a,b).replaceAll('globalThis.','G.'); return fs.readFileSync(new URL('scene.js',import.meta.url),'utf8').replace('/*ACTING*/',()=>acting); };
