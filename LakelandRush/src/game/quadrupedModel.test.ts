import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {createQuadruped} from '../engine/quadrupedModel';

for(const kind of ['sheep','dog'] as const){
 test(kind+' has bounded, articulated geometry and level feet at rest',()=>{
  const {root}=createQuadruped(kind);
  const bounds=new THREE.Box3().setFromObject(root);
  assert.ok(bounds.min.y>-.045 && bounds.min.y<.065);
  assert.ok(bounds.max.y>.65 && bounds.max.y<1.30);
  let draws=0,tris=0;
  root.traverse(o=>{if(o instanceof THREE.Mesh){draws++;tris+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;}});
  assert.ok(draws<=20,`${draws} draws per actor`);
  assert.ok(tris<19000,`${tris} triangles per actor`);
  const feet=[0,1,2,3].map(i=>root.getObjectByName('foot-'+i)!);
  const y=feet.map(f=>f.getWorldPosition(new THREE.Vector3()).y);
  assert.ok(Math.max(...y)-Math.min(...y)<.02);
 });
 test(kind+' changes stride, wet posture, and grazing angle without losing a rig',()=>{
  const {root,pose}=createQuadruped(kind,1);
  const feet=[0,1,2,3].map(i=>root.getObjectByName('foot-'+i)!);
  const snap=()=>feet.map(f=>f.getWorldPosition(new THREE.Vector3()).toArray().join(','));
  const rest=snap();
  for(let i=0;i<90;i++)pose(i/60,2,false,false,1/60);
  assert.notDeepEqual(snap(),rest);
  for(let i=0;i<90;i++)pose(2+i/60,.8,true,false,1/60);
  const torso=root.getObjectByName('torso')!;
  assert.ok(torso.position.y<.30);
  for(let i=0;i<90;i++)pose(4+i/60,0,false,true,1/60);
  assert.ok(root.getObjectByName('neck')!.rotation.x<-.5);
  assert.ok(feet.every(f=>f.getWorldPosition(new THREE.Vector3()).toArray().every(Number.isFinite)));
 });
}
