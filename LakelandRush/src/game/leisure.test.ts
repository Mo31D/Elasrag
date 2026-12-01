import {test} from 'node:test';import assert from 'node:assert/strict';import {picnicFrame,purchasePose,nearestSeat,seatFront,consumeIce,seatingPose,solveArm,lickAmount,iceGripTarget,benchCollisionRuns,PURCHASE_SECONDS,PURCHASE_APPROACH,PURCHASE_HANDOFF,SEAT_SECONDS,STAND_SECONDS,advanceSeatClock,leisureMovement,purchaseExitDuration} from './leisure';
test('purchase enters, serves, exits and closes within 4.5 active seconds',()=>{
 assert.equal(purchasePose(0).door,0);assert.ok(purchasePose(1.62).depth>1);
 assert.equal(purchasePose(2).hasIce,false);assert.equal(purchasePose(PURCHASE_HANDOFF).hasIce,true);
 assert.ok(Math.abs(purchasePose(PURCHASE_SECONDS).depth+1.7)<1e-9);
 assert.equal(purchasePose(PURCHASE_SECONDS).door,0);assert.equal(purchasePose(PURCHASE_SECONDS).done,true);
 assert.ok(PURCHASE_SECONDS+PURCHASE_APPROACH<=4.5);
});
test('entrance coordinates and bench height',()=>{const f=picnicFrame(75.4,-379.7,[[-6.8,3],[1.1,7.3],[6.8,-2.9],[-1.1,-7.3]]),p=f.at(f.width/2,-1.7),q=f.local(p.x,p.z);assert.ok(Math.abs(q.d+1.7)<1e-8);const s={id:'a',x:0,z:0,yaw:0,ground:2,height:.5},a=seatFront(s);assert.equal(nearestSeat([s],a.x,a.z,2),s);assert.equal(nearestSeat([s],a.x,a.z,9),undefined);assert.equal(consumeIce(40,41),0);});

test('seat approach, turn, pack and hip animations overlap and can reverse',()=>{
 assert.equal(seatingPose(0).sit,0);assert.equal(seatingPose(.50).approach,1);
 assert.ok(seatingPose(.85).sit>0&&seatingPose(.85).bag>0&&seatingPose(.85).bag<1);
 assert.equal(seatingPose(SEAT_SECONDS).sit,1);assert.equal(seatingPose(SEAT_SECONDS).bag,1);
 assert.equal(advanceSeatClock(SEAT_SECONDS,STAND_SECONDS,true),0);
 assert.ok(advanceSeatClock(.55,.15,true)<.55);
 assert.equal(advanceSeatClock(0,4,false),SEAT_SECONDS);
});
test('movement overrides leisure above a dead zone and safe exit stays short',()=>{
 assert.equal(leisureMovement(.1,.1),false);assert.equal(leisureMovement(-.7,0),true);
 assert.equal(leisureMovement(0,.8),true);
 assert.ok(purchaseExitDuration(1.6)<=1.4);assert.ok(purchaseExitDuration(-.7)<purchaseExitDuration(1.6));
});
test('arm IK preserves upper and lower segment lengths for reachable and clamped targets',()=>{
 for(const target of [[.1,.05,-.25],[0,0,0],[2,1,0],[0,-.44,0]] as const){
 const q=solveArm(target,[.8,-1,.2]);assert.ok(Math.abs(Math.hypot(...q.elbow)-.205)<1e-7);
 assert.ok(Math.abs(Math.hypot(...q.hand.map((x,i)=>x-q.elbow[i]))-.238)<1e-7);
 assert.ok(q.hand.every(Number.isFinite));}
 assert.equal(lickAmount(0),0);
});
test('door stays open during entry and exit, then closes behind the player',()=>{
 assert.equal(purchasePose(.30).door,1);assert.equal(purchasePose(2).door,1);
 assert.equal(purchasePose(2.55).door,1);assert.equal(purchasePose(3.85).door,1);
 assert.equal(purchasePose(PURCHASE_SECONDS).door,0);
});

test('scoop touches lips for full and nearly finished ice cream, including body tilt',()=>{
 for(const fraction of [1,.6,.2])for(const up of [[0,1,0],[0,.98,-.199]] as const){
  const mouth=[0,.505,-.102] as const,grip=iceGripTarget(mouth,fraction,up),q=solveArm([grip[0]-.267,grip[1]-.365,grip[2]],[.8,-1,.2]);
  const center=q.hand.map((v,i)=>v+[.267,.365,0][i]+up[i]*(.095+.037*fraction));
  assert.ok(Math.abs(Math.hypot(...center.map((v,i)=>v-mouth[i]))-.065*fraction-.004)<1e-6);
 }
});
test('bench seat and backrest are distinct, correctly oriented solid surfaces',()=>{const s={id:'picnic-0',x:0,z:0,yaw:0,ground:2,height:.52};const [seat,back]=benchCollisionRuns(s);assert.equal(seat.top,2.52);assert.equal(back.top,2.94);assert.ok(back.a[1]>seat.a[1]);assert.ok(seat.a[0]<0&&seat.b[0]>0);});