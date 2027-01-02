// The softness slider of the cat and dog page, "Divide" (the user, 2027-01-02: "bring over the softness slider as well"). 0: a clean line. 1: fingers like clay, a fade, the Dalmatian's spots getting smaller into the cat, and the cat's tufts thinning out over the dog in the colour of the skin they grow from. The sums are those of ../soft.mjs.
// It works on every line between a Thin cat and a Dalmatian: where they are joined, also one on top of the other, and the one that goes over him with the second slider. Each has the colour of his place on the other one (`mixC`, by twins.mjs). Heads and necks stay unmixed, as there.
export const SOFTEN=({SOFT})=>{ const uSoft={value:0}, TO=1.6; // one of the line's own units is so many metres less
 return {uSoft,
  vertex:`attribute vec3 mixP; attribute vec4 mixC; uniform float aOther,uSoft; varying vec3 vBody,vTwin; varying float vTwinInk; flat varying float vReach;\n`,
  // tufts reach over the line, each one as far as chance has it
  at:` vBody=.5*(position+mixP); vTwin=mixC.rgb; vTwinInk=mixC.a*255.; { vec3 q=fract(floor(mixP/.022)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); vReach=kind>3.5&&kind<5.5&&(aOther>0.||aRole==1||aRole==2)?uSoft*.1*fract((q.x+q.y)*q.z)*clamp((1.46-position.y)/.06,0.,1.)*clamp((position.y-.7)/.1,0.,1.):0.; }`,
  head:SOFT+`varying vec3 vBody,vTwin; varying float vTwinInk; flat varying float vReach; uniform float aOther,aDog,aFaceK,aSpots; uniform int aRole; `,
  // past the line: the joins', or the one of the slider
  past:'aLine>.0006+vReach', gone:` if(vMix<-.012-vReach*${TO}) discard;`,
  paint:`if(uSoft>.001&&(aOther>0.||aRole==1||aRole==2)){ float x=min(aOther>0.?-aLine+(1.-aOther)*.4:9.,aRole==1||aRole==2?vMix/${TO}:9.); if(x<.34){ float d=aDog>.5?x:-x; vec3 q=vBody; q.y+=.035; /* fades out below the heads */ float t=softLine(d,q,uSoft,.0008); vec3 o=vTwin; if(vTwinInk>.5){ float e=(vTwinInk-128.)/5000., w=max(fwidth(e),.0004); o=mix(o,vec3(.012,.011,.012),smoothstep(-w,w,e)); } vec3 cat=aDog>.5?o:diffuseColor.rgb, dog=aDog>.5?diffuseColor.rgb:o; diffuseColor.rgb=blendSkin(cat,dog,t,uSoft); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.018,.018),aSpots*strays(d,q,uSoft)*(1.-t)); } }\n`,
  uniforms:()=>({aOther:{value:0},aDog:{value:0},aSpots:{value:0}}), spare:()=>uSoft.value>0?.13:.03}; };
