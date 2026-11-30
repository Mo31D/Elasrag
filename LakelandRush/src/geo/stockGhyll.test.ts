import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stockGhyllProfile, BRIDGE_HOUSE_POINT, STOCK_GHYLL_ID} from './stockGhyll';
import type {LakeData,TerrainGridData} from '../types/game';
const read=(name:string)=>JSON.parse(readFileSync(new URL('../../public/regions/windermere/'+name,import.meta.url),'utf8'));
const lake:LakeData=read('lake.json'),terrain:TerrainGridData=read('terrain.json');
terrain.detail=read('ambleside-terrain.json').detail;
test('Stock Ghyll retains mapped centreline through Bridge House',()=>{
 const p=stockGhyllProfile(lake,terrain),[x,z]=BRIDGE_HOUSE_POINT;
 assert.ok(lake.waterways.some(w=>w.id===STOCK_GHYLL_ID&&w.pts.some(a=>a[0]===x&&a[1]===z)));
 assert.ok(p.points.length>400);
 const nearest=p.nearest(x,z);assert.ok(nearest&&nearest.distance<.01);
 assert.ok(p.carved(x,z,nearest.y+2)<nearest.y);
 assert.ok(p.bridgeBase()-.75>nearest.y);
 assert.equal(p.carved(2000,2000,42),42);
 assert.ok(p.columns(z).length>0);
});
test('No surveyed waterway means no fabricated channel',()=>{
 const p=stockGhyllProfile(null,terrain);assert.equal(p.points.length,0);assert.equal(p.carved(1,-1744,12),12);
});
