// Approximate scenic game route, not a real cruise schedule. Coordinates in existing world metres.
export const CRUISE_CENTER=[-55,-190] as const;
export const CRUISE_RADII=[36,110] as const;
export const CRUISE_SPEED=3.8;
export type CruisePose={x:number;z:number;yaw:number};
const N=720;
function at(a:number):CruisePose{
 const [rx,rz]=CRUISE_RADII;
 return {x:CRUISE_CENTER[0]+rx*Math.cos(a),z:CRUISE_CENTER[1]+rz*Math.sin(a),yaw:Math.atan2(rx*Math.sin(a),-rz*Math.cos(a))};
}
const samples=Array.from({length:N+1},(_,i)=>at(i*Math.PI*2/N));
const distance=[0];for(let i=1;i<=N;i++)distance.push(distance[i-1]+Math.hypot(samples[i].x-samples[i-1].x,samples[i].z-samples[i-1].z));
export const CRUISE_LENGTH=distance[N];
export function cruisePose(metres:number):CruisePose{
 const d=((metres%CRUISE_LENGTH)+CRUISE_LENGTH)%CRUISE_LENGTH;
 let lo=0,hi=N;while(hi-lo>1){const mid=(lo+hi)>>1;if(distance[mid]<=d)lo=mid;else hi=mid;}
 return at((lo+(d-distance[lo])/(distance[hi]-distance[lo]))*Math.PI*2/N);
}
export function cruiseHullWet(p:CruisePose,wet:(x:number,z:number)=>boolean):boolean{
 for(const u of [-5,0,5])for(const v of [-24,-12,0,12,24]){
  if(!wet(p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),p.z-u*Math.sin(p.yaw)+v*Math.cos(p.yaw)))return false;
 }return true;
}
export function shorePoint(z:number,wet:(x:number,z:number)=>boolean):number|null{
 for(let x=105;x>=-30;x-=.5)if(wet(x,z))return x;
 return null;
}

// The ship's geometry and its walkable surfaces share the same local coordinates.
export type CruiseLocal={x:number;z:number};
export type CruiseMotion=CruisePose&{speed:number};
export type CruiseCommand={steer:number;throttle:number};
export const CRUISE_CAPTAIN={x:0,z:-4.65,y:6.99} as const;
export const CRUISE_PASSENGER={x:0,z:10,y:6.99} as const;
export function cruiseLocal(p:CruisePose,x:number,z:number):CruiseLocal{
 const dx=x-p.x,dz=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 return {x:dx*c-dz*s,z:dx*s+dz*c};
}
export function cruiseWorld(p:CruisePose,x:number,z:number):CruiseLocal{
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return {x:p.x+x*c+z*s,z:p.z-x*s+z*c};
}
// Usable exposed decks, conservatively inset from rails and hull edges.
export function cruiseDeck(x:number,z:number):number|undefined{
 const a=Math.abs(x);
 if(a<=1.98&&z>=-9.95&&z<=-6.05)return 8.81;
 if(a<=2.9&&z>=-14.2&&z<=13.55){
  if(a<2.35&&z>-10.4&&z<-5.6)return undefined;
  if(a<.94&&(Math.abs(z+1)<.95||Math.abs(z-4.4)<.95))return undefined;
  return 6.99;
 }
 if(a<=3.0&&z>=-16.9&&z<=16.9&&(a>=2.95||z<=-13.15||z>=12.7))return 4.68;
 if((z>=16.4&&z<=20.1&&a<=2.5-(z-16.4)*.32)||(z<=-16.4&&z>=-21&&a<=2.5-(-z-16.4)*.43))return 2.1;
 return undefined;
}
// Solid upper envelope is used only for airborne approach, not as a walkable deck.
export function cruiseTop(x:number,z:number):number|undefined{
 const a=Math.abs(x);
 if(a<=.75&&(Math.abs(z+1)<.75||Math.abs(z-4.4)<.75))return 9.70;
 if(a<=2.35&&z>=-10.3&&z<=-5.7)return 8.81;
 if(a<=3.30&&z>=-14.8&&z<=14.2)return 6.99;
 if(a<=3.45&&z>=-17.5&&z<=17.5)return 4.68;
 if(a<=3.1&&z>=-21&&z<=20.8)return 2.1;
 return undefined;
}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
export function stepCruiser(b:CruiseMotion,command:CruiseCommand,dt:number,wet:(x:number,z:number)=>boolean):CruiseMotion{
 dt=clamp(dt,0,.05);
 const target=clamp(command.throttle,-1,1)*(command.throttle<0?2:6);
 const speed=b.speed+clamp(target-b.speed,-1.5*dt,1.1*dt);
 const turn=clamp(command.steer,-1,1)*.23*dt*(.35+.65*Math.min(1,Math.abs(speed)/3));
 const yaw=b.yaw-turn;
 const angle=turn!==0&&cruiseHullWet({...b,yaw},wet)?yaw:b.yaw;
 if(Math.abs(speed)<.001)return {...b,yaw:angle,speed:0};
 const next={x:b.x-Math.sin(angle)*speed*dt,z:b.z-Math.cos(angle)*speed*dt,yaw:angle,speed};
 return cruiseHullWet(next,wet)?next:{...b,yaw:angle,speed:0};
}
