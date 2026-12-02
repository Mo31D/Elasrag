import * as THREE from 'three';
import {ANIMALS,BIRD_FLIGHT,flightEnergy,feedAllowed,animalSteering,birdFlightTargets,birdYawRate,type BirdSpecies,type Species} from '../game/animalMotion';
import {sweepMove} from '../game/exploreControls';
import {createQuadruped} from './quadrupedModel';
export type BirdFlightPose='takeoff'|'powered'|'glide'|'landing';
export type BirdAttitude={bank:number;pitch:number;dt:number};
export type AnimalActor={root:THREE.Group;kind:Species;pose:(phase:number,speed:number,wet:boolean,air:boolean,feed:boolean,flight?:BirdFlightPose,attitude?:BirdAttitude)=>void};
export function sheepActor(variant=0):AnimalActor{
 const {root,pose}=createQuadruped('sheep',variant);
 return {root,kind:'sheep',pose:(t,s,wet,_air,feed,_flight,attitude)=>pose(t,s,wet,feed,attitude?.dt)};
}
type World={wet:(x:number,z:number)=>boolean;floor:(x:number,z:number)=>number;solid:(x:number,z:number,r:number)=>number;blocked:(x:number,z:number,y:number,r:number)=>boolean;ripple:(x:number,z:number,r:number)=>void};
const WATER_SURFACE=-.08;
const damp=(from:number,to:number,rate:number,dt:number)=>from+(to-from)*(1-Math.exp(-rate*dt));

export class AnimalPlayer{
 readonly p;
 x:number; z:number; y:number; yaw:number;
 speed=0; actualSpeed=0; energy:number; runway=0;
 air=false; launch=false; landing=false; feeding=false; wet=false;
 private elapsed=0; private rippleTime=0; private climbVelocity=0;
 private launchClock=0; private launchBlocked=0; private launchInWater=false; private flightClock=0;
 private yawRate=0; private bank=0; private pitch=0; private manualLanding=false; private rollout=0;
 private rest:THREE.Vector3; private restYaw:number;

 constructor(readonly actor:AnimalActor,private world:World){
  this.p=ANIMALS[actor.kind];
  const root=actor.root;
  this.rest=root.position.clone();this.restYaw=root.rotation.y;
  this.x=root.position.x;this.y=root.position.y;this.z=root.position.z;this.yaw=root.rotation.y;
  this.energy=this.p.energy;this.wet=world.wet(this.x,this.z);
  root.userData.animalControlled=true;
 }

 private birdKind():BirdSpecies|null{
  return this.actor.kind==='mallard'||this.actor.kind==='swan'?this.actor.kind:null;
 }

 private surface(x:number,z:number){
  return this.world.wet(x,z)?WATER_SURFACE:this.world.floor(x,z);
 }

 toggleFlight(){
  const kind=this.birdKind();
  if(!kind)return;
  if(this.air){
   if(this.landing&&this.energy>0){this.landing=false;this.manualLanding=false;return;}
   this.landing=true;this.manualLanding=true;this.launch=false;
   return;
  }
  if(this.launch){this.cancelLaunch();return;}
  if(this.energy<this.p.energy*.25)return;
  // The mallard pushes off after a couple of kicks. A heavier swan
  // accelerates on the surface before lift; the run is condensed for play.
  this.launch=true;this.feeding=false;this.landing=false;this.manualLanding=false;
  this.launchInWater=this.world.wet(this.x,this.z);
  this.launchClock=0;this.launchBlocked=0;this.flightClock=0;this.runway=0;
  this.rollout=0;this.yawRate=0;this.bank=0;this.pitch=0;
  if(this.launchInWater)this.world.ripple(this.x,this.z,this.p.radius*2.2);
  this.actor.pose(0,this.speed,this.launchInWater,false,false,'takeoff',{bank:0,pitch:0,dt:0});
 }

 private cancelLaunch(){
  this.launch=false;this.launchClock=0;this.launchBlocked=0;this.runway=0;
  this.speed=Math.min(this.speed,this.wet?this.p.swim:this.p.run);
 }

