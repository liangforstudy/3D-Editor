// Which copy of the app this is. COPY is empty in the live app. tools/make-copy.mjs writes a
// test version into a folder and fills in its name. Both share one web address, so they would
// share saved projects too: every storage name goes through key(), which keeps them apart.
export const COPY='maths';
export const TEST=COPY!=='';
export const key=n=>TEST?COPY+'-'+n:n;
// Big files a test version borrows from the live app, unless the live one doesn't have them yet
// or has different ones: make-copy.mjs brings those along and lists them in OWN.
export const OWN=["examples/bobcat.jpg","examples/bobcat.json","examples/firefighter-cat.jpg","examples/firefighter-cat.json","examples/hunched-cat.jpg","examples/hunched-cat.json","examples/index.json"];
export const asset=p=>TEST&&!OWN.includes(p)?'../'+p:p;
