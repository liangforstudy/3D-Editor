// Runs only the tests for what you changed, and times them.
//   npm run test:touched              the groups for the files you changed (compared with origin/main)
//   npm run test:touched -- sculpt    the same, plus groups you name
//   npm run test:some -- sculpt rig   only the groups you name
//   npm run test:list                 every group, what it covers and about how long it takes
//   npm test                          everything
import {execFileSync,spawnSync} from 'child_process'; import path from 'path'; import {fileURLToPath} from 'url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
// group: [file, about how many seconds, what it covers]
const GROUPS={
  sculpt: ['run.cjs',50,'brushes, touch, orbit, mirror'],
  model: ['run.cjs',32,'extrude, inset, select, subdivide, add shapes'],
  paint: ['run.cjs',41,'painting, fill, photo, paint layers'],
  bones: ['run.cjs',6,'joints, posing, skinned GLB (quick check; rig is the full set)'],
  files: ['run.cjs',11,'import, project files, autosave, delete everything'],
  view: ['run.cjs',80,'wireframe, edges, floor grid, references'],
  objects: ['run.cjs',28,'objects list, rename, duplicate, delete, export of parts'],
  maths: ['run.cjs',107,'build from maths, pop-in, feathers, examples'],
  building: ['building.cjs',110,'using the app during a maths build, leaving and coming back, cancel, two tabs'],
  chibi: ['run.cjs',119,'chibi twin'],
  ui: ['run.cjs',153,'toolbar, haptics, button sizes, screen shapes'],
  undo: ['undo.cjs',115,'undo of selections, paint layer settings, pose fixes'],
  gallery: ['gallery.cjs',55,'projects, saving, gallery'],
  rig: ['rig.cjs',247,'characters, joints, weights, shapes, overlay, bones in recipes'],
  surface: ['surface.cjs',75,'see-through, shine, metal'],
  label: ['label.mjs',60,'printed labels on objects, 3D files in Examples'],
  dog: ['dog.mjs',450,'dalmatian dog body, sliders that move joints, staying on the floor, saved poses'],
  animate: ['animate.mjs',30,'Animate tab, sliders in two steps, parts that grow in'],
  copy: ['copy.mjs',45,'test versions beside the live app, with their own gallery'],
  player: ['player.cjs',90,'pop-in player, branching, the test version and its gallery'],
  restaurant: ['restaurant.mjs',100,'the Table for two experiment: every dog and cat pose, clipped chairs, its buttons on a phone'],
  cup: ['cup.mjs',90,'the Takeaway cup experiment: straw and lid in and out, by button and by hand, its GLB files'],
  goomelt: ['goodeer.mjs',115,'Goo deer, no browser: she melts all the way, unmixed colours, hooves that don\'t slide, eyes'],
  goodog: ['goodeer.mjs',55,'Goo deer, no browser: what the Dalmatian does, from the ice cream to the facepalm'],
  goopage: ['goodeer.mjs',145,'Goo deer, in a browser: buttons, sliders, steering, the Cleaner button'],
  gooscenes: ['goodeer.mjs',305,'Goo deer, in a browser: cutscenes, their cameras, Scenes, Freecam, her drawn line'],
  goodraw: ['goodeer.mjs',50,'Goo deer, in a browser: drawing, spots, paw prints, no flicker'],
  gettingup: ['gettingup.mjs',120,'the getting-up page: Classic and New layouts, switching between them, its tabs'],
  tools: ['tools.mjs',23,'measure, kit, compare, closeup'],
};
// One name for several groups
const SETS={goodeer:['goomelt','goodog','goopage','gooscenes','goodraw']}, GOO=SETS.goodeer;
// Which groups cover a file. The first match counts. [] means no test covers it. ASK means it is used by
// everything, so only you know which part you changed: name the groups.
const ASK='ask', MAP=[
  [/^(js\/main\.js|index\.html|css\/|tests\/(run\.cjs|timer\.cjs|pick\.mjs)|package(-lock)?\.json)/,ASK],
  [/^js\/engine\.js/,['sculpt','model','paint','view','undo','label']], [/^js\/model\.js/,['model','files','undo']], [/^js\/maths\.js/,['building','maths','rig','surface','tools','dog','animate','player']], [/^js\/(building|maths-worker)\.js/,['building','maths','copy','player']], [/^js\/popin\.js/,['maths','surface','player']], [/^js\/(player|grow)\.js/,['player','maths']],
  [/^js\/finish\.js/,['surface','chibi']], [/^js\/io\.js/,['files','objects','maths','gallery','rig','surface','label']], [/^js\/rig\.js/,['bones','objects','rig','surface','dog','animate']], [/^js\/morph\.js/,['rig','undo','dog','animate']], [/^js\/objects\.js/,['objects','files','undo','gallery','rig','surface','dog','label']],
  [/^js\/spot(s|-tool)\.js/,['dog','animate','player','files','chibi']], [/^js\/change\.js/,['dog','animate']],[/^js\/(animate|lively|swing)\.js/,['animate']],[/^js\/floor\.js/,['dog','undo']], [/^(js\/site\.js|tools\/make-copy\.mjs)/,['copy','gallery','player']],
  [/^js\/projects\.js/,['files','gallery','copy']], [/^js\/refs\.js/,['view','gallery']], [/^js\/chibi\.js/,['chibi','surface']], [/^js\/overlay\.js/,['rig']], [/^js\/haptics\.js/,['ui','restaurant','cup','goopage']], [/^js\/fit\.js/,['ui']],
  [/^experiments\/restaurant\/.*\.(js|html|glb)$/,['restaurant']], [/^experiments\/restaurant\/.*\.(mjs|jpg|md)$/,[]],
  [/^experiments\/takeout-cup\/(.*\.jpg|[^/]+\.(js|html))$/,['cup']], [/^experiments\/takeout-cup\//,[]], [/^experiments\/index\.html$/,[]],
  [/^experiments\/goo-deer\/(goo|act|deer)\.(js|bin)$/,GOO], [/^experiments\/goo-deer\/hooves\.js$/,['goomelt','goodog']], [/^experiments\/goo-deer\/(helper|towel|bucket|cone|dog|shots)\.(js|bin)$/,['goodog','gooscenes']], [/^experiments\/goo-deer\/(route\.js|spiral\.bin)$/,['goomelt','gooscenes']],[/^experiments\/goo-deer\/will\.js$/,['goomelt','goopage']],
  [/^experiments\/goo-deer\/sound\.js$/,['goodog','goopage']], [/^experiments\/goo-deer\/(draw|draw-dog|draw-bucket|ground|drips)\.js$/,['goodraw']], [/^experiments\/goo-deer\/lines\.js$/,['gooscenes']], [/^experiments\/goo-deer\/index\.html$/,['goopage','gooscenes']], [/^experiments\/goo-deer\/main\.js$/,['goopage','gooscenes','goodraw']], [/^experiments\/goo-deer\/.*\.(js|html|bin)$/,GOO], [/^experiments\/goo-deer\//,[]], [/^tests\/goodeer\.mjs$/,GOO],
  [/^experiments\/getting-up\/.*\.(js|html|json|xml)$/,['gettingup']], [/^experiments\/getting-up\/.*\.jpg$/,[]],
  [/^examples\/.*-cup\./,['label','cup']], [/^js\/label\.js/,['label','paint','undo','surface','files']], [/^examples\//,['maths','rig','dog']], [/^tools\/examples\//,[]], [/^tools\/.*\.m?js$/,['tools']], [/^tests\/(\w+)\.(cjs|mjs)$/,m=>[m[1]]],
  [/^(recording|dalmatian|viewer|icons|plans|\.claude)\/|\.md$|^(sw\.js|manifest\.webmanifest|LICENSE|\.gitignore|\.nojekyll)$/,[]] ];
const s=ms=>(ms/1000).toFixed(1)+'s', die=m=>{ console.error(m); process.exit(2); }, git=(...a)=>execFileSync('git',a,{cwd:root,encoding:'utf8'}).split('\n').filter(Boolean);
const args=process.argv.slice(2), flag=args.find(a=>a.startsWith('--')), named=args.filter(a=>!a.startsWith('--')).flatMap(a=>SETS[a]||[a]), all=Object.keys(GROUPS);
const list=()=>all.map(g=>`  ${g.padEnd(10)} about ${String(GROUPS[g][1]).padStart(3)}s  ${GROUPS[g][2]}`).join('\n')+'\n'+Object.entries(SETS).map(([k,g])=>`  ${k.padEnd(8)} short for ${g.join(', ')}`).join('\n');
if(flag==='--list'){ console.log(list()); process.exit(0); }
if(flag&&!['--all','--touched'].includes(flag)) die('Unknown option '+flag); const odd=named.filter(g=>!GROUPS[g]); if(odd.length) die('No such group: '+odd.join(', ')+'\n'+list());
let run=new Set(flag==='--all'?all:named);
if(flag==='--touched'){ let base; try{ base=git('merge-base','HEAD','origin/main')[0]; }catch{ die("Can't find origin/main. Run git fetch, or name the groups with npm run test:some."); }
  // --no-renames: a moved file counts under its old name and its new one
  const files=[...new Set([...git('diff','--name-only','--no-renames',base),...git('ls-files','--others','--exclude-standard')])], ask=[], lost=[];
  for(const f of files){ const hit=MAP.find(([r])=>r.test(f)); if(!hit){ lost.push(f); continue; } let g=hit[1]; if(g===ASK){ ask.push(f); g=[]; } else if(typeof g==='function') g=g(f.match(hit[0])); const bad=g.filter(x=>!GROUPS[x]); if(bad.length) lost.push(f); else g.forEach(x=>run.add(x)); console.log(`${f}: ${hit[1]===ASK?'used by everything, name the groups':g.join(', ')||'no tests cover it'}`); }
  if(lost.length) die('Not in MAP in tests/pick.mjs, so add them there: '+lost.join(', '));
  if(ask.length&&!named.length) die(`\n${ask.join(', ')} can affect any group. Look at your diff and name the ones it touches:\n  npm run test:touched -- sculpt ui\n${list()}`); }
const order=all.filter(g=>run.has(g)); if(!order.length){ console.log(flag==='--touched'?'Nothing you changed has a test. No tests run.':'Name one or more groups:\n'+list()); process.exit(flag==='--touched'?0:2); }
console.log(`Running: ${order.join(', ')} (about ${order.reduce((a,g)=>a+GROUPS[g][1],0)}s)`);
const t0=Date.now(), rows=[]; for(const file of new Set(order.map(g=>GROUPS[g][0]))){ const t=Date.now(), mine=order.filter(g=>GROUPS[g][0]===file); console.log('\n== '+file); const r=spawnSync(process.execPath,[path.join(root,'tests',file),...mine],{stdio:'inherit'}); rows.push([file,Date.now()-t,r.status===0]); }
const bad=rows.filter(r=>!r[2]).map(r=>r[0]); console.log('\n'+rows.map(([f,ms,ok])=>`${ok?'ok    ':'FAILED'} ${f} ${s(ms)}`).join('\n')); console.log(`${bad.length?'FAILED: '+bad.join(', '):'All passed'}. Groups: ${order.join(', ')}. Total time ${s(Date.now()-t0)}`); process.exitCode=bad.length?1:0;
