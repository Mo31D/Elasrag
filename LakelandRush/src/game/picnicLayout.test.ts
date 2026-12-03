import test from 'node:test';
import assert from 'node:assert/strict';
import {picnicWalkable,PICNIC_DEPTH,PICNIC_FRONT_Z,PICNIC_REAR_Z,PICNIC_PLACEMENTS,PICNIC_BLOCKERS,PICNIC_FRONT_WALL_WIDTH,PICNIC_FRONT_WALL_HEIGHT,PICNIC_DOOR_WIDTH,PICNIC_DOOR_HEIGHT,PICNIC_ENTRANCE_DISPLAYS,PICNIC_WALK_FRONT_Z,PICNIC_NEAR_CLIP,picnicFrontWall} from './picnicLayout';
import {picnicAssets} from '../../scripts/picnic-bundle.mjs';
test('shallow customer room has clear aisles and keeps fixtures out of walking paths',()=>{
  for(const [x,z] of [[0,-.62],[0,-2.80],[-1.43,-2.15],[2,-2.5],[2.20,-3.0]])assert.equal(picnicWalkable(x,z),true,`customer path ${x},${z}`);
  for(const [x,z] of [[0,-4.15],[4.2,-2],[-2.37,-2.25],[2.85,-2.2],[3.9,-1],[-3.8,-3],[-3.5,-1],[0,0]])assert.equal(picnicWalkable(x,z),false,`blocked ${x},${z}`);
});
test('the 4 m room preserves the J9 and beverage refrigerator footprint sizes',()=>{
  assert.equal(PICNIC_DEPTH,4);
  assert.ok(Math.abs(PICNIC_REAR_Z-PICNIC_FRONT_Z+4)<1e-9);
  for(const key of ['j9-case','fridge-double-silver-red','fridge-single-black']){
    assert.equal(PICNIC_PLACEMENTS[key]?.sx,undefined);
    assert.equal(PICNIC_PLACEMENTS[key]?.sz,undefined);
  }
  const [x0,x1,z0,z1]=PICNIC_BLOCKERS['j9-case'];
  assert.ok(Math.abs((x1-x0)-.723)<.006&&Math.abs((z1-z0)-1.656)<.006);
});
test('uploaded J9 assets extract without missing entries',()=>{
  const assets=picnicAssets();assert.equal(assets.size,7);
  const prefix='assets/lakeside-picnic-v4/';
  const slots=JSON.parse(assets.get(prefix+'Lakeside_Picnic_Slots.json')!.toString('utf8'));
  assert.equal(slots.slots.length,538);
  assert.equal(assets.get(prefix+'Lakeside_Picnic_Fixtures.glb')!.length,566916);
});

test('front room has an opaque wall except for the one central double-door opening',()=>{
 const [left,right,head]=picnicFrontWall(), close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9);
 close(left.x-left.width/2,-PICNIC_FRONT_WALL_WIDTH/2);
 close(left.x+left.width/2,-PICNIC_DOOR_WIDTH/2);
 close(right.x-right.width/2,PICNIC_DOOR_WIDTH/2);
 close(right.x+right.width/2,PICNIC_FRONT_WALL_WIDTH/2);
 close(left.y-left.height/2,0);
 close(right.y+right.height/2,PICNIC_DOOR_HEIGHT);
 close(head.y-head.height/2,PICNIC_DOOR_HEIGHT);
 close(head.y+head.height/2,PICNIC_FRONT_WALL_HEIGHT);
 close(head.width,PICNIC_FRONT_WALL_WIDTH);
});

test('front displays fill both sides without blocking the central customer entry',()=>{
 assert.equal(PICNIC_ENTRANCE_DISPLAYS.length,2);
 for(const d of PICNIC_ENTRANCE_DISPLAYS){assert.ok(d.right<-.82||d.left>.82);assert.ok(!picnicWalkable((d.left+d.right)/2,d.front+.01));}
 for(const x of [-.54,0,.54])for(let z=-.61;z>-2.85;z-=.10)assert.ok(picnicWalkable(x,z));
 assert.ok(PICNIC_FRONT_Z-PICNIC_WALK_FRONT_Z>.24&&PICNIC_NEAR_CLIP<.1);
});
