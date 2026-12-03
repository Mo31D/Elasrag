import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {productForSlot} from '../data/picnicCatalogue';

const SCALE:Readonly<Record<string,readonly [number,number,number]>>={
 bottles:[.067,.22,.071],chilled_food:[.104,.13,.088],
 books_maps:[.12,.030,.145],local_packaged:[.099,.073,.11],
 hats:[.14,.068,.12],soft_toys:[.118,.135,.112],
 accessories:[.086,.082,.083],souvenir_packaged:[.11,.095,.09],
 games_and_textiles:[.13,.047,.122],mugs:[.080,.098,.083],
 keyrings:[.055,.070,.032],magnets:[.047,.047,.023],postcards:[.111,.148,.024],
};
const PALETTE=[0xb69b71,0x52687a,0x7a512f,0xb16654,0x788f77,0xbbb2a1,0xc9ae71,0x5e877d,0x853f47];
const mintWrappers:Record<string,number>={
 'slot__rear-treats-and-guides-r3-c04':0xe5e6da,
 'slot__rear-treats-and-guides-r3-c05':0x754134,
 'slot__rear-treats-and-guides-r3-c06':0x752738,
};

// Lightweight, deliberately unbranded shelf placeholders. Only the three
// pilot packages have stable assignments; catalogue copy/links live in the UI.
export function layoutPicnicSampleStock(anchors:readonly THREE.Object3D[]) {
 const group=new THREE.Group();
 group.name='Sample products at accessible shelf slots';
 const cases:THREE.Object3D[]=[], bottles:THREE.Object3D[]=[], soft:THREE.Object3D[]=[], bear:THREE.Object3D[]=[], hats:THREE.Object3D[]=[];
 for(const a of anchors){
  const cat=String(a.userData.categoryHint??'');
  const idx=[...a.name].reduce((v,k)=>(v*31+k.charCodeAt(0))>>>0,0);
  if(!SCALE[cat])continue;
  // In compacted linear modules use every other display point for the
  // placeholder layer, not for fixture geometry or future catalogue IDs.
  const col=Number(a.name.match(/-c(\d+)$/)?.[1]);
  if(['right-near-entrance','right-corner-white-slatwall','rear-left-accessories'].includes(a.userData.zone)&&Number.isFinite(col)&&col%2===0)continue;
  (cat==='bottles'||cat==='mugs'?bottles:cat==='soft_toys'?(idx%3===0?bear:soft):cat==='hats'?hats:cases).push(a);
 }
 const mat=new THREE.MeshStandardMaterial({roughness:.78});
 const labelMat=new THREE.MeshStandardMaterial({roughness:.86});
 const dummy=new THREE.Object3D(), color=new THREE.Color(), offset=new THREE.Vector3();
 const batch=(set:THREE.Object3D[],geo:THREE.BufferGeometry,labels:boolean)=>{
  if(!set.length){geo.dispose();return;}
  const mesh=new THREE.InstancedMesh(geo,mat,set.length);mesh.userData.productIds=set.map(a=>productForSlot(String(a.userData.zone??''),String(a.userData.categoryHint??''),a.name)?.id??null);
  const label=labels?new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),labelMat,set.length):null;
  set.forEach((a,i)=>{
   const cat=String(a.userData.categoryHint);
   const mint=mintWrappers[a.name];
   const [w,h,d]=mint?[.10,.045,.105]:SCALE[cat];
   dummy.quaternion.copy(a.quaternion);dummy.position.copy(a.position);dummy.position.y+=h*.52;
   dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   const idx=[...a.name].reduce((v,k)=>(v*31+k.charCodeAt(0))>>>0,0)%PALETTE.length;
   mesh.setColorAt(i,color.setHex(mint??PALETTE[idx]));
   if(label){
    const lw=w*.68,lh=h*.42;
    offset.set(0,0,d*.43).applyQuaternion(a.quaternion);dummy.position.add(offset);
    dummy.scale.set(lw,lh,.014);dummy.updateMatrix();label.setMatrixAt(i,dummy.matrix);
    label.setColorAt(i,color.setHex(mint?0xbf9a55:0xe8e3d6));
   }
  });
  group.add(mesh);if(label)group.add(label);
 };
 batch(cases,new THREE.BoxGeometry(1,1,1),true);
 batch(bottles,new THREE.CylinderGeometry(.34,.50,1,8),false);
 const plush=[
  new THREE.SphereGeometry(.40,7,5).scale(.83,.70,.8).translate(0,-.20,0),
  new THREE.SphereGeometry(.27,7,5).scale(.96,.90,.88).translate(0,.19,.04),
  ...[-1,1].map(side=>new THREE.SphereGeometry(.20,6,4).scale(.38,1,.43).rotateZ(side*.23).translate(side*.14,.44,.01)),
 ];
 const teddyParts=[...plush.slice(0,2),
  ...[-1,1].map(side=>new THREE.SphereGeometry(.13,7,5).scale(1,1,.62).translate(side*.17,.39,-.01)),
  new THREE.SphereGeometry(.13,7,5).scale(1,.69,.77).translate(0,.165,.223)
 ];
 const teddy=mergeGeometries(teddyParts);
 const toy=mergeGeometries(plush);
 for(const part of new Set([...plush,...teddyParts]))part.dispose();
 batch(bear,teddy,false);
 batch(soft,toy,false);
 const brims=[new THREE.CylinderGeometry(.46,.49,.14,10).translate(0,-.28,0),new THREE.CylinderGeometry(.29,.36,.47,10).translate(0,.02,0)];
 const hat=mergeGeometries(brims);for(const part of brims)part.dispose();
 batch(hats,hat,false);
 return group;
}
