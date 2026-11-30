import test from 'node:test';
import assert from 'node:assert/strict';
import {fortPoint,fortWalls,fortWallSegments,ROMAN_FORT_ANCHOR,ROMAN_FORT_CHUNK,fortWallAt} from './romanFort';
import {highestSolid,blocksMove,WALK_RADIUS,ROOF_SKIN} from '../game/buildingCollision';
import {sweepMove} from '../game/exploreControls';
const ground=()=>2;
const segments=fortWallSegments(ground),colliders=segments.map(s=>s.collider);
const top=(x:number,z:number)=>highestSolid(colliders,x,z,WALK_RADIUS);
test('scan reconstruction remains small and anchored to Galava chunk',()=>{
 assert.equal(ROMAN_FORT_CHUNK,'-1_-2');assert.deepEqual(fortPoint(262,98),ROMAN_FORT_ANCHOR);
 assert.ok(segments.length*10<5000);
 for(const s of segments)for(const [x,z] of [s.a,s.b])assert.ok(x>-500&&x<0&&z>-1000&&z<-500);
});
test('ruins have solid individual walls and walkable courtyards',()=>{
 const w=fortWalls[0],x=(w.a[0]+w.b[0])/2,z=(w.a[1]+w.b[1])/2;
 assert.ok(fortWallAt(x,z));assert.ok(blocksMove(top(x,z),2,-Infinity,true));
 assert.ok(!blocksMove(top(x,z),top(x,z)+ROOF_SKIN,-Infinity,false));
 for(const p of [fortPoint(269,113),fortPoint(450,100),fortPoint(76,100)])assert.equal(top(...p),-Infinity);
});
test('headquarters east doorway is traversable but adjacent wall is not',()=>{
 const from=fortPoint(266,5),to=fortPoint(266,36);
 const q=sweepMove(...from,to[0]-from[0],to[1]-from[1],(x,z)=>blocksMove(top(x,z),2,-Infinity,true));
 assert.ok(Math.hypot(q.x-to[0],q.z-to[1])<.02);
 const a=fortPoint(240,5),b=fortPoint(240,36);
 const r=sweepMove(...a,b[0]-a[0],b[1]-a[1],(x,z)=>blocksMove(top(x,z),2,-Infinity,true));
 assert.ok(Math.hypot(r.x-b[0],r.z-b[1])>1);
});
