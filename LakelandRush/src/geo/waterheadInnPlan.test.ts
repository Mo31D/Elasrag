import {test} from 'node:test';import assert from 'node:assert/strict';
import {innLakeWing,INN_LAKE_FRONT,INN_LAKE_RETURN,innFrontLevel,innTerraceHeight,innStepHeight,innLocalPoint,INN_ENTRANCE_U,INN_TERRACE_DEPTH} from './waterheadInnPlan';
import {streetEdge} from './blackSheepStreet';import {pointInRing} from './projection';import type {BuildingFeature} from '../types/game';
import chunk from '../../public/regions/windermere/chunks/0_-1.json';
const b=chunk.buildings.find(b=>b.id===423874287)! as BuildingFeature;
test('lake elevation faces west towards Windermere, not the rear road',()=>{const e=streetEdge(b,INN_LAKE_FRONT);assert.ok(e.nx<-.9);assert.ok(e.length>23&&e.length<25);assert.equal(INN_LAKE_RETURN,7);});
test('lake wing uses surveyed footprint and stays inside mapped inner boundary',()=>{const p=innLakeWing(b),ring=b.pts.map(([x,z])=>[x+b.cx,z+b.cz] as [number,number]);for(let i=0;i<4;i++)assert.deepEqual(p[i],ring[i+5]);for(const [x,z] of p.slice(4))assert.ok(pointInRing(x,z,ring));});

test('lake threshold derives from the approach even when the rear is much higher',()=>{
 const edge=streetEdge(b,6),ground=(x:number,_z:number)=>x>110?8:2;
 const level=innFrontLevel(edge,ground,INN_ENTRANCE_U);assert.equal(level,2.42);
 assert.equal(innTerraceHeight(edge,level,ground,INN_ENTRANCE_U,INN_TERRACE_DEPTH),level);
 assert.ok(innLocalPoint(edge,INN_ENTRANCE_U,4)[0]<edge.x+3);
 assert.equal(innStepHeight(level,2,3),2);
 assert.ok(innStepHeight(level,2,1)>innStepHeight(level,2,2));
});
