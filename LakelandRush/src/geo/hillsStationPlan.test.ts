import {test} from 'node:test';import assert from 'node:assert/strict';
import {hillsFrame,hillsPoint,hillsPumps,hillsShop,hillsSign,HILLS_CLEARANCE} from './hillsStationPlan';
import {pointInRing} from './projection';import surfaces from '../data/ambleside-surfaces.json';
const site=surfaces['0_-3'].find(s=>s.id===658735201)!.points as [number,number][];
test('BP canopy faces the mapped main road to the west and is parallel to it',()=>{
 const a=hillsPoint(-8,0),b=hillsPoint(8,0),front=hillsPoint(0,4);
 assert.ok(front[0]<hillsFrame.x-3.9);assert.ok(Math.abs((b[0]-a[0])/(b[1]-a[1])-.797/11.967)<1e-8);
 assert.equal(HILLS_CLEARANCE,3.8);
});
test('station keeps canopy, pumps, shop and roadside sign within the mapped site',()=>{
 for(const u of [-hillsFrame.length/2,hillsFrame.length/2])for(const d of [-hillsFrame.depth/2,hillsFrame.depth/2])assert.ok(pointInRing(...hillsPoint(u,d),site));
 for(const p of [...hillsPumps,hillsShop,hillsSign])assert.ok(pointInRing(...hillsPoint(p.u,p.d),site));
 for(const u of [-hillsShop.width/2,hillsShop.width/2])for(const d of [-hillsShop.depth/2,hillsShop.depth/2])assert.ok(pointInRing(...hillsPoint(u,hillsShop.d+d),site));
 assert.ok(hillsShop.d< -hillsFrame.depth/2);
});
