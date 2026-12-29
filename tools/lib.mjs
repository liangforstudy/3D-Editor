// Shared by the tools: serves the repo and opens it in a headless browser.
import http from 'http'; import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
export const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const T={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',png:'image/png',json:'application/json',webmanifest:'application/json'};
const NEED='Run "npm install" in the repo first. If no browser is found, run "npx playwright install chromium" or set CHROMIUM=/path/to/chrome.';
function findBrowser(){ if(process.env.CHROMIUM) return process.env.CHROMIUM; for(const f of ['/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']) if(fs.existsSync(f)) return f;
  const d='/opt/pw-browsers'; if(fs.existsSync(d)) for(const a of fs.readdirSync(d)) for(const b of ['chrome-linux64/chrome','chrome-linux/chrome']) if(/^chromium-/.test(a)&&fs.existsSync(path.join(d,a,b))) return path.join(d,a,b); }
export async function open(viewport={width:390,height:844},more={}){
  let chromium; try{ ({chromium}=await import('playwright')); }catch{ throw Error(NEED); }
  const three=path.join(ROOT,'node_modules/three'); if(!fs.existsSync(three)) throw Error(NEED);
  const srv=http.createServer((q,r)=>{ const f=path.join(ROOT,path.normalize(decodeURI(q.url.split('?')[0]))+(q.url.endsWith('/')?'index.html':'')); if(q.url==='/tools/blank') return r.writeHead(200,{'content-type':'text/html'}),r.end('<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>');
    fs.readFile(f,(e,d)=>{ r.writeHead(e?404:200,{'content-type':T[f.split('.').pop()]||'text/plain'}); r.end(d); }); });
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok)); let b;
  try{ b=await chromium.launch({executablePath:findBrowser(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); }catch(e){ srv.close(); throw Error(NEED+'\n'+e.message); }
  const x=await b.newContext({viewport,hasTouch:true,isMobile:true,serviceWorkers:'block',...more}), page=await x.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()); }); page.setDefaultTimeout(300000);
  await x.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',r=>r.fulfill({path:path.join(three,new URL(r.request().url()).pathname.split('three@0.170.0/')[1]),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
  return {page,errors,url:`http://127.0.0.1:${srv.address().port}/`,close:async()=>{ await b.close(); srv.close(); }}; }
export const dataUrl=f=>`data:image/${/jpe?g$/i.test(f)?'jpeg':/webp$/i.test(f)?'webp':'png'};base64,`+fs.readFileSync(f).toString('base64');
export const savePng=(f,u)=>fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
export function args(){ const pos=[],opt={}; for(let i=2,a=process.argv;i<a.length;i++) if(a[i].startsWith('--')){ const [k,v]=a[i].slice(2).split('='); opt[k]=v??(a[i+1]&&!a[i+1].startsWith('--')?a[++i]:true); } else pos.push(a[i]); return {pos,opt}; }
