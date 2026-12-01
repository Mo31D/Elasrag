import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Ground} from '../geo/surfaceGround';
import {wallCollider,type SolidCollider} from '../game/buildingCollision';
import {hillsFrame,hillsPoint,hillsPumps,hillsShop,hillsSign,HILLS_CLEARANCE} from '../geo/hillsStationPlan';
export function buildHillsStation(ground:Ground){
 const group=new THREE.Group();group.name='Hills BP – reference forecourt';
 const root=new THREE.Group();root.position.set(hillsFrame.x,Math.max(.45,ground(...hillsPoint(0,0)))+.10,hillsFrame.z);root.rotation.y=hillsFrame.yaw;group.add(root);
 const mats:THREE.Material[]=[],geos:THREE.BufferGeometry[]=[],textures:THREE.Texture[]=[],colliders:SolidCollider[]=[];
 const mat=(color:number,roughness=.8)=>{const m=new THREE.MeshStandardMaterial({color,roughness});mats.push(m);return m;};
 const white=mat(0xe5e5d9),green=mat(0x008b59,.42),darkGreen=mat(0x00693c,.55),concrete=mat(0xa7a399),black=mat(0x24282a),glass=mat(0x415761,.26),steel=mat(0xa4adaf,.45),yellow=mat(0xd6b93a),stone=mat(0xb1afa1),light=mat(0xfaf5d5);
 const add=(geo:THREE.BufferGeometry,m:THREE.Material,parent=root)=>{geos.push(geo);const mesh=new THREE.Mesh(geo,m);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;};
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,parent=root)=>{const a=add(new THREE.BoxGeometry(w,h,d),m,parent);a.position.set(x,y,z);return a;};
 const rod=(a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material,parent=root)=>{const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,d.length(),7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);add(g,m,parent);};
 const floor=(u:number,d:number)=>Math.max(.45,ground(...hillsPoint(u,d)))+.08-root.position.y;
 const solid=(u:number,d:number,w:number,depth:number,y:number)=>{colliders.push(wallCollider(hillsPoint(u-w/2,d),hillsPoint(u+w/2,d),depth,root.position.y+y,root.position.y+y));};
 // Branding drawn once into an atlas-free reusable texture; approximates the supplied historical BP livery.
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d')!;
 ctx.fillStyle='#eeeeDF';ctx.fillRect(0,0,256,256);
 for(const [r,r2,color,shift] of [[110,49,'#149b4c',0],[85,39,'#8bc640',.1],[62,24,'#f5db28',.2],[39,17,'#fffde5',0]] as [number,number,string,number][]){
  ctx.beginPath();for(let i=0;i<36;i++){const a=i*Math.PI/18+shift,radius=i%2===0?r:r2,x=128+Math.cos(a)*radius,y=128+Math.sin(a)*radius;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fillStyle=color;ctx.fill();
 }
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const logoMat=new THREE.MeshBasicMaterial({map:tex});mats.push(logoMat);
 const logo=(x:number,y:number,z:number,size:number,yaw=0)=>{const o=add(new THREE.PlaneGeometry(size,size),logoMat);o.position.set(x,y,z);o.rotation.y=yaw;};
 const label=(value:string,w:number,h:number,x:number,y:number,z:number,bg='#008653',fg='#ffffff',yaw=0)=>{
  const c=document.createElement('canvas');c.width=384;c.height=96;const ctx=c.getContext('2d')!;ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 48px Arial';ctx.fillStyle=fg;ctx.fillText(value,192,48,360);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);const m=new THREE.MeshBasicMaterial({map:t});mats.push(m);const a=add(new THREE.PlaneGeometry(w,h),m);a.position.set(x,y,z);a.rotation.y=yaw;
 };
 const W=hillsFrame.length,D=hillsFrame.depth,underside=Math.max(...hillsPumps.map(p=>floor(p.u,p.d)))+HILLS_CLEARANCE;
 // A thin, open canopy, with fascia on every edge (especially the road-facing long edge).
 box(W,.32,D,0,underside+.16,0,white);
 for(const side of [-1,1]){
  box(W-.15,.40,.13,0,underside+.24,side*(D/2+.045),green);
  rod(new THREE.Vector3(-W/2+.24,underside+.24,side*(D/2+.12)),new THREE.Vector3(W/2-.24,underside+.24,side*(D/2+.12)),.14,green);
  box(.13,.40,D-.10,side*(W/2+.045),underside+.24,0,green);
  box(W,.085,.17,0,underside+.47,side*(D/2+.05),white);
  box(.17,.085,D,side*(W/2+.05),underside+.47,0,white);
  logo(0,underside+.26,side*(D/2+.13),.98,side<0?Math.PI:0);
  logo(side*(W/2+.13),underside+.26,0,.85,side*Math.PI/2);
 }
 label('3.8m',.68,.20,-2.3,underside-.12,D/2+.05,'#e6cd39','#292c20');
 for(const u of [-6.8,-2.2,2.2,6.8])for(const d of [-1.65,1.65])box(.62,.045,.34,u,underside-.025,d,light);
 for(const {u,d} of hillsPumps){
  const y=floor(u,d);box(1.65,.15,1.85,u,y+.075,d,concrete);
  box(.23,underside-y-.12,.27,u,y+(underside-y+.12)/2,d,white);
  solid(u,d,.27,.27,underside);
  for(const side of [-1,1]){
   const x=u+side*.48,py=floor(x,d+.06);
   box(.60,1.32,.43,x,py+.81,d+.12,white);
   box(.56,.47,.46,x,py+.44,d+.12,green);
   box(.53,.36,.09,x,py+1.12,d+.39,black);
   box(.28,.12,.025,x,py+1.16,d+.45,steel);
   box(.12,.11,.03,x-.15,py+.96,d+.45,yellow);
   box(.12,.11,.03,x+.15,py+.96,d+.45,darkGreen);
   for(const s of [-1,1]){
    const xx=x+s*.35,points=[new THREE.Vector3(xx,py+1.02,d+.14),new THREE.Vector3(xx+s*.15,py+.27,d+.23),new THREE.Vector3(xx+s*.11,py+.28,d+.50),new THREE.Vector3(xx,py+.86,d+.41)];
    const curve=new THREE.CatmullRomCurve3(points);add(new THREE.TubeGeometry(curve,9,.023,5,false),black);
    box(.085,.20,.09,xx,py+.89,d+.40,s===1?green:black);
   }
   solid(x,d+.12,.64,.5,py+1.47);
  }
 }
 const shop=hillsShop,sy=Math.max(...[-7,0,7].map(u=>floor(u,shop.d))),front=shop.d+shop.depth/2;
 const foundation=Math.min(sy-.08,...[-shop.width/2,shop.width/2].flatMap(u=>[-shop.depth/2,shop.depth/2].map(d=>floor(u,shop.d+d))))-.12;
 box(shop.width,sy-foundation,shop.depth,shop.u,(sy+foundation)/2,shop.d,stone);
 box(shop.width,2.93,shop.depth,shop.u,sy+1.465,shop.d,stone);
 box(shop.width+.25,.18,shop.depth+.25,0,sy+3.02,shop.d,white);
 box(10.9,.62,.11,.45,sy+2.61,front+.08,green);
 label('shop',3.8,.55,.45,sy+2.61,front+.15);
 label('HILLS',2.2,.46,-6.95,sy+2.48,front+.12,'#e4e4d8','#34783c');
 for(const u of [-4.3,-2.1,.1,2.3,4.5]){
  box(1.95,1.48,.10,u,sy+1.35,front+.10,white);
  box(1.78,1.34,.06,u,sy+1.35,front+.18,glass);
  box(.055,1.34,.035,u,sy+1.35,front+.23,white);
  box(1.78,.06,.035,u,sy+1.35,front+.23,white);
 }
 box(1.04,2.18,.13,6.45,sy+1.09,front+.10,white);box(.88,1.98,.06,6.45,sy+1.10,front+.19,glass);box(.045,.26,.055,6.75,sy+1.02,front+.24,steel);
 solid(0,shop.d,shop.width,shop.depth,sy+3.11);
 const {u:su,d:sd}=hillsSign,py=floor(su,sd);
 box(.44,.18,.65,su,py+.09,sd,concrete);box(.15,2.99,.16,su,py+1.5,sd,steel);
 box(1.32,2.34,.23,su,py+2.86,sd,white);logo(su,py+3.48,sd+.13,1.12);
 label('shop',1.28,.36,su,py+2.78,sd+.13);
 label('Unleaded',1.28,.34,su,py+2.41,sd+.13,'#197e44');
 label('Diesel',1.28,.34,su,py+2.05,sd+.13,'#197e44');
 label('ultimate',1.28,.30,su,py+1.74,sd+.13,'#e0d347','#285e42');
 solid(su,sd,1.32,.26,py+4.03);
 // Keep the roof open beneath: only columns, pumps, shop and sign are ground obstacles.
 group.updateMatrixWorld(true);const bins=new Map<THREE.Material,THREE.BufferGeometry[]>();
 group.traverse(o=>{if(o instanceof THREE.Mesh){const src=o.geometry as THREE.BufferGeometry,g=src.index?src.toNonIndexed():src.clone();g.applyMatrix4(o.matrixWorld);const m=o.material as THREE.Material,arr=bins.get(m)??[];arr.push(g);bins.set(m,arr);}});
 group.clear();geos.forEach(g=>g.dispose());geos.length=0;
 for(const [m,arr] of bins){const g=mergeGeometries(arr);arr.forEach(x=>x.dispose());if(g){geos.push(g);const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;group.add(o);}}
 return {group,colliders,dispose(){geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
