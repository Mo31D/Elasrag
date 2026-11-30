import {boatFits,type BoatMotion} from './waterNavigation';
export type Phase='preparing'|'takeoff'|'airborne'|'reeling'|'turning'|'returning'|'recovering'|'completed';
export type Plan={origin:BoatMotion;yaw:number;distance:number};
export type Flight={phase:Phase;distance:number;target:number;speed:number;time:number;blocked:number;swing:number;velocity:number;extension:number;interrupted:boolean;frozenYaw?:number};
export const phaseLabel:Record<Phase,string>={preparing:'Preparing harness',takeoff:'Taking off',airborne:'Parasailing',reeling:'Reeling in',turning:'Turning for the pier',returning:'Returning to pier',recovering:'Recovering',completed:'Experience complete'};
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const smooth=(x:number)=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const approach=(a:number,b:number,d:number)=>a+clamp(b-a,-d,d);
export function boatPose(p:Plan,s:Flight):BoatMotion{
 const turn=s.phase==='turning'?smooth(s.time/5):s.phase==='returning'||(s.phase==='completed'&&!s.interrupted)?1:0;
 return {x:p.origin.x-Math.sin(p.yaw)*s.distance,z:p.origin.z-Math.cos(p.yaw)*s.distance,yaw:s.frozenYaw??(p.yaw+Math.PI*turn),speed:s.speed};
}
export function planFlight(origin:BoatMotion,wet:(x:number,z:number)=>boolean):Plan|null{
 for(const distance of [160,125,95])for(const yaw of [Math.PI/2,Math.PI*.39,Math.PI*.61,Math.PI*.28,Math.PI*.72]){
  let good=true;
  for(let d=0;d<=distance&&good;d++){
   const x=origin.x-Math.sin(yaw)*d,z=origin.z-Math.cos(yaw)*d;
   good=boatFits(x,z,yaw,wet,'motorboat')&&boatFits(x,z,yaw+Math.PI,wet,'motorboat');
   if(good&&d>=25&&d<=distance-15)for(const lateral of [-8,8])if(!wet(x+Math.cos(yaw)*lateral,z-Math.sin(yaw)*lateral)){good=false;break;}
  }
  const x=origin.x-Math.sin(yaw)*distance,z=origin.z-Math.cos(yaw)*distance;
  for(let i=0;i<=12&&good;i++)good=boatFits(x,z,yaw+i*Math.PI/12,wet,'motorboat');
  if(good)return {origin:{...origin},yaw,distance};
 }
 return null;
}
export function createFlight(p:Plan):Flight{return {phase:'preparing',distance:0,target:p.distance,speed:0,time:0,blocked:0,swing:0,velocity:0,extension:0,interrupted:false};}
export function requestReturn(s:Flight):Flight{
 if(s.phase==='preparing')return {...s,target:Math.min(s.target,45)};
 if(s.phase==='takeoff'||s.phase==='airborne')return {...s,target:Math.min(s.target,s.distance+42)};
 return s;
}
export function stepFlight(p:Plan,previous:Flight,dt:number,steer:number,wet:(x:number,z:number)=>boolean):Flight{
 let s={...previous};dt=clamp(dt,0,.05);steer=clamp(steer,-1,1);if(s.phase==='completed')return s;
 s.time+=dt;const go=(phase:Phase)=>{s.phase=phase;s.time=0};
 if(s.phase==='preparing'){if(s.time>=2)go('takeoff');return s;}
 if(s.phase==='recovering'){
  s.speed=0;s.extension=approach(s.extension,0,dt*.27);s.swing=approach(s.swing,0,dt*2);s.velocity=0;
  if(s.extension<=.001&&s.time>=1)go('completed');return s;
 }
 if(s.phase==='turning'){s.speed=0;if(s.time>=5)go('returning');}
 else if(s.phase==='returning'){
  s.speed=approach(s.speed,Math.min(6,Math.sqrt(4*s.distance)),dt*2);
  s.distance=Math.max(0,s.distance-s.speed*dt);
  if(s.distance<=.025){s.distance=0;s.speed=0;go('completed');}
 }else{
  const remaining=Math.max(0,s.target-s.distance);
  s.speed=approach(s.speed,Math.min(7.5,Math.sqrt(4*remaining)),dt*1.7);
  s.distance=Math.min(s.target,s.distance+s.speed*dt);
  const deploy=smooth((s.distance-9)/32)*smooth((s.target-s.distance)/36);
  s.extension=Math.min(deploy,clamp((s.distance-4)/31,0,1));
  if(s.target-s.distance<=36&&s.phase!=='reeling')go('reeling');
  else if(s.phase==='takeoff'&&s.extension>.88)go('airborne');
  if(s.target-s.distance<=.025){s.distance=s.target;s.speed=0;s.extension=0;s.swing=0;s.velocity=0;go('turning');}
 }
 const goal=steer*6*s.extension;
 s.velocity+=(goal-s.swing)*dt*3.8-s.velocity*dt*2.7;
 s.swing=clamp(s.swing+s.velocity*dt,-7*s.extension,7*s.extension);
 const b=boatPose(p,s);
 if(!boatFits(b.x,b.z,b.yaw,wet,'motorboat')){
  s={...previous,speed:0,blocked:previous.blocked+dt};
  if(s.blocked>5){s.interrupted=true;s.frozenYaw=boatPose(p,previous).yaw;s.phase='recovering';s.time=0;}
 }else{s.blocked=0;}
 return s;
}
export function passengerPose(b:BoatMotion,s:Flight){
 const e=s.extension,back=2.18+29.4*e,side=s.swing,sy=Math.sin(b.yaw),cy=Math.cos(b.yaw);
 return {x:b.x+sy*back+cy*side,y:.64+29*e,z:b.z+cy*back-sy*side,roll:-side*.045};
}
