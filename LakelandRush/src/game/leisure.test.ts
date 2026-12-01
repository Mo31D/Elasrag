import {test} from 'node:test';import assert from 'node:assert/strict';import {picnicFrame,purchasePose,nearestSeat,seatFront,consumeIce,seatingPose,solveArm,lickAmount,iceGripTarget,benchCollisionRuns} from './leisure';
test('purchase enters, serves, exits and closes',()=>{assert.equal(purchasePose(0).door,0);assert.ok(purchasePose(2.5).depth>1);assert.equal(purchasePose(4).hasIce,false);assert.equal(purchasePose(5.2).hasIce,true);assert.ok(Math.abs(purchasePose(10).depth+1.7)<1e-9);assert.equal(purchasePose(10).door,0);assert.equal(purchasePose(10).done,true);});
test('entrance coordinates and bench height',()=>{const f=picnicFrame(75.4,-379.7,[[-6.8,3],[1.1,7.3],[6.8,-2.9],[-1.1,-7.3]]),p=f.at(f.width/2,-1.7),q=f.local(p.x,p.z);assert.ok(Math.abs(q.d+1.7)<1e-8);const s={id:'a',x:0,z:0,yaw:0,ground:2,height:.5},a=seatFront(s);assert.equal(nearestSeat([s],a.x,a.z,2),s);assert.equal(nearestSeat([s],a.x,a.z,9),undefined);assert.equal(consumeIce(40,41),0);});

test('seat animation approaches, turns, removes pack, then lowers hips in order',()=>{
 assert.equal(seatingPose(0).sit,0);assert.equal(seatingPose(1.2).turn,1);assert.equal(seatingPose(1.2).bag,0);
 assert.equal(seatingPose(2.05).bag,1);assert.equal(seatingPose(2.05).sit,0);assert.equal(seatingPose(3).sit,1);
});
test('arm IK preserves upper and lower segment lengths for reachable and clamped targets',()=>{
 for(const target of [[.1,.05,-.25],[0,0,0],[2,1,0],[0,-.44,0]] as const){
 const q=solveArm(target,[.8,-1,.2]);assert.ok(Math.abs(Math.hypot(...q.elbow)-.205)<1e-7);
 assert.ok(Math.abs(Math.hypot(...q.hand.map((x,i)=>x-q.elbow[i]))-.238)<1e-7);
 assert.ok(q.hand.every(Number.isFinite));}
 assert.equal(lickAmount(0),0);
});
test('door is fully open before crossing, closed during service, and closes after departure',()=>{
 assert.equal(purchasePose(.65).door,1);assert.equal(purchasePose(4).door,0);assert.equal(purchasePose(6.2).door,1);assert.equal(purchasePose(10).door,0);
});

test('scoop touches lips for full and nearly finished ice cream, including body tilt',()=>{
 for(const fraction of [1,.6,.2])for(const up of [[0,1,0],[0,.98,-.199]] as const){
  const mouth=[0,.505,-.102] as const,grip=iceGripTarget(mouth,fraction,up),q=solveArm([grip[0]-.267,grip[1]-.365,grip[2]],[.8,-1,.2]);
  const center=q.hand.map((v,i)=>v+[.267,.365,0][i]+up[i]*(.095+.037*fraction));
  assert.ok(Math.abs(Math.hypot(...center.map((v,i)=>v-mouth[i]))-.065*fraction-.004)<1e-6);
 }
});
test('bench seat and backrest are distinct, correctly oriented solid surfaces',()=>{const s={id:'picnic-0',x:0,z:0,yaw:0,ground:2,height:.52};const [seat,back]=benchCollisionRuns(s);assert.equal(seat.top,2.52);assert.equal(back.top,2.94);assert.ok(back.a[1]>seat.a[1]);assert.ok(seat.a[0]<0&&seat.b[0]>0);});