// Dalmatian, step 3: opens the mouth. Adds a lower jaw, a hollow mouth, tongue and teeth.
//   node tools/examples/dalmatian-mouth.mjs in.json out.json
// The jaw is part of the Head skin (so one joint can close it and the corners stretch); Tongue,
// Upper teeth and Lower teeth are their own parts. Order matters: add, then cut, then add inside.
import fs from 'fs'; import {ell,ball,cap,tube,curve,save} from '../kit.mjs'; import {field,shapeList} from '../../js/maths.js';
const [,,IN,OUT]=process.argv, R=JSON.parse(fs.readFileSync(IN)), M={mirror:true}, part=n=>R.parts.find(p=>p.name===n), head=part('Head'), body=part('Body');
const T=(P,o={},k=3)=>{ const q=curve(P,k); return tube(q.map(a=>a.slice(0,3)),q.map(a=>a[3]),o); }, fat=(P,d)=>P.map(([x,y,z,r])=>[x,y,z,r+d]);

/* skull: drop the closed chin and the mouth line, keep the line under the nose */
const isLine=s=>s.type==='tube'&&s.cut&&s.mirror, chin=s=>s.type==='ellipsoid'&&s.at[1]===1.491&&s.at[2]===.216, phil=head.shapes.filter(s=>s.type==='tube'&&s.cut&&!s.mirror);
const upper=head.shapes.filter(s=>!isLine(s)&&!chin(s)&&!phil.includes(s));
// x, y, z, radius
const RAIL=[[0,1.387,.254,.0165],[.021,1.388,.248,.017],[.0355,1.396,.222,.019],[.0425,1.412,.184,.0225],[.0505,1.439,.145,.0265],[.063,1.478,.108,.032],[.068,1.525,.082,.038]];
const ROOF=[[.012,1.503,.278,.026],[.019,1.504,.245,.032],[.022,1.503,.2,.038],[.022,1.494,.15,.044],[.018,1.482,.105,.044],[.008,1.468,.07,.03]];
const FLOOR=[[.012,1.418,.243,.015],[.0155,1.429,.21,.019],[.018,1.446,.17,.026],[.02,1.468,.13,.035]];
// The opening is shaped so both lips meet when the jaw turns 31 degrees shut: thin at the corners, taller to the front.
const GAPE=[[.086,1.51,.134,.0045],[.083,1.489,.158,.0125],[.071,1.465,.205,.0245],[.055,1.45,.26,.034],[.03,1.446,.32,.04]];
const trim=ell([0,1.432,.265],[.13,.056,.11],{cut:true,blend:.014});
const jaw=[T(RAIL,{...M,blend:.012}),cap([0,1.392,.24],[0,1.424,.12],.02,.036,{blend:.018}),cap([0,1.446,.1],[0,1.425,.035],.034,.044,{blend:.034})];
const hollow=(d,b)=>[T(fat(ROOF,d),{...M,cut:true,blend:b}),T(fat(FLOOR,d),{...M,cut:true,blend:b})];
const gape=T(GAPE,{...M,cut:true,blend:.008});
const before=[...upper,trim,...jaw,...hollow(0,.007),gape,...phil], f=field(shapeList(before,'h'),head.blend);
// ridges on the roof of the mouth, and the little flap at the back
const roofAt=(x,z)=>{ let y=1.5; while(f([x,y,z])>3e-4&&y<1.6) y+=3e-4; return y; };
const ridges=[]; for(let z=.158;z<.29;z+=.0145){ const w=.036; ridges.push(tube([-1,-.6,-.2,0,.2,.6,1].map(t=>{ const Z=z-.012*t*t; return [t*w,roofAt(t*w,Z)-.0002,Z]; }),.0032,{blend:.004})); }
const flap=cap([0,1.519,.082],[0,1.49,.086],.009,.0065,{blend:.008});
// the upper lip hangs over the lower one along the sides, and hides the teeth when shut
const flews=T([[.0845,1.519,.118,.008],[.0815,1.511,.14,.0105],[.0755,1.502,.165,.0125],[.068,1.4945,.195,.0125],[.0605,1.491,.23,.0115],[.053,1.4915,.262,.009]],{...M,blend:.016});
head.shapes=[...before,...ridges,flap,flews]; head.detail=.0043; body.detail=.0068; part('Ears').detail=.0048; part('Eyes').detail=.003;
// The chin and the whole throat are one skin, the Head's. The Body stops at the base of the neck, so
// nothing shows through the open mouth and no seam sits where the head and jaw move.
const isNeck=s=>s.type==='ellipsoid'&&s.at[0]===0&&s.at[2]<.03;
// Lower down the Head's skin follows the Body's own flare, a hair outside it, and slips under near the
// shoulders. The Body is cut off flat inside.
head.shapes=head.shapes.filter(s=>!(isNeck(s)&&s.at[1]<1.4)); head.shapes.unshift(...body.shapes.filter(s=>isNeck(s)&&s.at[1]>1.27&&s.at[1]<1.4).map(s=>({...s,size:[+(s.size[0]+.003).toFixed(4),s.size[1],+(s.size[2]+.005).toFixed(4)]})));
body.shapes.push({type:'box',at:[0,1.464,0],size:[.125,.12,.16],cut:true,blend:.003});

