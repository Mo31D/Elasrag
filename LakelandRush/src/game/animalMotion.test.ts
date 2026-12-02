import test from 'node:test';import assert from 'node:assert/strict';import {ANIMALS,canTakeOff,flightEnergy,feedAllowed,turnTowards} from './animalMotion';
test('species takeoff and feeding rules',()=>{assert.equal(canTakeOff('sheep',100,100),false);assert.equal(canTakeOff('dog',100,100),false);assert.equal(canTakeOff('swan',2,65),false);assert.equal(canTakeOff('swan',ANIMALS.swan.runway,65),true);assert.equal(canTakeOff('mallard',2,42),true);assert.equal(canTakeOff('mallard',2,0),false);assert.equal(flightEnergy(1,2,true,42),0);assert.equal(flightEnergy(40,3,false,42),42);assert.equal(feedAllowed('sheep',true,false,0),false);assert.equal(feedAllowed('mallard',true,false,0),true);assert.equal(feedAllowed('swan',false,true,0),false);assert.ok(turnTowards(0,Math.PI,1,.1)<=.1);assert.ok(ANIMALS.swan.mass>ANIMALS.mallard.mass);});

import {birdFlightTargets,flightDemand} from './animalMotion';
test('flight power follows deliberate input and is zero when controls are released',()=>{assert.equal(flightDemand(0,0),0);assert.equal(flightDemand(.25,0),.25);assert.ok(flightDemand(0,1)>0);assert.equal(flightDemand(3,0),1);assert.equal(flightDemand(-1,-1),0);});

import * as THREE from 'three';
import {AnimalPlayer,type BirdFlightPose} from '../engine/animalPlayer';
const DT=1/60;
function birdSetup(kind:'mallard'|'swan',wet:(x:number,z:number)=>boolean=()=>false,blocked:(x:number,z:number,y:number,r:number)=>boolean=()=>false){
 const root=new THREE.Group();
 root.position.y=wet(0,0)?-.08:0;
 const poses:{flight:BirdFlightPose|undefined;wet:boolean;air:boolean;bank:number}[]=[];
 const ripples:{x:number;z:number}[]=[];
 const bird=new AnimalPlayer({
  root,kind,pose:(_t,_s,wet,air,_feed,flight,attitude)=>poses.push({flight,wet,air,bank:attitude?.bank??0}),
 },{
  wet,floor:()=>0,solid:()=>-Infinity,blocked,ripple:(x,z)=>ripples.push({x,z}),
 });
 function step(n:number,steer=0,throttle=0,vertical=0){
  for(let i=0;i<n;i++)bird.update(DT,steer,throttle,0,false,vertical);
 }
 return {bird,poses,ripples,step};
}

test('one button launches from land or water; swans build speed on the surface longer than mallards',()=>{
 for(const wet of [false,true]){
  const mallard=birdSetup('mallard',()=>wet),swan=birdSetup('swan',()=>wet);
  for(const {bird,poses} of [mallard,swan]){
   bird.toggleFlight();
   assert.ok(bird.launch);
   assert.equal(bird.air,false);
   assert.deepEqual(poses.at(-1),{flight:'takeoff',wet,air:false,bank:0});
  }
  mallard.step(36);swan.step(36);
  assert.equal(mallard.bird.air,true);
  assert.equal(swan.bird.air,false);
  assert.ok(swan.bird.runway>1);
  assert.equal(swan.poses.at(-1)?.wet,wet);
  mallard.step(146);swan.step(146);
  for(const {bird,poses} of [mallard,swan]){
   assert.ok(bird.y>1);
   assert.ok(bird.speed>0);
   assert.equal(bird.air,true);
   assert.equal(poses.at(-1)?.flight,'glide');
  }
  if(wet)assert.ok(swan.ripples.length>4);
 }
});

test('obstructed swan runup aborts instead of taking flight through a wall',()=>{
 const {bird,step}=birdSetup('swan',()=>true,(_x,z)=>z<-.6);
 bird.toggleFlight();
 step(240);
 assert.equal(bird.air,false);assert.equal(bird.launch,false);
 assert.ok(bird.z>=-.6);
});

