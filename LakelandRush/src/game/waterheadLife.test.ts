import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CRUISE_LENGTH,cruisePose,cruiseHullWet,shorePoint,cruiseLocal,cruiseWorld,cruiseDeck,cruiseTop,stepCruiser,CRUISE_CAPTAIN,CRUISE_PASSENGER} from './waterheadLife';
import {readFileSync} from 'node:fs';
import {isPointInLake,pointInRing} from '../geo/projection';
import type {LakeData} from '../types/game';
const lake=JSON.parse(readFileSync(new URL('../../public/regions/windermere/lake.json',import.meta.url),'utf8')) as LakeData;
const chunk=JSON.parse(readFileSync(new URL('../../public/regions/windermere/chunks/0_-1.json',import.meta.url),'utf8')) as {piers:Array<{pts:Array<[number,number]>}>};
const wet=(x:number,z:number)=>isPointInLake(lake,x,z);
test('Waterhead cruise hull remains in mapped lake and clear of all mapped piers',()=>{
 for(let i=0;i<720;i++)assert.ok(cruiseHullWet(cruisePose(CRUISE_LENGTH*i/720),(x,z)=>wet(x,z)&&!chunk.piers.some(p=>pointInRing(x,z,p.pts))),String(i));
});
test('closed cruise loop and nearly constant arc-length speed',()=>{
 assert.deepEqual(cruisePose(0),cruisePose(CRUISE_LENGTH));
 for(let d=0;d<CRUISE_LENGTH;d+=4){const a=cruisePose(d),b=cruisePose(d+4);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>3.9);}
});
test('shoreline anchors sit on mapped shoreline',()=>{
 for(let z=-350;z<=-245;z+=5){const x=shorePoint(z,wet);assert.notEqual(x,null);assert.ok(wet(x!,z));assert.ok(!wet(x!+.5,z));}
});

test('ship deck anchors follow translation and yaw without drifting',()=>{
 for(const yaw of [0,Math.PI/2,Math.PI,-2.5]){
  const b={x:70,z:-250,yaw},p=cruiseWorld(b,CRUISE_PASSENGER.x,CRUISE_PASSENGER.z),q=cruiseLocal(b,p.x,p.z);
  assert.ok(Math.abs(q.x-CRUISE_PASSENGER.x)<1e-9);assert.ok(Math.abs(q.z-CRUISE_PASSENGER.z)<1e-9);
 }
 assert.equal(cruiseDeck(CRUISE_CAPTAIN.x,CRUISE_CAPTAIN.z),CRUISE_CAPTAIN.y);
 assert.equal(cruiseDeck(CRUISE_PASSENGER.x,CRUISE_PASSENGER.z),CRUISE_PASSENGER.y);
 assert.equal(cruiseDeck(0,-8),8.81);assert.equal(cruiseDeck(0,-1),undefined);
 assert.equal(cruiseTop(0,-1),9.70);assert.equal(cruiseDeck(4,0),undefined);
});
test('captain accelerates, reverses, turns and stops before leaving navigable water',()=>{
 let b={x:0,z:0,yaw:0,speed:0};
 for(let i=0;i<120;i++)b=stepCruiser(b,{steer:0,throttle:1},.05,()=>true);
 assert.ok(b.speed>5.9&&b.z<0);
 const t=stepCruiser(b,{steer:1,throttle:1},.05,()=>true);assert.ok(t.yaw<b.yaw);
 const stopped=stepCruiser(b,{steer:0,throttle:1},.05,()=>false);assert.equal(stopped.speed,0);assert.equal(stopped.z,b.z);
 for(let i=0;i<180;i++)b=stepCruiser(b,{steer:0,throttle:-1},.05,()=>true);
 assert.ok(b.speed<0);
});
