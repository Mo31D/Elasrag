import * as THREE from 'three';
import publicRealm from '../data/waterhead-public-realm.json';
import {picnicFrame,solveArm,type Seat} from '../game/leisure';
import type {RunnerRig} from './models';
import {createPicnicMenuBoard,PICNIC_MENU_ASSET} from './picnicMenuBoard';
export type PicnicShop=ReturnType<typeof createPicnicShop>;
export function waterfrontSeats(ground:(x:number,z:number)=>number):Seat[]{return publicRealm.furniture.filter(f=>f.kind==='bench').map(f=>({id:'bench-'+f.id,x:f.point[0],z:f.point[1],ground:ground(f.point[0],f.point[1]),height:.518,yaw:Math.PI-.47}));}
export function createPicnicShop(model:THREE.Object3D,b:{cx:number;cz:number;pts:readonly (readonly number[])[]},base:number){
 const f=picnicFrame(b.cx,b.cz,b.pts),center=f.width/2,owned:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const group=new THREE.Group();model.updateMatrixWorld(true);const v=new THREE.Vector3();
 // Replace only the original lower doorway, not the upper gable or the authored facade.
 model.traverse(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material)||!['Glazing','Painted forest green'].includes(o.material.name))return;const g=o.geometry,p=g.getAttribute('position'),idx=g.index,keep:number[]=[];let removed=false;
 for(let i=0;i+2<(idx?.count??p.count);i+=3){const ids=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);const door=ids.every(j=>{v.set(p.getX(j),p.getY(j),p.getZ(j)).applyMatrix4(o.matrixWorld);const q=f.local(v.x,v.z);return Math.abs(q.u-center)<=.835&&q.d>=.065&&q.d<=.185&&v.y-base>=.09&&v.y-base<=2.775;});if(door)removed=true;else keep.push(...ids);}if(removed){const copy=g.clone();copy.setIndex(keep);copy.clearGroups();o.geometry=copy;owned.push(copy);}});
 const green=new THREE.MeshStandardMaterial({color:0x264b39,roughness:.65}),glass=new THREE.MeshStandardMaterial({color:0x8ab7bc,transparent:true,opacity:.42,roughness:.24,depthWrite:false}),floor=new THREE.MeshStandardMaterial({color:0x918779}),counter=new THREE.MeshStandardMaterial({color:0xe4ddc8});materials.push(green,glass,floor,counter);
 const box=(g:THREE.Group,w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material)=>{const geo=new THREE.BoxGeometry(w,h,d);owned.push(geo);const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);};
 const p=f.at(center,.10);group.position.set(p.x,base,p.z);group.rotation.y=Math.atan2(-f.uz,f.ux);const leaves:THREE.Group[]=[];
 const menu=createPicnicMenuBoard(f.width,import.meta.env.BASE_URL+PICNIC_MENU_ASSET);group.add(menu.root);
 for(const side of [-1,1]){const h=new THREE.Group();h.position.x=side*.82;group.add(h);leaves.push(h);const x=-side*.39;box(h,.70,2.45,.035,x,1.40,0,glass);for(const e of [-1,1])box(h,.06,2.65,.075,x+e*.37,1.435,0,green);for(const y of [.15,1.1,2.73])box(h,.79,.07,.075,x,y,0,green);box(h,.035,.20,.08,-side*.65,1.13,.06,green);}
 box(group,4,.07,4.3,0,.04,-2,floor);
 // Compact ice-cream display counter and vendor, contained within the existing shop.
 const steel=new THREE.MeshStandardMaterial({color:0xb9c5ca,roughness:.45}),apron=new THREE.MeshStandardMaterial({color:0x376252}),skin=new THREE.MeshStandardMaterial({color:0xc99c7b}),shirt=new THREE.MeshStandardMaterial({color:0xe5e5dc});materials.push(steel,apron,skin,shirt);
 const display=new THREE.Group();display.position.set(-.8,0,-2.7);group.add(display);
 box(display,1.6,.86,.70,0,.48,0,counter);box(display,1.63,.065,.74,0,.94,0,steel);
 box(display,1.6,.025,.62,0,1.25,0,glass);box(display,1.6,.30,.025,0,1.10,.30,glass);
 for(const side of [-1,1])box(display,.025,.30,.62,side*.79,1.10,0,glass);
 const flavours=[0xf4e3b0,0xd79a99,0x9c7254,0xd7dfaa,0xe7c4a4,0xe4e2dc];
 for(let i=0;i<6;i++){const mat=new THREE.MeshStandardMaterial({color:flavours[i],roughness:.9});materials.push(mat);const x=(i%3-1)*.49,z=i<3?-.14:.14;box(display,.46,.06,.25,x,.99,z,steel);box(display,.40,.045,.20,x,1.035,z,mat);}
 box(group,1.1,.92,.65,.55,.50,-2.7,counter);box(group,1.12,.06,.70,.55,1,-2.7,steel);
 const vendor=new THREE.Group();vendor.position.set(.48,.10,-3.3);vendor.rotation.y=Math.PI;group.add(vendor);
 box(vendor,.43,.61,.25,0,1.13,0,shirt);box(vendor,.32,.57,.045,0,1.10,-.15,apron);
 const headGeo=new THREE.SphereGeometry(.115,12,8);owned.push(headGeo);const head=new THREE.Mesh(headGeo,skin);head.position.y=1.57;vendor.add(head);
 for(const side of [-1,1])box(vendor,.16,.70,.18,side*.12,.43,0,apron);
 const serving=new THREE.Group();serving.position.set(.25,1.35,0);vendor.add(serving);box(serving,.13,.37,.13,0,-.185,0,shirt);box(serving,.105,.12,.10,0,-.42,0,skin);
 box(vendor,.13,.48,.13,-.25,1.10,0,shirt);
 // Batch only rigid pieces; the service arm and door hinges stay articulated.
 // Owned original geometry is retained until disposal, so do not batch these small groups.
 vendor.visible=true;
 const handed=createIceCream();serving.add(handed.root);handed.root.position.set(0,-.45,-.04);handed.root.visible=false;
 const seats:Seat[]=[1.81,6.845].map((u,i)=>({...f.at(u,-.61),id:'picnic-'+i,ground:base,height:.52,yaw:f.yaw+Math.PI}));
 return {model,group,frame:f,base,seats,setDoor(open:number){leaves[0].rotation.y=open*1.35;leaves[1].rotation.y=-open*1.35;},setService(progress:number,hasIce:boolean){serving.rotation.x=progress*1.22;handed.root.visible=progress>.1&&!hasIce;handed.root.rotation.x=-serving.rotation.x;},dispose(){menu.dispose();handed.dispose();owned.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());group.removeFromParent();}};
}
export function createIceCream(){const root=new THREE.Group(),a=new THREE.MeshStandardMaterial({color:0xc58a49}),b=new THREE.MeshStandardMaterial({color:0xffe6b2});const cone=new THREE.Mesh(new THREE.ConeGeometry(.048,.17,16),a),scoop=new THREE.Mesh(new THREE.SphereGeometry(.065,16,12),b);cone.rotation.z=Math.PI;cone.position.y=.045;scoop.position.y=.132;root.add(cone,scoop);root.visible=false;return {root,scoop,dispose(){root.removeFromParent();cone.geometry.dispose();scoop.geometry.dispose();a.dispose();b.dispose();}};}

// Solve the wrist in body coordinates, then convert the forearm rotation to its parent's space.
export function reachHand(rig:RunnerRig,side:0|1,target:THREE.Vector3){
 const arm=side===0?rig.leftArm:rig.rightArm,elbow=rig.elbows[side];
 const delta=target.clone().sub(arm.position);
 const q=solveArm([delta.x,delta.y,delta.z],[side===0?-.8:.8,-1,.20]);
 const upper=new THREE.Vector3(...q.elbow).normalize(),lower=new THREE.Vector3(q.hand[0]-q.elbow[0],q.hand[1]-q.elbow[1],q.hand[2]-q.elbow[2]).normalize();
 const down=new THREE.Vector3(0,-1,0);
 arm.quaternion.setFromUnitVectors(down,upper);
 elbow.quaternion.setFromUnitVectors(down,lower.applyQuaternion(arm.quaternion.clone().invert()));
 return new THREE.Vector3(...q.hand).add(arm.position);
}
