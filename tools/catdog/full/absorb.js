// 1 head (the user's idea, 2026-12-29): one absorbs the other. A tug of war decides; which of the two takes is played is picked at random by the page.
// W is the winner, L the loser: the same acting whoever wins. Tracks as in SC (../../squish/film.mjs) and BODY (scene.js), in seconds.
// Three pieces, put together in page.html (`absorb`): TUG here; then the Mix slider's own scene takes over and its line runs to the winner's end (the user: "use the mix slider to absorb cleanly"),
// and while it slides down the arm the two matching heads slide together; then ALONE here.
const ABSORB=w=>{ const cat=(a,b)=>w?{C:b,D:a}:{C:a,D:b};
 // 0 they step together and become one body, as always   4.6 side eyes   5.2 tug of war: L, W, L nearly has it, then W   10.2 worn out, and they stand as in Mix
 const W={out:[[0,0]],lean:[[0,0],[1.2,1],[2.2,8],[4.4,7],[9.9,6],[11.2,9]],look:[[0,0],[1,12],[2,4],[4.3,3],[4.7,24],[5.2,18],[9.9,8],[10.4,20],[11.2,3]],nod:[[0,0],[1.2,4],[2,-4],[3.6,4],[4.7,4],[9.9,2],[10.5,8],[11.2,2]],shut:[[0,1],[1.6,.8],[2.2,.5],[3.2,.9],[4.6,1],[10,.8],[11.2,1]],ear:[[1.2,0],[1.9,.5],[3.6,.2],[9.9,.1],[11.2,0]],eye:[[1.2,0],[1.8,.4],[3.4,0],[4.7,-.5],[5.2,-.4],[10.2,-.3],[11.2,0]],brow:[[1.2,0],[1.9,.5],[4,0],[4.7,-.6],[10.2,-.3],[11.2,0]]};
 const L={out:[[0,0]],lean:[[0,0],[1.2,1],[2.2,8],[4.4,7],[9.9,6],[11.2,9]],look:[[0,0],[1,12],[2,6],[4.4,4],[4.8,24],[5.2,18],[9.9,0],[10.45,22],[11.2,3]],nod:[[0,0],[1.2,4],[2,-3],[3.6,3],[4.7,4],[9.9,0],[10.3,16],[11.2,2]],shut:[[0,1],[1.6,.7],[2.2,.4],[3.2,.8],[4.6,1],[9.8,.6],[10.4,.3],[11.2,.8]],ear:[[1.2,0],[1.9,.5],[3.6,.2],[9.9,.4],[10.3,.8],[11.2,0]],eye:[[1.2,0],[1.8,.4],[3.4,0],[4.8,-.5],[5.2,-.4],[9.9,.2],[10.35,.9],[11.2,0]],brow:[[1.2,0],[1.9,.5],[4,0],[4.7,-.6],[9.9,.2],[10.35,.9],[11.2,0]]};
 const pullW=[[6.05,0],[6.3,.95],[6.95,.85],[7.2,0],[7.9,.0],[8.15,.35],[8.75,.3],[8.95,.3],[9.2,1.15],[9.8,1.1],[10.15,0]], pullL=[[5.2,0],[5.45,.9],[5.95,.8],[6.2,0],[7.15,0],[7.4,1.1],[8.75,1.15],[9.05,.3],[9.4,.15],[9.8,0]], label=(w?'1 head: the Dalmatian wins':'1 head: the cat wins');
 const o=[[0,'hang'],[1.3,'half'],[2.6,'hang'],[10.3,'slump'],[10.8,'hang']], i=[[0,'hang'],[1.4,'droop']];
 const tug={face:{d:11.2,label,tau:[[0,0],[.35,.1],[1.3,1.95],[2,2.9],[2.6,5]],pull:[[0,0]],duel:cat(pullW,pullL),...cat(W,L)},
  spring:{tau:[[2.6,5],[3.3,8.6],[3.6,8.9],[3.8,9.5],[11.2,9.5]],press:[[2.4,0],[3.3,.9],[3.6,.9],[3.61,0]],shud:[3.2,3.61]},
  body:{far:[[0,.25],[.6,.17],[1.3,0]],...cat({o,i,bow:[[0,0],[1.2,1],[1.9,-3],[3.4,4],[4.6,0],[10,0],[10.5,5],[11.2,0]],dip:[[0,0],[1.2,0],[2,.02],[3.4,.05],[3.95,-.004],[4.4,.01],[10,.02],[10.5,.03],[11.2,0]],lift:[[0,.3],[1.6,.7],[4.5,.3],[11.2,.2]],swing:[[0,.2],[1.6,.3],[4.6,.05],[11.2,.14]]},{o,i,lift:[[0,.3],[1.6,.5],[4.5,.3],[11.2,.4]],swing:[[0,.2],[1.6,.2],[4.6,.05],[11.2,.4]]})}};
 // 0 as Mix left him   .7 he looks down at his body and feels it   2.9 he looks at us, confused
 const face={out:[[0,0]],lean:[[0,0],[2.7,0],[3.2,-13],[5.1,-13]],look:[[0,0]],nod:[[0,0],[.35,0],[.85,27],[2.3,29],[2.7,20],[3.1,-1],[5.1,1]],shut:[[0,1],[3,1],[3.3,.75],[5.1,.8]],ear:[[0,0],[2.9,.1],[3.2,.7],[5.1,.6]],eye:[[0,0],[.4,.1],[2.9,0],[3.2,.7],[5.1,.5]],brow:[[0,0],[.8,.2],[3.2,.9],[5.1,.9]]}, one=x=>[[0,x]];
 const arms=[[0,'stand'],[.5,'feel'],[2.6,'hang'],[3.1,'shrug'],[4.7,'hang']], body={o:arms,i:arms.map(([t,p],k)=>[k?t+.06:0,p]),bow:[[0,0],[.35,0],[.9,7],[2.4,8],[3.1,-1],[5.1,0]],dip:[[0,0],[1,.015],[2.7,.005],[5.1,0]],lift:[[0,.2],[1.2,.3],[5.1,.3]],swing:[[0,.14],[5.1,.2]]};
 // ab: he is by himself. own: his own belly comes back, as in Mix everybody has the cat's
 const alone={face:{d:5.1,label:label+', alone',tau:one(9.5),pull:one(0),...cat(face,face),ab:{w,edge:one(.5),heads:one(1),solo:one(1),own:[[.1,0],[.9,1]],small:one(1),all:-1}},spring:{tau:one(9.5),press:one(0),shud:[9,9]},body:{far:one(0),...cat(body,body)}};
 return {tug,alone}; };
const REWIND=2; // pulled apart again: the tug of war backwards and faster
