import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planFlight,createFlight,stepFlight,boatPose,passengerPose,requestReturn} from './parasailing';
const origin={x:0,z:0,yaw:Math.PI/2,speed:0},wet=()=>true;
test('rejects an obstructed corridor',()=>assert.equal(planFlight(origin,()=>false),null));
test('climbs, swings, reels in and returns to the original mooring',()=>{
 const p=planFlight(origin,wet)!;let s=createFlight(p),peak=0,side=0;const phases=new Set<string>();
 for(let i=0;i<3500&&s.phase!=='completed';i++){s=stepFlight(p,s,.04,1,wet);phases.add(s.phase);const b=boatPose(p,s),q=passengerPose(b,s);peak=Math.max(peak,q.y);side=Math.max(side,s.swing);assert.ok(Math.abs(s.swing)<=7.001);assert.ok(Math.hypot(q.x-b.x,q.z-b.z)<=33);}
 assert.equal(s.phase,'completed');assert.ok(peak>20);assert.ok(side>3);assert.ok(phases.has('reeling'));assert.ok(phases.has('returning'));assert.equal(s.distance,0);assert.equal(s.extension,0);
});
test('opposite steering produces opposite lateral swing',()=>{
 const p=planFlight(origin,wet)!;let l=createFlight(p),r=createFlight(p);
 for(let i=0;i<420;i++){l=stepFlight(p,l,.04,-1,wet);r=stepFlight(p,r,.04,1,wet);}
 assert.ok(l.swing< -2);assert.ok(r.swing>2);assert.ok(Math.abs(l.swing+r.swing)<1e-6);
});
test('early return shortens trip, persistent blockage reels in',()=>{
 const p=planFlight(origin,wet)!;let s=createFlight(p);
 for(let i=0;i<220;i++)s=stepFlight(p,s,.04,0,wet);
 let q=requestReturn(s);assert.ok(q.target<p.distance);
 for(let i=0;i<400&&q.phase!=='completed';i++)q=stepFlight(p,q,.04,0,()=>false);
 assert.equal(q.phase,'completed');assert.equal(q.interrupted,true);assert.equal(q.extension,0);
});

test('passenger starts on aft bench before canopy extension',()=>{
 const p=planFlight(origin,wet)!,s=createFlight(p),b=boatPose(p,s),q=passengerPose(b,s);
 assert.ok(Math.abs(Math.hypot(q.x-b.x,q.z-b.z)-2.18)<1e-6);assert.equal(q.y,.64);
});
