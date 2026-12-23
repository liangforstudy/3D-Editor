// Which copy of the app this is. COPY is empty in the live app. tools/make-copy.mjs writes a
// test version into a folder and fills in its name. Both share one web address, so they would
// share saved projects too: every storage name goes through key(), which keeps them apart.
export const COPY='recording';
export const TEST=COPY!=='';
export const key=n=>TEST?COPY+'-'+n:n;
// Big files a test version borrows from the live app instead of having its own.
export const asset=p=>TEST?'../'+p:p;
