import {wallCollider} from '../game/buildingCollision';
import type {Ground} from './surfaceGround';
import {segmentDistance,type Point} from './parking';

// Traced from the owner's FBX top-elevation raster (524 x 196 px).
// Three excavated buildings only, not a reconstruction of the ancient fort.
// Scale calibrated against the approximately 20 m east-west granary length;
// orientation from RCHME 1998 north-up survey, centre from existing Galava POI.
// Survey-grade control points were not supplied: this placement is approximate.
export const ROMAN_FORT_CHUNK='-1_-2';
export const ROMAN_FORT_ANCHOR:Point=[-337,-540];
export const FORT_METRES_PER_PIXEL=20/140;
const tilt=8*Math.PI/180;
export function fortPoint(u:number,v:number):Point{
 const south=(u-262)*FORT_METRES_PER_PIXEL,east=(98-v)*FORT_METRES_PER_PIXEL;
 return [ROMAN_FORT_ANCHOR[0]+east*Math.cos(tilt)-south*Math.sin(tilt),
 ROMAN_FORT_ANCHOR[1]+south*Math.cos(tilt)+east*Math.sin(tilt)];
}
type Trace=[number,number,number,number,number,number]; // endpoints, width px, height m
const granaries:Trace[]=[
 [15,19,70,19,7,.53],[83,19,158,19,7,.53],
 [15,19,15,152,7,.49],[158,19,158,152,7,.48],
 [15,152,69,152,7,.48],[84,152,158,152,7,.48],
 [32,19,32,152,4,.31],[47,19,47,152,4,.31],[64,19,64,152,4,.32],
 [101,19,101,152,4,.32],[115,19,115,152,4,.32],[130,19,130,152,4,.32],[145,19,145,152,4,.30],
 [15,43,7,43,5,.35],[15,70,7,70,5,.35],[15,95,7,95,5,.35],[15,121,7,121,5,.35],
 [158,43,166,43,5,.35],[158,70,166,70,5,.35],[158,95,166,95,5,.35],[158,121,166,121,5,.35],
];
const headquarters:Trace[]=[
 [190,18,257,18,6,.56],[275,18,316,18,6,.54],
 [190,18,190,88,6,.52],[190,108,190,138,6,.43],[190,138,190,178,6,.43],
 [190,178,238,178,6,.50],[253,178,332,178,6,.50],
 [332,48,332,91,6,.54],[332,110,332,178,6,.54],
 [190,90,257,90,6,.48],[274,90,332,90,6,.48],
 [222,90,222,48,5,.43],[222,48,258,48,5,.43],[258,48,258,18,5,.43],
 [274,18,274,48,5,.43],[274,48,305,48,5,.43],[305,48,305,88,5,.43],
 [190,139,238,139,6,.50],[238,139,238,178,5,.43],
 [274,144,274,178,5,.40],[274,144,307,144,5,.43],[307,144,307,178,5,.43],
];
const residence:Trace[]=[
 [358,17,426,17,6,.52],[442,17,508,17,6,.50],
 [358,17,358,79,6,.48],[358,91,358,142,6,.48],[358,155,358,177,6,.48],
 [358,177,397,177,6,.48],[410,177,469,177,6,.48],
 [508,17,508,80,6,.48],[508,98,508,183,6,.45],[469,183,508,183,6,.45],
 [397,17,397,75,5,.43],[397,88,397,132,5,.43],
 [358,47,386,47,5,.41],[386,47,386,74,5,.41],
 [358,74,397,74,5,.41],[358,123,386,123,5,.41],
 [397,53,426,53,5,.40],[426,17,426,53,5,.40],
 [358,145,394,145,5,.43],[408,145,469,145,5,.43],
 [397,145,397,177,5,.42],[427,145,427,177,5,.42],[469,145,469,183,5,.42],
];
export const fortWalls=[...granaries,...headquarters,...residence].map(([u,v,x,y,w,h],id)=>({id,a:fortPoint(u,v),b:fortPoint(x,y),width:w*FORT_METRES_PER_PIXEL,height:h}));
export function fortWallSegments(ground:Ground){
 return fortWalls.flatMap(w=>{
  const n=Math.max(1,Math.ceil(Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])/2.5));
  return Array.from({length:n},(_,i)=>{
   const point=(t:number):Point=>[w.a[0]+(w.b[0]-w.a[0])*t,w.a[1]+(w.b[1]-w.a[1])*t];
   const a=point(i/n),b=point((i+1)/n);
   const ya=Math.max(.45,ground(...a))+w.height,yb=Math.max(.45,ground(...b))+w.height;
   return {...w,a,b,ya,yb,collider:wallCollider(a,b,w.width,ya,yb)};
  });
 });
}
export const fortWallAt=(x:number,z:number)=>fortWalls.some(w=>segmentDistance(x,z,w.a,w.b)<w.width/2+.22);
