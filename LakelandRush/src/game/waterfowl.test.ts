import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {WaterfowlModels, type WaterfowlKind} from '../engine/waterfowl';

const geometryOf=(root:THREE.Group)=>{
  const found:THREE.BufferGeometry[]=[];
  root.traverse(o=>{if(o instanceof THREE.Mesh)found.push(o.geometry);});
  return found;
};

test('birds use finite, colored indexed geometry, unique species templates, and shared flock geometry',()=>{
  const models=new WaterfowlModels(),kinds:WaterfowlKind[]=['drake','hen','swan'];
  const templates=kinds.map(kind=>{
    const a=models.create(kind),b=models.create(kind),geos=geometryOf(a.root);
    assert.equal(geos.length,17);
    assert.deepEqual(geos,geometryOf(b.root));
    assert.notEqual(a.root.getObjectByName('head'),b.root.getObjectByName('head'));
    for(const g of geos) {
      assert(g.index);
      assert.equal(g.attributes.position.count,g.attributes.normal.count);
      assert.equal(g.attributes.position.count,g.attributes.color.count);
      assert(g.attributes.position.array.every(Number.isFinite));
      assert(g.attributes.color.array.every(Number.isFinite));
    }
    return geos;
  });
  assert.notEqual(templates[0][0],templates[1][0]);
  assert.notEqual(templates[1][0],templates[2][0]);
});

test('swan extends neck in flight, paddles on water, and opens wings during the water take-off run',()=>{
  const s=new WaterfowlModels().create('swan');
  const head=s.root.getObjectByName('head')!,ankle=s.root.getObjectByName('webbed foot')!;
  const shoulder=s.root.getObjectByName('left shoulder')!;
  const neck=s.root.getObjectByName('pose-blended neck') as THREE.Mesh;
  assert.equal(shoulder.visible,false);
  const restY=head.position.y,restZ=head.position.z;
  s.pose(.06,1.3,true,false,false);
  assert.notEqual(ankle.rotation.x,0);
  s.pose(.31,3,true,false,false,'takeoff');
  assert.equal(shoulder.visible,true);
  assert(head.position.z<restZ-.38);
  assert(head.position.y<restY-.45);
  assert.equal(neck.morphTargetInfluences?.[0],1);
  s.pose(.8,.1,true,false,true);
  assert.equal(shoulder.visible,false);
  assert(neck.morphTargetInfluences![1]>.8);
  assert(head.position.y<.1);
});

test('bank and transitional animation do not modify actor root heading',()=>{
  const duck=new WaterfowlModels().create('drake');
  duck.root.rotation.y=.9;
  for(let n=0;n<60;n++) duck.pose(n/60,9,false,true,false,'glide',{bank:.28,pitch:-.08,dt:1/60});
  assert.equal(duck.root.rotation.y,.9);
  assert(duck.root.getObjectByName('bird attitude')!.rotation.z>.25);
});

test('distant birds retain colored silhouette at under 25 percent of near vertex cost',()=>{
  const bird=new WaterfowlModels().create('swan');
  const visible=()=>{let indices=0;bird.root.traverseVisible(o=>{if(o instanceof THREE.Mesh)indices+=o.geometry.index?.count??0;});return indices;};
  bird.pose(0,0,true,false,false);
  const close=visible();
  bird.setLowDetail(true);bird.pose(.2,0,true,false,false);
  assert(visible()>0&&visible()<close/4);
});