 toggleFeed(){
  if(!this.launch&&feedAllowed(this.actor.kind,this.wet,this.air,this.speed))this.feeding=!this.feeding;
 }

 update(dt:number,steer:number,throttle:number,cameraYaw:number,fast:boolean,vertical:number){
  const p=this.p,w=this.world,kind=this.birdKind(),f=kind?BIRD_FLIGHT[kind]:undefined;
  this.elapsed+=dt;
  this.wet=!this.air&&w.wet(this.x,this.z);
  const strength=Math.min(1,Math.hypot(steer,throttle));
  const rolling=this.launch&&!this.air, initialSurface=this.surface(this.x,this.z);
  let gliding=false,poseSpeed:number;
  let targets={speed:0,climb:0,power:0};

  if(this.air&&kind&&f){
   const clearance=Math.max(0,this.y-initialSurface);
   if(this.energy<=0){this.landing=true;this.launch=false;}
   if(this.launch&&(this.launchClock+=dt)>(kind==='swan'?1.38:.82))this.launch=false;
   const power=birdFlightTargets(kind,throttle,vertical,clearance,false).power;
   if(!this.manualLanding&&this.energy>0&&vertical>.15)this.landing=false;
   if(!this.launch&&clearance<f.flareHeight*.60&&(vertical<-.08||(vertical<=.05&&power<.08)))this.landing=true;
   gliding=!this.launch&&!this.landing&&power<=.08;

   this.yawRate=damp(this.yawRate,birdYawRate(kind,steer,this.speed,this.landing),f.turnResponse,dt);
   this.yaw+=this.yawRate*dt;
   this.bank=damp(this.bank,THREE.MathUtils.clamp(this.yawRate/f.yawRate,-1,1)*f.bank,5.5,dt);
   targets=birdFlightTargets(kind,throttle,vertical,clearance,this.landing);
   if(this.launch)targets={speed:p.fly*.73,climb:p.climb,power:1};

   this.speed=damp(this.speed,targets.speed,this.landing?3.3:throttle<-.08?3.0:1.8,dt);
   const look=Math.max(.45,this.speed*.45);
   const ahead=this.surface(this.x-Math.sin(this.yaw)*look,this.z-Math.cos(this.yaw)*look);
   // Avoid wedging the bird into a rising bank at neutral elevator;
   // deliberate descent and landing still follow pilot intent.
   const follow=!this.landing&&vertical>=-.05&&ahead>initialSurface+.25&&this.y<ahead+.65;
   this.climbVelocity=damp(this.climbVelocity,follow?Math.max(targets.climb,p.climb*.8):targets.climb,5.2,dt);
   this.y=Math.min(initialSurface+p.height,Math.max(initialSurface+.055,this.y+this.climbVelocity*dt));
  }else{
   if(rolling&&kind){
    this.launchClock+=dt;
    // A modest left/right correction is possible in the takeoff run.
    this.yaw-=steer*(kind==='swan'?.52:1.1)*dt;
    this.speed=damp(this.speed,p.takeoff,kind==='swan'?2.6:7.0,dt);
   }else{
    const motion=animalSteering(this.actor.kind,this.yaw,steer,throttle,cameraYaw,false,this.wet,dt);
    this.yaw=motion.yaw;
    if(strength>.08){this.feeding=false;this.rollout=0;}
    const pace=this.wet?p.swim:fast?p.run:p.walk;
    this.rollout*=Math.exp(-(this.wet?2.5:f?.groundBrake??5.5)*dt);
    this.speed=damp(this.speed,Math.max(motion.drive*pace,this.rollout),motion.drive<.1?12:5.5,dt);
   }
   this.y=initialSurface;
  }

  const ox=this.x,oz=this.z,dx=-Math.sin(this.yaw),dz=-Math.cos(this.yaw);
  const delta=this.speed*dt;
  const next=sweepMove(ox,oz,dx*delta,dz*delta,(x,z)=>{
   if(w.blocked(x,z,this.y,p.radius))return true;
   const surface=this.surface(x,z);
   if(!this.air)return surface>initialSurface+(rolling?.32:.65);
   return Math.max(surface,w.solid(x,z,p.radius))>this.y-.035;
  });
  this.x=next.x;this.z=next.z;
  const moved=Math.hypot(this.x-ox,this.z-oz);
  this.actualSpeed=dt>0?moved/dt:0;
  if(dt>0&&moved<delta*.12)this.speed*=Math.exp(-dt*8);
  const surface=this.surface(this.x,this.z);
  const wetNow=w.wet(this.x,this.z);
  if(rolling&&kind&&f){
   this.runway+=moved;
   this.launchBlocked=moved<delta*.20?this.launchBlocked+dt:0;
   const minRun=p.runway*(this.launchInWater?1:.74);
   const check=Math.max(.5,this.speed*.28);
   const clear=!w.blocked(this.x+dx*check,this.z+dz*check,surface+.20,p.radius)
    &&this.surface(this.x+dx*check,this.z+dz*check)<=surface+.25;
   if(this.launchBlocked>.26||this.launchClock>3.5)this.cancelLaunch();
   else if(this.launchClock>=f.roll&&this.runway>=minRun&&clear){
    this.air=true;this.launchClock=0;this.flightClock=0;
    this.y=surface+.075;this.climbVelocity=p.climb*.48;
    if(wetNow)w.ripple(this.x,this.z,p.radius*2.7);
   }
  }

  if(this.air){
   const roof=w.solid(this.x,this.z,p.radius);
   if(this.landing&&this.y<=surface+.12&&roof<surface+.05){
    this.air=false;this.landing=false;this.launch=false;this.manualLanding=false;
    this.climbVelocity=0;this.y=surface;
    this.rollout=Math.min(this.actualSpeed,wetNow?p.swim*2.15:p.run*1.25);
    if(wetNow)w.ripple(this.x,this.z,p.radius*2.8);
   }else if(roof>=surface+.05&&this.landing&&this.y<roof+.21){
    this.y=roof+.21;
   }
  }else this.y=surface;

  const effort=this.launch?1:this.landing?.31:gliding?.32:.45+.55*targets.power;
  this.energy=flightEnergy(this.energy,this.air?dt*effort:dt,this.air,p.energy);
  this.wet=!this.air&&wetNow;
  this.actor.root.visible=true;
  this.actor.root.position.set(this.x,this.y,this.z);
  this.actor.root.rotation.set(0,this.yaw,0);
  const pose:BirdFlightPose|undefined=this.launch?'takeoff':this.air?(this.landing?'landing':gliding?'glide':'powered'):undefined;
  if(this.air)this.flightClock+=dt;
  poseSpeed=this.air?this.speed:this.actualSpeed;
  const desiredPitch=this.air?(this.landing?.21:THREE.MathUtils.clamp(this.climbVelocity/Math.max(1,this.speed),-.28,.34)):this.launch?.08:0;
  this.pitch=damp(this.pitch,desiredPitch,6,dt);
  this.actor.pose(this.air?this.flightClock:this.launch?this.launchClock:this.elapsed,poseSpeed,this.wet,this.air,this.feeding,pose,{bank:this.air?this.bank:0,pitch:this.pitch,dt});
  this.rippleTime+=dt;
  if(this.wet&&moved>.001&&this.rippleTime>(this.launch?.13:.33)){
   this.rippleTime=0;
   w.ripple(this.x-dx*p.radius*.72,this.z-dz*p.radius*.72,p.radius*(this.launch?2.6:1.7));
  }
 }

 release(){
  const a=this.actor;
  a.root.userData.animalControlled=false;
  a.root.position.copy(this.rest);
  a.root.rotation.set(0,this.restYaw,0);
  a.pose(0,0,this.world.wet(this.rest.x,this.rest.z),false,false);
 }
}
