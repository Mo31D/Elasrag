import test from 'node:test';import assert from 'node:assert/strict';
import {isWaterheadShoreWall,shoreWallSection,SHORE_WALL_LIP} from './waterheadShoreWall';
test('only the four beach retaining ways are selected',()=>{for(const id of [698103917,698103922,698103928,698103930])assert.ok(isWaterheadShoreWall(id));for(const id of [145007113,145007116,1395711510])assert.ok(!isWaterheadShoreWall(id));});
test('coping stays 9.5cm above pavement and supports the beach level',()=>{const p=shoreWallSection(83.24,-286.74,(x)=>x>84?2:1.4);assert.ok(Math.abs(p.top-p.pavement-SHORE_WALL_LIP)<1e-9);assert.ok(p.base<1.4);assert.ok(p.top>2);});
