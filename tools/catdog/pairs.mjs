// Who is on the page. PAIR=two-cats in front of node makes the second pair's files; without it, the Thin cat and the Dalmatian.
// How they are built; what they are called and can do is in stage/cast.js, and so are the names of the files (`models`).
// `left` stands on the -x side (the viewer's left). In the page's own code he is always called Cat and the other one Dog, whoever they are.
import {CATS,CATDOG} from '../examples/merge.mjs'; import {CAST} from './stage/cast.js';
export const WHO=process.env.PAIR||'cat-dalmatian';
const ALL={
 'cat-dalmatian':{left:{kind:'CAT',name:'Cat',mouth:[-34,0,0],twin:{neck:[0,0,3],head:[0,0,2]}},right:{kind:'DOG',name:'Dog',mouth:[-31,0,0],hangs:true,twin:{neck:[0,0,-6],head:[0,0,-4],'ear R':[-1,-23,-2],'ear tip R':[6,0,13]}},join:CATDOG,models:'dog'},
 // Medium sized cat has no jaw to move: `jaw` says where it would be, for finding his face. Heads: how low a face hangs doesn't matter here, the bones say what is head.
 'two-cats':{left:{kind:'THIN',name:'Thin',mouth:[-34,0,0],twin:{neck:[0,0,3],head:[0,0,2]}},right:{kind:'MEDIUM',name:'Medium',jaw:[0,-.1,.14],twin:{neck:[0,0,-5],head:[0,0,-4]}},join:CATS,models:'cats',byBone:true}};
if(!ALL[WHO]) throw Error('PAIR must be one of '+Object.keys(ALL)); const M=CAST.models[ALL[WHO].models]; export const PAIR={...ALL[WHO],dir:M.out[0],file:M.files}; export const OUT=new URL(`../../out/${PAIR.dir}/`,import.meta.url), SIDE={Cat:PAIR.left,Dog:PAIR.right};
