// Writes a test version of the app that can sit in a folder beside the live one, with its own
// gallery: node tools/make-copy.mjs <name> <site folder> [branch]
//   e.g. node tools/make-copy.mjs recording ../live   makes ../live/recording/
// Its address is then <the live app's address>/<name>/.
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const [name,site,branch=name]=process.argv.slice(2), root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
if(!/^[a-z][a-z0-9-]*$/.test(name||'')||!site) throw Error('Usage: node tools/make-copy.mjs <name> <site folder>');
const to=path.join(site,name), MARK='README.md', SAY='Test version, made by tools/make-copy.mjs';
if(fs.existsSync(to)&&!(fs.existsSync(path.join(to,MARK))&&fs.readFileSync(path.join(to,MARK),'utf8').includes(SAY))) throw Error(to+' exists and is not a test version.');
fs.rmSync(to,{recursive:true,force:true}); fs.mkdirSync(to,{recursive:true});
for(const f of ['index.html','manifest.webmanifest','sw.js','css','js','icons']) fs.cpSync(path.join(root,f),path.join(to,f),{recursive:true});
// A storage name written out in full would be shared with the live app and its real projects.
for(const f of fs.readdirSync(path.join(root,'js'))){ const m=fs.readFileSync(path.join(root,'js',f),'utf8').match(/(indexedDB\.(open|deleteDatabase)|(local|session)Storage\.\w+|\bls\.[gs]et)\(['"`][^)]*/); if(m){ fs.rmSync(to,{recursive:true}); throw Error('js/'+f+': '+m[0]+') must go through key()'); } }
const swap=(f,a,b)=>{ const p=path.join(to,f), s=fs.readFileSync(p,'utf8'); if(!s.includes(a)) throw Error(f+' has changed: '+a); fs.writeFileSync(p,s.replace(a,b)); };
const own=fs.readdirSync(path.join(root,'examples')).map(f=>'examples/'+f).filter(f=>!fs.existsSync(path.join(site,f))||!fs.readFileSync(path.join(root,f)).equals(fs.readFileSync(path.join(site,f))));
for(const f of own){ fs.mkdirSync(path.join(to,'examples'),{recursive:true}); fs.copyFileSync(path.join(root,f),path.join(to,f)); }
swap('js/site.js','OWN=[]','OWN='+JSON.stringify(own)); swap('js/site.js',"COPY=''",`COPY='${name}'`); swap('manifest.webmanifest','"name":"3D Editor","short_name":"3D Editor"',`"name":"3D Editor ${name}","short_name":"${name}"`); swap('sw.js',"C='3d-editor-","C='"+name+"-3d-editor-");
fs.writeFileSync(path.join(to,MARK),`# ${name}\n\n${SAY} from the \`${branch}\` branch. Don't edit it here: change the branch, then make the copy again.\nIt keeps its own gallery and only reads the live one.\n`);
console.log('Made '+to);
