import * as THREE from 'three';
import publicRealm from '../data/waterhead-public-realm.json';
import {picnicFrame,solveArm,type Seat} from '../game/leisure';
import type {RunnerRig} from './models';
import {DEFAULT_ICE,flavour,type IceOrder,type FlavourId} from '../data/picnicCatalogue';
import {createPicnicMenuBoard,PICNIC_MENU_ASSET} from './picnicMenuBoard';
import {acquireFlavour} from './picnicFlavourModels';
export type PicnicShop=ReturnType<typeof createPicnicShop>;
export function waterfrontSeats(ground:(x:number,z:number)=>number):Seat[]{return publicRealm.furniture.filter(f=>f.kind==='bench').map(f=>({id:'bench-'+f.id,x:f.point[0],z:f.point[1],ground:ground(f.point[0],f.point[1]),height:.518,yaw:Math.PI-.47}));}
export function createPicnicShop(model:THREE.Object3D,b:{cx:number;cz:number;pts:readonly (readonly number[])[]},base:number){
 const f=picnicFrame(b.cx,b.cz,b.pts),center=f.width/2,owned:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const group=new THREE.Group();model.updateMatrixWorld(true);const v=new THREE.Vector3();
 // Replace only the original lower doorway, not the upper gable or the authored facade.
 model.traverse(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material)||!['Glazing','Painted forest green'].includes(o.material.name))return;const g=o.geometry,p=g.getAttribute('position'),idx=g.index,keep:number[]=[];let removed=false;
 for(let i=0;i+2<(idx?.count??p.count);i+=3){const ids=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);const door=ids.every(j=>{v.set(p.getX(j),p.getY(j),p.getZ(j)).applyMatrix4(o.matrixWorld);const q=f.local(v.x,v.z);return Math.abs(q.u-center)<=.835&&q.d>=.065&&q.d<=.185&&v.y-base>=.09&&v.y-base<=2.775;});if(door)removed=true;else keep.push(...ids);}if(removed){const copy=g.clone();copy.setIndex(keep);copy.clearGroups();o.geometry=copy;owned.push(copy);}});
 const green=new THREE.MeshStandardMaterial({color:0x264b39,roughness:.65}),glass=new THREE.MeshStandardMaterial({color:0x577970,roughness:.30,metalness:.12});materials.push(green,glass);
 const box=(g:THREE.Group,w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material)=>{const geo=new THREE.BoxGeometry(w,h,d);owned.push(geo);const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);};
 const p=f.at(center,.10);group.position.set(p.x,base,p.z);group.rotation.y=Math.atan2(-f.uz,f.ux);const leaves:THREE.Group[]=[];
 const menu=createPicnicMenuBoard(f.width,import.meta.env.BASE_URL+PICNIC_MENU_ASSET);group.add(menu.root);
 for(const side of [-1,1]){const h=new THREE.Group();h.position.x=side*.82;group.add(h);leaves.push(h);const x=-side*.39;box(h,.70,2.45,.035,x,1.40,0,glass);for(const e of [-1,1])box(h,.06,2.65,.075,x+e*.37,1.435,0,green);for(const y of [.15,1.1,2.73])box(h,.79,.07,.075,x,y,0,green);box(h,.035,.20,.08,-side*.65,1.13,.06,green);}
 // The separate interior owns all fixtures and the seller, including during purchases.
 const seats:Seat[]=[1.81,6.845].map((u,i)=>({...f.at(u,-.61),id:'picnic-'+i,ground:base,height:.52,yaw:f.yaw+Math.PI}));
 return {model,group,frame:f,base,seats,setDoor(open:number){leaves[0].rotation.y=open*1.35;leaves[1].rotation.y=-open*1.35;},dispose(){menu.dispose();owned.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());group.removeFromParent();}};
}
export function createIceCream(initial:IceOrder=DEFAULT_ICE){
 const root=new THREE.Group(),a=new THREE.MeshStandardMaterial({color:0xc58a49,roughness:.93}),cupMat=new THREE.MeshStandardMaterial({color:0xece8dc,roughness:.72});
 const cone=new THREE.Mesh(new THREE.ConeGeometry(.048,.17,24),a);cone.rotation.z=Math.PI;cone.position.y=.045;
 const cup=new THREE.Mesh(new THREE.CylinderGeometry(.062,.045,.095,24),cupMat);cup.position.y=.05;
 const scoops=Array.from({length:3},()=>new THREE.Mesh(new THREE.SphereGeometry(.065,24,16),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96})));
 const scoop=scoops[0];root.add(cone,cup,...scoops);root.visible=false;
 let order=initial,fraction=1,generation=0,disposed=false;
 let authoredCone:THREE.Group|undefined,authoredScoops:THREE.Group[]=[];
 let leases:ReturnType<typeof acquireFlavour>[]=[];
 function clearAuthored(){generation++;authoredCone?.removeFromParent();authoredCone=undefined;for(const g of authoredScoops)g.removeFromParent();authoredScoops=[];for(const lease of leases)lease.release();leases=[];root.userData.authoredFlavours=undefined;}
 function paint(mesh:typeof scoop,id:FlavourId){
   const f=flavour(id),p=mesh.geometry.getAttribute('position'),col=new Float32Array(p.count*3),base=new THREE.Color(f.color),accent=new THREE.Color(f.accent),c=new THREE.Color();
   for(let i=0;i<p.count;i++){const v=Math.sin(p.getX(i)*363+p.getY(i)*271+p.getZ(i)*179)*43758.5453;const n=v-Math.floor(v);c.copy(base).lerp(accent,n>.87?.78:n*.15);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
   mesh.geometry.setAttribute('color',new THREE.BufferAttribute(col,3));
 }
 function setMelt(value:number){
   fraction=value;const n=order.flavours.length,real=authoredScoops.length===n;
   cone.visible=order.vessel==='cone'&&!authoredCone;cup.visible=order.vessel==='tub';
   if(authoredCone)authoredCone.visible=order.vessel==='cone';
   for(let i=0;i<3;i++){const m=scoops[i],stack=(i===0?n-1:i-1);
    m.visible=i<n&&!real;m.scale.setScalar(fraction);
    const center=real?(order.vessel==='cone'?.110+.022*fraction:.095+.037*fraction):.095+.037*fraction;
    m.position.y=center+stack*(real?.060:.087)*fraction;
    const g=authoredScoops[i];if(g){g.position.copy(m.position);g.scale.setScalar(fraction);}
   }
 }
 function setOrder(next:IceOrder,useAuthored=false){
  clearAuthored();order={flavours:[...next.flavours],vessel:next.vessel};
  paint(scoop,order.flavours[order.flavours.length-1]);for(let i=1;i<order.flavours.length;i++)paint(scoops[i],order.flavours[i-1]);setMelt(1);
  if(!useAuthored||disposed)return;
  const ticket=generation,ids=[order.flavours[order.flavours.length-1],...order.flavours.slice(0,-1)];
  const unique=new Map([...new Set(ids)].map(id=>[id,acquireFlavour(id)]));leases=[...unique.values()];
  void Promise.all(ids.map(id=>unique.get(id)!.ready)).then(models=>{
   if(disposed||ticket!==generation)return;
   authoredScoops=models.map(m=>m.scoop.clone(true));for(const g of authoredScoops)root.add(g);
   if(order.vessel==='cone'){authoredCone=models[models.length-1].cone.clone(true);authoredCone.position.y=.045;root.add(authoredCone);}
   root.userData.authoredFlavours=order.flavours.join(',');setMelt(fraction);
  }).catch(error=>{if(!disposed&&ticket===generation){console.warn('Authored ice cream unavailable; using fallback',error);clearAuthored();setMelt(fraction);}});
 }
 setOrder(initial);
 return {root,scoop,setOrder,setMelt,get radius(){return authoredScoops.length===order.flavours.length?.04:.065;},dispose(){if(disposed)return;disposed=true;clearAuthored();root.removeFromParent();for(const m of [cone,cup,...scoops]){m.geometry.dispose();m.material.dispose();}}};
}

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
