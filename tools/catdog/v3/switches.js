
/* ---------- what is new in v3: the switches (the user, 2027-01-02). This page has words: it is for comparing ---------- */
const anew=()=>{ for(const c of chars){ any.untrim(c); c.trimKey=''; c.was=c.full=null; } draw(0); };
{ const box=$('v3'), set={body:1,fur:1,colour:0}, KEY3='merge-playground-v3-look'; try{ const k=JSON.parse(localStorage.getItem(KEY3)||'{}'); for(const q in set) if(Number.isInteger(k[q])&&k[q]>=0&&k[q]<3) set[q]=k[q]; }catch{}
 const apply=()=>{ shared.how.on=!!set.body; look.uniforms.uBare.value=set.fur?0:1; look.uniforms.uColour.value=set.colour; for(const b of box.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed',set[b.dataset.k]===+b.dataset.v); try{ localStorage.setItem(KEY3,JSON.stringify(set)); }catch{} if(ready) anew(); };
 box.addEventListener('click',e=>{ const b=e.target.closest('[data-k]'); if(b){ set[b.dataset.k]=+b.dataset.v; apply(); } const s=e.target.closest('[data-show]'); if(s) present(+s.dataset.show); });
 const open=x=>{ box.hidden=!x; $('v3-open').setAttribute('aria-expanded',!!x); }; $('v3-open').onclick=()=>open(box.hidden);
 /* the two merges this page is about, ready made. Whoever was in the room goes back to the drawer first, or he would stand in the way */
 const present=async(over,sure)=>{ if(!sure&&creations().some(c=>!packOf(c).every(k=>k.model3))&&await ask('Clear the room?','Your creations will be taken apart.',[['Cancel'],['Clear','danger']])!==1) return; for(const c of chars) c.model3=false; PLAY.heads(9); PLAY.stand(over?[{x:0,kind:0},{x:0,over:0,kind:1}]:[{x:-.5,kind:0},{x:.5,kind:1}]); for(const j of joins){ slide(j,50); any.update(0); slide(j,50); } Object.assign(view,{az:0,el:.12,di:6.4,x:$('stage').classList.contains('short')&&!box.hidden?.9:0,y:!$('stage').classList.contains('short')&&!box.hidden?1.35:.85,z:0}); for(const c of chars.slice(0,2)) c.model3=true; drawer.to=0; picked=null; sliders(); anew(); };
 globalThis.V3={set:(k,v)=>{ set[k]=v; apply(); },present,open}; apply(); }
