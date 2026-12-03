import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PICNIC_ENTRY, PICNIC_HANDOFF, PICNIC_SERVICE_SECONDS, picnicServicePose} from './picnicInteraction';
import {picnicWalkable} from './picnicLayout';

test('the ice-cream camera goes to the new counter and returns via the customer aisle', ()=>{
  for(let t=0;t<=PICNIC_SERVICE_SECONDS;t+=.01){
    const pose=picnicServicePose(t);
    assert.ok(picnicWalkable(pose.x,pose.z), 'blocked at '+t.toFixed(2));
  }
  const before=picnicServicePose(0), counter=picnicServicePose(PICNIC_HANDOFF), after=picnicServicePose(PICNIC_SERVICE_SECONDS);
  assert.deepEqual([before.x,before.z],PICNIC_ENTRY);
  assert.ok(counter.x< -1.5 && counter.lookX< -2.9);
  assert.ok(Math.abs(after.x)<1e-8 && Math.abs(after.z-PICNIC_ENTRY[1])<1e-8 && after.done);
});
test('the cone is earned only at handoff and finishes its transfer before turning away', ()=>{
  assert.equal(picnicServicePose(PICNIC_HANDOFF-.01).handoff,false);
  assert.equal(picnicServicePose(PICNIC_HANDOFF).handoff,true);
  assert.ok(picnicServicePose(2.35).transfer>0&&picnicServicePose(2.35).transfer<1);
  assert.equal(picnicServicePose(2.65).transfer,1);
});
