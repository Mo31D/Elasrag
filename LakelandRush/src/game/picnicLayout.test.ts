import test from 'node:test';
import assert from 'node:assert/strict';
import {picnicWalkable} from './picnicLayout';
import {picnicAssets} from '../../scripts/picnic-bundle.mjs';
test('picnic customer access and fixture collision',()=>{
  for(const [x,z] of [[0,-.62],[0,-3],[-1.43,-3.34],[2,-6],[-3.09,-3.32]])assert.equal(picnicWalkable(x,z),true,`customer path ${x},${z}`);
  for(const [x,z] of [[0,-8.5],[4.2,-2],[-2.37,-3.5],[.85,-5.2],[3.9,-1],[-3.8,-3],[-3.5,-1],[0,0]])assert.equal(picnicWalkable(x,z),false,`blocked ${x},${z}`);
});
test('uploaded J9 assets extract without missing entries',()=>{
  const assets=picnicAssets();assert.equal(assets.size,7);
  const prefix='assets/lakeside-picnic-v4/';
  const slots=JSON.parse(assets.get(prefix+'Lakeside_Picnic_Slots.json')!.toString('utf8'));
  assert.equal(slots.slots.length,538);
  assert.equal(assets.get(prefix+'Lakeside_Picnic_Fixtures.glb')!.length,566916);
});
