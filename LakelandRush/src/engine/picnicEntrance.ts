import * as THREE from 'three';
import {PICNIC_ENTRANCE_DISPLAYS} from '../game/picnicLayout';

export function createPicnicEntranceDisplays(){
 const group=new THREE.Group();group.name='Picnic entrance wall retail displays';
 const anchors:THREE.Object3D[]=[];
 const cube=new THREE.BoxGeometry(1,1,1);
 const wood=new THREE.MeshStandardMaterial({color:0x92613d,roughness:.82});
 const backing=new THREE.MeshStandardMaterial({color:0x6c4731,roughness:.88});
 const rail=new THREE.MeshStandardMaterial({color:0xb78859,roughness:.77});
 const cabinet=new THREE.MeshStandardMaterial({color:0x304940,roughness:.84});
 const box=(parent:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,material:THREE.Material)=>{
  const part=new THREE.Mesh(cube,material);part.position.set(x,y,z);part.scale.set(w,h,d);parent.add(part);return part;
 };
 for(const unit of PICNIC_ENTRANCE_DISPLAYS){
  const stand=new THREE.Group();stand.name=unit.id;group.add(stand);
  const x=(unit.left+unit.right)/2,w=unit.right-unit.left,face=unit.front;
  box(stand,x,(unit.height+.16)/2,-.201,w,unit.height-.16,.033,backing);
  box(stand,x,.105,face+.153,w,.21,.288,cabinet);
  for(const side of [-1,1])box(stand,x+side*(w/2-.022),unit.height*.50,face+.147,.044,unit.height,.30,wood);
  for(let row=0;row<unit.rows.length;row++){
   const cfg=unit.rows[row];
   const shelfY=.29+row*.34;
   box(stand,x,shelfY,face+.147,w,.042,.30,wood);
   box(stand,x,shelfY+.014,face+.002,w,.056,.026,rail);
   const usable=w-.30;
   for(let col=0;col<cfg.count;col++)for(let rank=0;rank<2;rank++){
    // Stagger the shelves so cards, packages and soft toys read at a glance.
    // These are slot-backed display pieces, not claims about current stock.
    if(rank===1&&(cfg.kind==='soft_toys'||(col+row)%5===0))continue;
    const a=new THREE.Object3D();
    a.name='slot__'+unit.id+'-r'+(row+1)+'-c'+(col+1)+'-b'+rank;
    a.position.set(x+usable*((col+.50)/cfg.count-.5)+(rank===1?.037:0),shelfY+.024,face+.079+rank*.135);
    a.rotation.y=Math.PI+((col*3+row)%7-3)*.027;
    a.userData.zone=unit.id;a.userData.categoryHint=cfg.kind;
    anchors.push(a);
   }
  }
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=64;
  const ctx=canvas.getContext('2d');
  if(ctx){
   ctx.fillStyle='#354d41';ctx.fillRect(0,0,384,64);ctx.strokeStyle='#c9af7b';ctx.strokeRect(5,5,374,54);
   ctx.font='bold 25px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff2d9';ctx.fillText(unit.label,192,33);
   const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
   const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w-.14,1.68),.175),new THREE.MeshBasicMaterial({map}));
   sign.rotation.y=Math.PI;sign.position.set(x,unit.height-.11,-.228);stand.add(sign);
  }
 }
 return {group,anchors};
}

export function createPicnicDoorstep(){
 // Room-local and deliberately low-detail. It does not mount or render the full
 // exterior scene and is visible only through the existing central doorway.
 const g=new THREE.Group();g.name='Picnic doorstep and road preview';
 const boxGeo=new THREE.BoxGeometry(1,1,1);
 const mat=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.93});
 const paving=mat(0x9e9a8b),joins=mat(0x898575),steps=mat(0xb2ac9a),asphalt=mat(0x555a58),farFootway=mat(0x928e7e),grass=mat(0x7a8667),lake=mat(0x687f80),line=mat(0xb2a164),rubber=mat(0x333831);
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>{
  const o=new THREE.Mesh(boxGeo,m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o;
 };
 box(0,-.064,1.25,18,.108,2.5,paving);
 for(const z of [.68,1.50,2.30])box(0,-.008,z,18,.003,.015,joins);
 for(let x=-8;x<=8;x+=.82)box(x,-.008,1.2,.014,.003,2.40,joins);
 box(0,-.030,2.49,18,.16,.17,steps);
 box(0,-.143,5.38,23,.13,5.68,asphalt);
 for(const z of [2.91,3.11])box(0,-.075,z,22,.007,.075,line);
 box(0,-.084,8.9,23,.10,1.3,farFootway);
 box(0,-.14,13.7,35,.12,8.33,grass);
 box(0,-.22,28,55,.12,20,lake);
 box(0,.008,-.40,1.49,.016,.47,rubber);
 // Keep the near doorway legible in the absence of the outside terrain.
 for(const x of [-3.1,3.1]){
  box(x,.027,.69,1.65,.046,.57,steps);
 }
 return g;
}

export function createPicnicHeldGrip(){
 const group=new THREE.Group();group.name='Picnic camera-relative held ice cream';group.visible=false;
 const hand=new THREE.Group();hand.name='Picnic first-person hand and sleeve';group.add(hand);
 const skin=new THREE.MeshStandardMaterial({color:0xc2916d,roughness:.85});
 const fabric=new THREE.MeshStandardMaterial({color:0x375e55,roughness:.9});
 const seam=new THREE.MeshStandardMaterial({color:0x263f38,roughness:.95});
 const pill=new THREE.SphereGeometry(1,10,8);
 const ellipsoid=(xyz:[number,number,number],whd:[number,number,number],m:THREE.Material)=>{const o=new THREE.Mesh(pill,m);o.position.set(...xyz);o.scale.set(...whd);hand.add(o);return o;};
 const a=new THREE.Vector3(.055,.022,.031),b=new THREE.Vector3(.30,-.21,.12),dir=b.clone().sub(a);
 const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.035,.048,dir.length(),10),fabric);
 sleeve.position.copy(a).addScaledVector(dir,.5);sleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize().negate());hand.add(sleeve);
 const cuff=ellipsoid([.067,.012,.035],[.034,.030,.032],seam);cuff.rotation.z=-.49;
 const palm=ellipsoid([.037,.035,.025],[.035,.041,.024],skin);palm.rotation.z=-.27;
 for(let i=0;i<3;i++){
  const finger=ellipsoid([.004+i*.006,.023+i*.016,.040+i*.002],[.024,.0095,.012],skin);finger.rotation.z=.23;
 }
 const thumb=ellipsoid([.031,.064,.042],[.013,.026,.013],skin);thumb.rotation.z=-.52;
 return {group,hand};
}
