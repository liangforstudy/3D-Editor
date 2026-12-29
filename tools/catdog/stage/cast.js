// Who there is, who can do what with whom, and what the words say. The only place for that: the opening (open/open.html), the merged page (page.html) and the scripts that build them all ask this list (step 1 of plans/one-room.md on main).
// page.mjs puts it into both pages. How a body is made and fitted stays with the scripts that build it: pairs.mjs, full/whole.mjs, ../examples/merge.mjs.
export const CAST=(()=>{
 // ---------- the characters, in the order the arrows go through ----------
 // name: on the turntables and in the pickers. short: after "50% towards". called: "You absorbed ...!" (the user: just "cat"). second: marks of his own for the second one of two on the turntables; without it both look the same
 const who={
  thin:{name:'Thin cat',short:'Thin cat',called:'cat',second:'thin2'},
  dalmatian:{name:'Dalmatian',short:'Dalmatian',called:'dog'},
  medium:{name:'Medium sized cat',short:'Medium',called:'cat'}};
 // ---------- the merged models that Mix shows: two characters, half of each on either side of a line ----------
 // ends: who the line belongs to at 100 and at -100. In the code of Mix and the merge the first is always Cat, on the viewer's left, and the other one Dog.
 // files: their names start with it. out: the folders in out/ that they and the busts are built in. set: what it says at -100, 0 and 100.
 // line: the slider's two colours, -100 first. cut, top: the colour inside the cut, below and at the head. spots, furry: what the soft divide does. lift, when: how arms and legs swing, for each pose (../README.md, "How it works")
 const models={
  dog:{ends:['thin','dalmatian'],files:'cat-dog',out:['catdog','squish'],title:'Cat and dog',set:['Two dogs','Cat and dog','Two cats'],line:['#f3f1ec','#d9a93a'],cut:['#94702b','#b9b4ae'],top:['#263731','#b9b4ae'],spots:true,lift:[0,.06,.2],when:[[.06,.38,1],[.07,.36,1],[.12,.48,1.5]]},
  cats:{ends:['thin','medium'],files:'two-cats',out:['twocats','squish-cats'],title:'Two cats',set:['Two Mediums','Thin and Medium','Two Thins'],line:['#cf7f22','#2f5a4d'],cut:['#94702b','#94702b'],top:['#263731','#94702b'],furry:true,lift:[0,.03,.05],when:[[.06,.38,1],[.07,.36,1],[.12,.48,1.5]]}};
 // ---------- the pairs that can merge. Who isn't here together is "Not ready yet" ----------
 // who: in the order above. id: the page they open, app.html#id. models: whose models that page uses, if not its own; only one page of the same models is kept in memory.
 // film: they have a full body merge, in <film>-full.json; without it the merged page just opens. one: 1 head works. mix: where the line starts; the same one twice is an end of it (the user, 2026-12-28)
 const pairs=[
  {who:['thin','dalmatian'],id:'dog',film:'cat-dog',one:true},
  {who:['thin','medium'],id:'cats'},
  {who:['dalmatian','dalmatian'],id:'dog',mix:-100},
  {who:['thin','thin'],id:'thins',models:'dog',film:'two-thins',mix:100,title:'Two cats'},
  {who:['medium','medium'],id:'cats',mix:-100}];
 // ---------- what can be asked ----------
 const order=Object.keys(who), ids=[...new Set(pairs.map(p=>p.id))], first=id=>pairs.find(p=>p.id===id), family=id=>first(id)?.models||id, is=(p,a,b)=>p.who[0]===a&&p.who[1]===b;
 return {who,order,models,pairs,ids,family,
  sorted:l=>[...l].sort((a,b)=>order.indexOf(a)-order.indexOf(b)),
  // the pair these two make, a on the left. swap: they stand the other way round. null: they can't merge yet
  pair:(a,b)=>{ const p=pairs.find(p=>is(p,a,b)); if(p) return {...p,swap:false}; const q=pairs.find(p=>is(p,b,a)); return q?{...q,swap:true}:null; },
  // the models that have these two at the ends of the line. null: the same one twice, or not made yet
  mix:([a,b])=>a===b?null:Object.keys(models).find(k=>models[k].ends.includes(a)&&models[k].ends.includes(b))||null,
  // everything a merged page has to know about its pair
  page:id=>{ const p=first(id), m=models[family(id)]; return {...m,title:p.title||m.title,film:p.film||null}; },
  // who comes out when they are pulled apart with the line at v (the user, 2026-12-28): from 50% on that character twice, in between one of each. Rounded as the number beside the slider is
  apart:(id,v)=>{ const [a,b]=models[family(id)].ends; return Math.round(Math.abs(v))<50?[a,b]:v>0?[a,a]:[b,b]; },
  // which take is played: 0, 1, 2 are the 1st, 3rd and 10th time. From 3 on it is 1 head, and the winner is 0 (the first of the two) or 1
  take:w=>3+w, winner:n=>n>2?n-3:null,
  // every look on a turntable, and the look of the one on side i when `other` is on the left
  looks:order.flatMap(k=>who[k].second?[k,who[k].second]:[k]), look:(k,i,other)=>i===1&&k===other&&who[k].second||k};
})();
