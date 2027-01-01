// The fur off, and the model in other colours, to see dents and impossible arms (the user's plan, 2027-01-01). colour: 0 his own, 1 every body part its own, 2 plain clay, where dents show best.
export const LOOK=({PARTS,BONES,partOf})=>{
 const PAINT={hips:'#d9a441',chest:'#4f9bd9',neck:'#e07b39',head:'#b9c2c9',armL:'#d6443c',foreL:'#f2a0a0',handL:'#8e2a3b',legL:'#3fa35b',shinL:'#a6dd8a',hockL:'#1f6b4a',toesL:'#d8e667',armR:'#7d55c7',foreR:'#c6aef2',handR:'#44268a',legR:'#1f9a9a',shinR:'#8fe0dc',hockR:'#135a66',toesR:'#4de0b0',tail1:'#e85fa8',tail2:'#f7bcd9'}, lin=h=>[1,3,5].map(i=>{ const c=parseInt(h.slice(i,i+2),16)/255; return (c<=.04045?c/12.92:((c+.055)/1.055)**2.4).toFixed(4); });
 const uniforms={uBare:{value:0},uColour:{value:0}};
 return {uniforms,PAINT,
  vertex:READ=>'attribute vec4 skinIndex,skinWeight; varying vec3 vPart; varying float vFur; const int PARTOF['+BONES.length+']=int['+BONES.length+']('+BONES.map(b=>PARTS.indexOf(partOf(b))).join()+'); const vec3 PAINTS['+PARTS.length+']=vec3['+PARTS.length+']('+PARTS.map(p=>'vec3('+lin(PAINT[p]).join()+')').join()+');\n'+READ.replace('aInk=ink; }','aInk=ink; vFur=kind>3.5&&kind<5.5?1.:0.; int top=0; for(int i=1;i<4;i++) if(skinWeight[i]>skinWeight[top]) top=i; vPart=PAINTS[PARTOF[int(skinIndex[top]+.5)]]; }'),
  /* the shadow is thrown by a rough version of him: a little further in, or it lies in spots on his own skin where that has changed its shape */ shade:'-aNo*.008',
  head:'varying vec3 vPart; varying float vFur; uniform float uBare,uColour; ', discard:' if(uBare>.5&&vFur>.01) discard;',
  paint:'if(uColour>1.5) diffuseColor.rgb=vec3(.42,.36,.31); else if(uColour>.5) diffuseColor.rgb=vPart;\n'}; };
