// will: she decides herself how hot it is, by moving the Heat slider. No drawing in here, so the tests run it.
// The slider goes from 0 to 100, the melting wants a strength: 50 is .25, and every 18 further is twice as strong
export const strong=v=>.25*2**((v-50)/18), slide=s=>Math.min(100,Math.max(0,50+18*Math.log2(Math.max(.001,s)/.25)));
// How much the sun's own light goes along with the heat: 1 in the middle, half as bright on a mild day, half as bright again when it scorches
export const shine=v=>((50+(v-50)*.4)/50)**1.2;
// Wandering, she goes from mood to mood: keeps cool for a while, lets it get warm, or gives in and lets it scorch. She starts cool. After a rescue she starts hot, so the Dalmatian sees her melt again before he goes
export function createWill(seed=Date.now()){ let r=seed&0x7fffffff, goal=null, left=0, fast=0, moods=0; const rand=()=>{ r=(r*1103515245+12345)&0x7fffffff; return r/0x7fffffff; };
  const glide=(v,to,dt,quick)=>{ const want=Math.max(-50,Math.min(50,(to-v)*quick)); fast+=(want-fast)*Math.min(1,dt*6); return Math.min(100,Math.max(0,v+fast*dt)); };   // the slider starts and stops softly, like a hand would move it
  return {reset(){ goal=null; left=0; fast=0; moods=0; }, letGo(){ fast=0; },
    wander(v,dt,again=false){ if((left-=dt)<=0){ const q=rand(); goal=!moods?(again?62:14)+14*rand():goal<30||q<.3?(q<.62?38+27*rand():74+26*rand()):q<.62?2+20*rand():q<.85?38+27*rand():74+26*rand(); left=3.5+5*rand(); moods++; } return glide(v,goal,dt,1.6); },
    follow(v,strength,dt){ goal=null; left=0; return glide(v,slide(strength),dt,3); }}; }