/* colour */
const FLESH='#8a3a40', DEEP='#2c0f13', LIP='#3f2529';
const inside=[...hollow(.0045,0).map(({cut,...s})=>s),...ridges.map(s=>({...s,r:.005}))];
const corners=T(GAPE.slice(0,3).map(([x,y,z,q])=>[x-.012,y,z-.004,q+.007]),M); // inner cheeks: dark like the lips, so the shut mouth closes on a dark line
const LIPLINE=[[0,1.399,.2735],[.025,1.4,.2655],[.0465,1.411,.234],[.0585,1.431,.19],[.0715,1.458,.15],[.089,1.493,.119],[.095,1.524,.111]];
head.paint=head.paint.filter(p=>p.color!=='#2a1f1e'); const spots=head.paint.findIndex(p=>p.layer==='Spots');
// The throat spot sits in the crease under the jaw and would stretch into a streak, so it goes a little lower.
for(const s of head.paint[spots].shapes) if(s.at&&Math.abs(s.at[0])<.01&&s.at[1]<1.4&&s.at[2]>.09) Object.assign(s,{at:[0,1.342,.088],r:.0165});
const at=s=>s.at||s.from||s.points[0], low=s=>at(s)[1]<1.375&&at(s)[1]>1.2&&Math.abs(at(s)[0])<.17;
head.paint[spots].shapes=[...head.paint[spots].shapes.filter(s=>!low(s)||at(s)[1]===1.342),...body.paint.find(p=>p.layer==='Spots').shapes.filter(low)];
const philPaint={color:'#2a1f1e',soft:.0033,shapes:phil.map(({cut,blend,...s})=>({...s,r:.0045}))};
head.paint.splice(spots,0,philPaint,{color:FLESH,layer:'Mouth',soft:.004,shapes:inside},{color:LIP,layer:'Mouth',soft:.006,shapes:[corners]},{color:'#a85a5c',layer:'Mouth',soft:.004,shapes:ridges.map(s=>({...s,r:.0034}))},{color:DEEP,layer:'Mouth',soft:.045,shapes:[ell([0,1.475,.072],[.06,.05,.028])]},
  {color:head.color,layer:'Mouth',soft:.003,shapes:[{...flews,points:flews.points.map(([x,y,z])=>[+(x+.0085).toFixed(4),+(y+.002).toFixed(4),z])}].map(({blend,...q})=>q)}, // fur on the outside of the upper lip
  {color:LIP,layer:'Mouth',soft:.004,shapes:[tube(curve(LIPLINE,4),curve(LIPLINE,4).map((_,i,a)=>i>a.length-5?.009:.0135),M)]});

