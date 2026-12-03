import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {createPicnicMenuBoard,PICNIC_MENU_ASSET,PICNIC_MENU_ASPECT,picnicMenuMount} from '../engine/picnicMenuBoard';

const frontage=Math.hypot(7.9,4.3);
test('menu is on the front white wall right of the entrance, between the planters',()=>{
  const m=picnicMenuMount(frontage);
  assert.ok(m.x-m.width/2>.94);
  assert.ok(m.x+m.width/2<frontage/2);
  assert.ok(m.y-m.height/2>1 && m.y+m.height/2<2.76);
  assert.ok(m.z-m.depth/2>=.10);
  assert.ok(Math.abs(m.x+frontage/2-6.67)<1e-9);
  assert.equal(m.width/m.height,PICNIC_MENU_ASPECT);
});

test('menu waits for its texture, mounts front-facing, and releases owned assets',()=>{
  const texture=new THREE.Texture<HTMLImageElement>();
  const loader=new THREE.TextureLoader();
  let done:(t:THREE.Texture<HTMLImageElement>)=>void=()=>assert.fail('loader was not called');
  loader.load=(url,onLoad)=>{
    assert.ok(url.endsWith(PICNIC_MENU_ASSET));
    done=onLoad!;
    return texture;
  };
  const menu=createPicnicMenuBoard(frontage,'/LakelandRush/'+PICNIC_MENU_ASSET,loader);
  assert.equal(menu.root.visible,false);
  done(texture);
  assert.equal(menu.root.visible,true);
  assert.ok(Math.abs(menu.root.getObjectByName('Photo-sourced menu print')!.position.z-.013)<1e-9);
  const world=new THREE.Group();world.add(menu.root);
  let disposal=0;texture.addEventListener('dispose',()=>disposal++);
  menu.dispose();menu.dispose();
  assert.equal(disposal,1);
  assert.equal(world.children.length,0);
});