test('water roll and touchdown leave a wake, glide conserves stamina, and landing retains momentum',()=>{
 const {bird,step,ripples}=birdSetup('mallard',()=>true);
 bird.toggleFlight();assert.equal(ripples.length,1);
 step(120);
 const energy=bird.energy;
 step(60);
 assert.ok(energy-bird.energy<.5);
 bird.toggleFlight();step(1);assert.ok(bird.landing);
 for(let i=0;i<1200&&bird.air;i++)step(1);
 assert.equal(bird.air,false);assert.equal(bird.wet,true);assert.ok(ripples.length>=3);
 const z=bird.z;
 step(12);
 assert.ok(bird.z<z-.1);
 step(120);
 assert.ok(bird.speed<.08);
});

test('steering alone banks the bird in glide; forward accelerates and backward brakes without reversing',()=>{
 const make=()=>{
  const s=birdSetup('mallard');
  s.bird.toggleFlight();s.step(100,0,1,1);
  return s;
 };
 const left=make(),right=make(),powered=make(),brake=make();
 left.step(40,-1);right.step(40,1);powered.step(40,0,1);brake.step(40,0,-1);
 assert.equal(left.poses.at(-1)?.flight,'glide');assert.equal(right.poses.at(-1)?.flight,'glide');
 assert.ok((left.poses.at(-1)?.bank??0)>.12);
 assert.ok((right.poses.at(-1)?.bank??0)<-.12);
 assert.ok(left.bird.yaw>.45);assert.ok(right.bird.yaw<-.45);
 assert.ok(powered.bird.speed>right.bird.speed);
 assert.ok(right.bird.speed>brake.bird.speed&&brake.bird.speed>0);
 assert.equal(birdFlightTargets('mallard',0,-1,3,false).power,0);
 assert.ok(birdFlightTargets('mallard',0,-1,3,false).climb<0);
});

test('a swimming bird crosses a shallow shoreline and resumes a grounded walk',()=>{
 const {bird,step}=birdSetup('mallard',(_x,z)=>z>-.85);
 step(75,0,1);
 assert.ok(bird.z<-.85);
 assert.equal(bird.wet,false);
 assert.equal(bird.air,false);
 assert.equal(bird.y,0);
});

test('non-flying animals cannot launch',()=>{
 for(const kind of ['sheep','dog'] as const){
  const bird=new AnimalPlayer({root:new THREE.Group(),kind,pose:()=>{}},{wet:()=>false,floor:()=>0,solid:()=>-Infinity,blocked:()=>false,ripple:()=>{}});
  bird.toggleFlight();assert.equal(bird.air,false);assert.equal(bird.launch,false);
 }
});

import {animalSteering,animalCameraFollow,ANIMAL_ORBIT_HOLD} from './animalMotion';
test('ground animals pivot before moving and reach a stable world direction',()=>{
 for(const kind of ['dog','sheep','mallard','swan'] as const){
  let yaw=0;
  const start=animalSteering(kind,yaw,0,-1,0,false,false,1/60);assert.equal(start.drive,0);
  for(let i=0;i<120;i++)yaw=animalSteering(kind,yaw,0,-1,0,false,false,1/60).yaw;
  assert.ok(Math.abs(Math.cos(yaw)+1)<1e-6);
  const forward=animalSteering(kind,yaw,0,-1,0,false,false,1/60);assert.ok(forward.drive>.99);
 }
});
test('flight lateral input continuously turns independently of camera heading',()=>{
 for(const kind of ['mallard','swan'] as const){
  let yaw=0;
  for(let i=0;i<120;i++)yaw=animalSteering(kind,yaw,1,1,i*.03,true,false,1/60).yaw;
  assert.ok(yaw< -2);
  assert.equal(animalSteering(kind,0,0,-1,0,true,false,1/60).drive,0);
 }
});
test('animal camera waits while manually held then returns via shortest arc',()=>{
 let view=animalCameraFollow(3.1,.5,-3.1,0,true,.3);
 assert.equal(view.yaw,3.1);assert.equal(view.hold,ANIMAL_ORBIT_HOLD);
 view=animalCameraFollow(view.yaw,view.pitch,-3.1,view.hold,false,1);
 assert.equal(view.yaw,3.1);assert.equal(view.pitch,.5);
 view=animalCameraFollow(view.yaw,view.pitch,-3.1,view.hold,false,1.5);
 assert.ok(view.yaw>3.1&&view.yaw<3.2);assert.ok(view.pitch<.01);
});
