// Runs a maths build beside the page, so the page stays usable. See building.js.
import {build} from './maths.js';
onmessage=e=>{ try{ postMessage({parts:build(e.data,{onPart:(at,of)=>postMessage({at,of})})}); }catch(err){ postMessage({error:err.message||'The build went wrong.'}); } };
