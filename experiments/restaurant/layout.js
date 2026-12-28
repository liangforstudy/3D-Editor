// Where everything stands, and the colours everyone shares. Metres, y up, floor at y = 0.
// The main table is at the middle. The two sit on its far side and look towards +z, at the camera.
const deg=Math.PI/180;
// a: how far round the table from straight behind it. A chair's own front is +z.
const seat=(a,d)=>({x:Math.sin(a*deg)*d,z:-Math.cos(a*deg)*d,turn:-a*deg});
export const TABLE={r:.8,top:.74,cloth:.746};            // cloth: the height things on the table stand at
export const CHAIR={seat:.45,width:.48,depth:.46,back:1.08};
export const DOG=seat(-30,1.12), CAT=seat(30,1.1);       // the cat is on the dog's own left (+x)
export const CAT_LOW={...seat(30,1.32),turn:-17*deg};    // further back and turned to the camera: in his low poses his head hides his back
export const SPARE=[seat(105,1.3),seat(-105,1.3)];       // empty chairs at the main table
export const ROOM={x0:-5.6,x1:5.2,z0:-8.2,z1:4.6,h:3.5};
export const COLOUR={cloth:'#a3262b',clothDark:'#6f1519',skirt:'#d9d0cb',seatRed:'#8f1f2a',wood:'#2c1a17',woodLight:'#4a2c24',brass:'#b98a3c',floorDark:'#1b1a1c',floorLight:'#cfc9c4',wall:'#3a2f2d',lantern:'#d8361f',lanternGlow:'#ff9a45',lattice:'#8fa3c4',curtain:'#8c1420'};