/* tongue */
const TONGUE=[[.012,1.466,.1,.016],[.017,1.472,.13,.0165],[.0195,1.454,.17,.016],[.0185,1.433,.21,.014],[.0165,1.4195,.238,.012],[.0125,1.412,.256,.0095]];
const tongue={name:'Tongue',color:'#d9767f',blend:.009,smooth:4,detail:.0038,shapes:[T(TONGUE,M),T(TONGUE.map(([x,y,z,r])=>[0,y-.002,z,r*.92]),{blend:.012})],
  paint:[{color:'#b9525e',soft:.008,shapes:[tube(TONGUE.map(([x,y,z,r])=>[0,y+r+.001,z]),.003)]},{color:'#a5434e',soft:.05,shapes:[ell([0,1.47,.1],[.05,.03,.02])]}]};

/* teeth: a root point, a tip, a base radius; big cheek teeth also get two side points */
const tooth=(a,b,r,o=M)=>{ const m=a.map((v,i)=>v+(b[i]-v)*.55); return tube([a,m,b],[r,r*.74,r*.2],o); };
const cheek=([x,y,z],h,r,dir,[dy,dz])=>{ const t=[x*1.0,y+dir*h,z]; return [tooth([x,y,z],t,r),...[-1,1].map(s=>tooth([x,y+dy*s*r,z+dz*s*r],[x,y+dy*s*r*1.25+dir*h*.55,z+dz*s*r*1.25],r*.72))]; };
const IV='#f1e6cd', gum=(shapes)=>({color:'#c9a98a',soft:.006,shapes});
const lowerT=[tooth([.0355,1.408,.234],[.0405,1.4455,.2455],.0088),tooth([.0055,1.408,.265],[.0055,1.4205,.267],.0046),tooth([.0155,1.408,.262],[.016,1.4215,.264],.005),tooth([.0255,1.408,.2555],[.027,1.4235,.258],.0056),
  tooth([.0425,1.42,.21],[.0425,1.434,.211],.0052),...cheek([.0465,1.428,.193],.021,.0082,1,[-.4,.9]),...cheek([.0505,1.441,.169],.0265,.0102,1,[-.5,.85]),...cheek([.0535,1.459,.146],.026,.0102,1,[-.6,.8])];
const upperT=[tooth([.038,1.512,.283],[.0415,1.4765,.287],.0082),tooth([.0055,1.512,.3035],[.0055,1.4955,.304],.0046),tooth([.0155,1.512,.3015],[.016,1.4945,.302],.005),tooth([.0255,1.512,.296],[.0265,1.4935,.2965],.0056),
  tooth([.046,1.51,.26],[.047,1.493,.26],.0052),...cheek([.05,1.51,.238],.019,.0068,-1,[0,1]),...cheek([.0545,1.512,.211],.0245,.009,-1,[0,1]),...cheek([.058,1.514,.183],.018,.0078,-1,[0,1])];
for(const t of lowerT) t.points=t.points.map(([x,y,z])=>[+(x*.9).toFixed(4),+(y-.006).toFixed(4),+(z-.008).toFixed(4)]);
for(const t of upperT) t.points=t.points.map(([x,y,z])=>[+(x*.95).toFixed(4),+(y+.011).toFixed(4),z]);
const mk=(name,s)=>({name,color:IV,blend:.0015,smooth:1,detail:.0022,shapes:s,paint:[gum(s.map(q=>ball(q.points[0],Math.max(...q.r)*1.05,M)))]});
R.parts.splice(R.parts.indexOf(head)+1,0,tongue,mk('Upper teeth',upperT),mk('Lower teeth',lowerT));
R.name='Dalmatian adventurer'; const {format,version,...rest}=R; save(OUT,rest);
