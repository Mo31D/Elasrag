import * as THREE from 'three';
import publicRealm from '../data/waterhead-public-realm.json';
import {picnicFrame,type Seat} from '../game/leisure';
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
 for(const side of [-1,1]){const h=new THREE.Group();h.position.x=side*.82;group.add(h);leaves.push(h);const x=-side*.39;box(h,.70,2.45,.035,x,1.40,0,glass);for(const e of [-1,1])box(h,.06,2.65,.075,x+e*.37,1.435,0,green);for(const y of [.15,1.1,2.73])box(h,.79,.07,.075,x,y,0,green);box(h,.035,.20,.08,-side*.65,1.13,.06,green);}
 box(group,4,.07,4.3,0,.04,-2,floor);box(group,2.8,1.05,.65,0,.60,-2.55,counter);box(group,2.95,.08,.78,0,1.16,-2.55,green);
 const seats:Seat[]=[1.81,6.845].map((u,i)=>({...f.at(u,-.61),id:'picnic-'+i,ground:base,height:.52,yaw:f.yaw+Math.PI}));
 return {group,frame:f,base,seats,setDoor(open:number){leaves[0].rotation.y=open*1.35;leaves[1].rotation.y=-open*1.35;},dispose(){owned.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());group.removeFromParent();}};
}
export function createIceCream(){const root=new THREE.Group(),a=new THREE.MeshStandardMaterial({color:0xc58a49}),b=new THREE.MeshStandardMaterial({color:0xffe6b2});const cone=new THREE.Mesh(new THREE.ConeGeometry(.046,.16,12),a),scoop=new THREE.Mesh(new THREE.SphereGeometry(.061,12,8),b);cone.rotation.z=Math.PI;cone.position.y=.04;scoop.position.y=.132;root.add(cone,scoop);root.visible=false;return {root,scoop,dispose(){root.removeFromParent();cone.geometry.dispose();scoop.geometry.dispose();a.dispose();b.dispose();}};}
