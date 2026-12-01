import realm from '../data/waterhead-public-realm.json';
type Point=readonly number[];
type Ground=(x:number,z:number)=>number;
// These four surveyed ways form the beach retaining edge, not the A591 car-park wall.
const ids=new Set([698103917,698103922,698103928,698103930]);
export const isWaterheadShoreWall=(id:number)=>ids.has(id);
export const SHORE_WALL_LIP=.095;
const path=realm.sidewalk.find(p=>p.id===121559793)!.points;
export function shoreWallSection(x:number,z:number,ground:Ground){
 let best=Infinity,px=x,pz=z;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
  const u=a[0]+dx*t,v=a[1]+dz*t,d=(x-u)**2+(z-v)**2;
  if(d<best){best=d;px=u;pz=v;}
 }
 const length=Math.sqrt(best),nx=length>1e-6?(x-px)/length: -1,nz=length>1e-6?(z-pz)/length:0;
 const at=(a:number,b:number)=>Math.max(.45,ground(a,b));
 const pavement=at(px,pz)+.16;
 const beach=at(x+nx*.65,z+nz*.65);
 const top=pavement+SHORE_WALL_LIP;
 return {top,base:Math.min(top-.12,beach-.12,at(x,z)-.12),pavement};
}
