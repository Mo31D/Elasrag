import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {BuildingFeature} from '../types/game';
import {buildingGrades,triangleGround,type Ground} from '../geo/surfaceGround';
import {streetEdge} from '../geo/blackSheepStreet';
import {innLakeWing,INN_LAKE_FRONT,INN_LAKE_RETURN,innLocalPoint,innFrontLevel,innTerraceHeight,innStepHeight,INN_ENTRANCE_U,INN_TERRACE_DEPTH} from '../geo/waterheadInnPlan';
import {wallCollider,type SolidCollider,type Point} from '../game/buildingCollision';
export const WATERHEAD_INN_ID=423874287;
// A single mapped footprint includes the historic two-storey inn and its lower extensions.
export function buildWaterheadInn(b:BuildingFeature,ground:Ground,stoneSource:THREE.MeshStandardMaterial,slate:THREE.MeshStandardMaterial){
 const group=new THREE.Group();group.name='The Waterhead Inn - Lake Road and lakeside photo frontages';
 const materials:THREE.Material[]=[],geos:THREE.BufferGeometry[]=[],textures:THREE.Texture[]=[],colliders:SolidCollider[]=[];
 const m=(color:number,roughness=.85)=>{const a=new THREE.MeshStandardMaterial({color,roughness});materials.push(a);return a;};
 const stone=stoneSource.clone();stone.color.set(0xb5b2aa);materials.push(stone);
 const cream=m(0xe9e7df),trim=m(0xf0eee7),sill=m(0x88867b),glass=m(0x34454b,.25),iron=m(0x343a3b,.6),whiteRail=m(0xe4e4d9,.65),door=m(0x535d55),black=m(0x242a2b),leaf=m(0x53633b),pot=m(0x6e5847);
 const grades=buildingGrades(b,ground),base=grades.high,low=3.65,eaves=6.55;
 const lakeEdge=streetEdge(b,INN_LAKE_FRONT),gardenEdge=streetEdge(b,8);
 const lakeBase=innFrontLevel(lakeEdge,ground,INN_ENTRANCE_U),gardenBase=innFrontLevel(gardenEdge,ground);
 // Grade the building volume from its lake elevation to the higher rear, rather than raising the entire hotel.
 const datum=(x:number,z:number)=>{const t=THREE.MathUtils.clamp((z+342)/10,0,1),front=THREE.MathUtils.lerp(lakeBase,gardenBase,t),rear=THREE.MathUtils.clamp((x-110)/11,0,1);return THREE.MathUtils.lerp(front,base,rear);};
 const walkGeos:THREE.BufferGeometry[]=[];
 const ring=b.pts.map(([x,z])=>[x+b.cx,z+b.cz] as Point);
 const add=(g:THREE.BufferGeometry,mat:THREE.Material,parent=group)=>{geos.push(g);const mesh=new THREE.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;};
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material,parent=group)=>{if(Math.min(w,h,d)<=0)return;const a=add(new THREE.BoxGeometry(w,h,d),mat,parent);a.position.set(x,y,z);return a;};
 const rod=(a:THREE.Vector3,c:THREE.Vector3,r:number,mat:THREE.Material,parent=group)=>{const d=c.clone().sub(a);if(d.length()<.001)return;const g=new THREE.CylinderGeometry(r,r,d.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate((a.x+c.x)/2,(a.y+c.y)/2,(a.z+c.z)/2);add(g,mat,parent);};
 const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
 const extrude=(points:Point[],bottom:number,top:number,mat:THREE.Material,foundation=false)=>{
  const shape=new THREE.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:top-bottom,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,bottom,0);
  const p=g.getAttribute('position');for(let i=0;i<p.count;i++){const y=p.getY(i);if(!foundation||y>bottom+.01)p.setY(i,y+datum(p.getX(i),p.getZ(i))-base);}
  g.computeVertexNormals();add(g,mat);
 };
 const main=[...ring.slice(8,17),[108.7,-351.1] as Point,ring[7]];
 // Full footprint foundation and one-storey wings, then a connected upper floor.
 extrude(ring,Math.min(base-2.2,grades.low-.35,lakeBase-.35,gardenBase-.35),base+low,stone,true);
 extrude(main,base+low-.02,base+eaves,stone);
 const west=innLakeWing(b);extrude(west,base+low-.02,base+eaves,stone);
 const roof=(root:THREE.Group,w:number,d:number,h:number,y:number,z:number,hip=false)=>{
  const pos:number[]=[],uv:number[]=[];const a=[-w/2,y,z],b=[w/2,y,z],c=[w/2,y,z-d],d0=[-w/2,y,z-d],p=[0,y+h,z-(hip?d*.22:0)],q=[0,y+h,z-d+(hip?d*.22:0)];
  const tri=(a:number[],b:number[],c:number[])=>{pos.push(...a,...b,...c);uv.push(0,0,1,0,1,1);};
  tri(a,p,q);tri(a,q,d0);tri(b,c,q);tri(b,q,p);
  if(hip){tri(a,b,p);tri(c,d0,q);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,slate,root);
 };
 const rootFor=(i:number)=>{const e=streetEdge(b,i),root=new THREE.Group();const floor=i===6||i===7?lakeBase:i===8?gardenBase:datum(e.x,e.z);root.position.set(e.x,floor,e.z);root.rotation.y=e.yaw;group.add(root);return {root,e};};
 const sign=(root:THREE.Group,x:number,y:number,z:number,w:number,h:number)=>{
  const c=document.createElement('canvas');c.width=1024;c.height=230;const ctx=c.getContext('2d')!;ctx.fillStyle='#222426';ctx.fillRect(0,0,1024,230);ctx.fillStyle='#e4e2da';ctx.fillRect(0,0,135,230);ctx.fillRect(889,0,135,230);
  ctx.fillStyle='#f5f3e9';ctx.textAlign='center';ctx.font='bold 65px Arial';ctx.fillText('THE WATERHEAD INN',512,105,720);ctx.font='bold 24px Arial';ctx.fillText('A M B L E S I D E',512,153);
  ctx.fillStyle='#677d89';for(const u of [67,956]){ctx.beginPath();ctx.arc(u,105,32,0,Math.PI*2);ctx.fill();ctx.fillStyle='#b1c1c5';ctx.fillRect(u-19,98,38,6);ctx.fillStyle='#677d89';}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);const mat=new THREE.MeshBasicMaterial({map:t});materials.push(mat);box(w,h,.07,x,y,z-.035,black,root);const a=add(new THREE.PlaneGeometry(w,h),mat,root);a.position.set(x,y,z+.008);
 };
 const sash=(root:THREE.Group,x:number,y:number,w:number,h:number,arch=false)=>{
  if(!arch){box(w+.20,h+.20,.12,x,y,.035,sill,root);box(w,h,.10,x,y,.12,trim,root);box(w-.13,h-.13,.04,x,y,.19,glass,root);box(.055,h-.13,.045,x,y,.218,trim,root);box(w-.12,.055,.045,x,y,.218,trim,root);}
  else{const shape=(W:number,H:number)=>{const s=new THREE.Shape(),r=W/2;s.moveTo(-r,-H/2);s.lineTo(r,-H/2);s.lineTo(r,H/2-r);s.absarc(0,H/2-r,r,0,Math.PI,false);s.closePath();return s;};for(const [W,H,z,mat] of [[w+.23,h+.20,.065,sill],[w,h,.135,trim],[w-.14,h-.13,.198,glass]] as [number,number,number,THREE.Material][]){const a=add(new THREE.ShapeGeometry(shape(W,H)),mat,root);a.position.set(x,y,z);}box(w-.13,.055,.045,x,y+.10,.22,trim,root);}
  box(w+.28,.10,.25,x,y-h/2-.045,.10,sill,root);
 };
 const gable=(root:THREE.Group,w:number,rise:number,d:number)=>{const s=new THREE.Shape();s.moveTo(-w/2,eaves);s.lineTo(w/2,eaves);s.lineTo(0,eaves+rise);s.closePath();const a=add(new THREE.ShapeGeometry(s),stone,root);a.position.z=.025;roof(root,w+.28,d,rise,eaves,.12);for(const side of [-1,1])rod(v(side*(w/2+.14),eaves,.19),v(0,eaves+rise+.06,.19),.10,trim,root);};
 // Street-facing edges run from the southern gabled wing to the north extensions.
 for(const i of [11,12,13,14,15,16,17,18,19,20,0,1,27]){
  const {root,e}=rootFor(i),L=e.length;
  if(i>=11&&i<=16){
   if([12,13,15].includes(i))gable(root,Math.min(L-.2,i===13?5.5:6.0),i===12?2.15:1.72,3.7);
   const xs=i===12?[-1.45,1.45]:i===13?[-2.1,.4,2.5]:i===15?[-1.5,1.5]:L>5?[-L*.23,L*.23]:[0];
   for(const x of xs){sash(root,x,5.05,i===12?1.15:1.05,1.75,i===12);if(i!==14)sash(root,x,1.77,i===12?1.28:1.08,2.05,i===12);}
   if(i===13)sign(root,.1,3.22,.27,4.7,.88);
   if(i===14){ // Glazed hipped-roof vestibule, three broad entrance steps and white rails.
    const w=4.05,d=1.55;box(w,.42,d+.24,0,.21,d/2, sill,root);box(w,.25,.20,0,2.75,d,trim,root);
    for(const x of [-w/2,-.79,0,.79,w/2])box(.11,2.55,.11,x,1.49,d,trim,root);
    for(const x of [-1.43,-.40,.40,1.43])box(x*x>1?1.02:.71,2.15,.045,x,1.55,d+.012,glass,root);
    for(const s of [-1,1]){box(.09,2.35,d,s*w/2,1.45,d/2,glass,root);box(.13,2.6,.13,s*w/2,1.48,0,trim,root);}
    roof(root,w+.34,d+.34,.94,2.80,d+.22,true);
    for(let j=0;j<3;j++){const depth=.44+j*.34,h=.42-j*.14;box(w+.42+j*.32,h,depth,0,h/2,d+depth/2-.02,sill,root);const p=(u:number,z:number):Point=>[e.x+u*Math.cos(e.yaw)+z*Math.sin(e.yaw),e.z-u*Math.sin(e.yaw)+z*Math.cos(e.yaw)];const A=p(-w/2-.21-j*.16,d+depth/2-.02),B=p(w/2+.21+j*.16,d+depth/2-.02);colliders.push(wallCollider(A,B,depth,root.position.y+h,root.position.y+h));}
    for(const s of [-1,1]){for(let j=0;j<5;j++){const z=d+.08+j*.24;rod(v(s*2.14,.47-j*.075,z),v(s*2.14,1.25-j*.075,z),.024,whiteRail,root);}rod(v(s*2.14,1.27,d),v(s*2.14,.96,d+1.1),.036,whiteRail,root);}
   }
   if(i===12){ // External black fire staircase, along the facade rather than in the carriageway.
    const w=1.0,x=-L/2+.65;for(let j=0;j<13;j++){const u=x+j*.24,y=.24+j*.235;box(.29,.11,w,u,y,.62,iron,root);for(const z of [.12,1.12])rod(v(u,y,z),v(u,y+.90,z),.022,iron,root);}
    for(const z of [.12,1.12])rod(v(x,.99,z),v(x+3.05,3.80,z),.043,iron,root);box(1.05,.16,1.1,x+3.4,3.15,.62,iron,root);
   }
   if(i!==14&&i!==12)for(const x of [-L*.37,L*.37]){box(.22,.20,.23,x,1.40,.26,pot,root);const a=add(new THREE.SphereGeometry(.23,7,5),leaf,root);a.position.set(x,1.58,.28);}
  }else{
   box(L-.06,low-.14,.06,0,low/2,.047,cream,root);
   for(let x=-L/2+1.1;x<L/2-.6;x+=2.4)sash(root,x,1.65,1.0,1.48);
   if(i===20){sign(root,0,2.89,.18,5.7,.72);roof(root,L-.2,6.0,1.65,low,.06,true);}
   if(i===0)roof(root,L-.1,6.0,1.7,low,.08,true);
  }
 }
 // Lake-facing historic elevation: road-facing white joinery, projecting bays,
 // iron veranda, cross-gables and a low glazed bar. All measurements are photo estimates.
 const windowAt=(root:THREE.Group,x:number,y:number,w:number,h:number,z:number,arch=false)=>{
  const f=new THREE.Group();f.position.z=z;root.add(f);sash(f,x,y,w,h,arch);
 };
 const bay=(root:THREE.Group,x:number,w:number,depth:number,from:number,to:number,tall:boolean)=>{
  const y=(from+to)/2,h=to-from,front=w*.73;
  // Angled cheeks, solid plinth and projecting white cornices.
  box(w,.19,depth,x,from+.095,depth/2,trim,root);
  box(front,h,depth*.16,x,y,depth*.91,cream,root);
  for(const side of [-1,1]){
   const cheek=new THREE.Group();cheek.position.set(x+side*(w+front)/4,0,depth*.5);
   cheek.rotation.y=side*Math.atan2(depth,(w-front)/2);root.add(cheek);
   const width=Math.hypot((w-front)/2,depth);
   box(width,h,.11,0,y,0,cream,cheek);
   for(const yy of tall?[from+1.05,to-1.03]:[y])windowAt(cheek,0,yy,Math.min(width-.20,.72),tall?1.75:Math.min(1.68,h-.30),.07);
  }
  for(const yy of tall?[from+1.02,to-1.02]:[y]){
   for(const f of [-1,0,1])windowAt(root,x+f*front/3,yy,front/3-.07,tall?1.76:Math.min(1.73,h-.25),depth+.018);
  }
  if(tall)box(w+.05,.17,depth+.10,x,(from+to)/2,depth/2,trim,root);
  box(w+.20,.14,depth+.15,x,to+.045,depth/2,sill,root);
 };
 const veranda=(root:THREE.Group,x:number,w:number)=>{
  const d=1.65;
  box(w,.19,d,x,3.34,d/2,slate,root);
  box(w+.09,.09,.13,x,3.46,d,trim,root);
  for(let u=x-w/2+.12;u<=x+w/2+.01;u+=w/3.1){
   rod(v(u,.05,d-.09),v(u,3.36,d-.09),.043,iron,root);
   rod(v(u,2.77,d-.09),v(u+.27,3.34,d-.09),.025,iron,root);
  }
  for(const z of [d-.04]){
   for(const h of [3.53,4.34])rod(v(x-w/2,h,z),v(x+w/2,h,z),.026,iron,root);
   for(let u=x-w/2+.09;u<x+w/2;u+=.25)rod(v(u,3.53,z),v(u,4.34,z),.015,iron,root);
  }
 };
 const conservatory=(root:THREE.Group,x:number,w:number,d:number,e:ReturnType<typeof streetEdge>,entrance?:number)=>{
  const h=2.88;
  box(w,.08,d,x,.04,d/2,sill,root);
  const left=x-w/2,right=x+w/2,doorHalf=.79;
  if(entrance===undefined)box(w,h-.28,.12,x,h/2,d-.04,glass,root);
  else{
   for(const [a,b] of [[left,entrance-doorHalf],[entrance+doorHalf,right]])box(b-a,h-.28,.12,(a+b)/2,h/2,d-.04,glass,root);
   // Dark recessed entry, open-looking pair of framed glass doors and pale header.
   box(1.58,2.27,.06,entrance,1.18,d-.35,black,root);
   for(const side of [-1,1]){
    const u=entrance+side*.67;box(.15,2.35,.13,u,1.20,d+.04,trim,root);
    box(.31,2.10,.045,entrance+side*.61,1.20,d-.14,glass,root);
    box(.035,.28,.08,entrance+side*.45,1.05,d-.10,iron,root);
   }
   box(1.75,.13,.17,entrance,2.36,d+.06,trim,root);
   box(2.30,.43,.11,entrance,2.62,d+.085,cream,root);
   sign(root,entrance,2.62,d+.16,2.16,.39);
  }
  for(const side of [-1,1]){
   box(.11,h-.28,d,x+side*w/2,h/2,d/2,glass,root);
   for(let z=.15;z<d;z+=.70)box(.085,h-.10,.085,x+side*w/2,h/2,z,trim,root);
  }
  for(let u=x-w/2;u<=x+w/2+.01;u+=w/Math.ceil(w/.84))if(entrance===undefined||Math.abs(u-entrance)>.82)box(.095,h-.10,.12,u,h/2,d+.035,trim,root);
  for(const yy of [.24,1.0,2.23,2.71]){if(entrance===undefined||yy>2.4)box(w,.085,.12,x,yy,d+.045,trim,root);else for(const [a,b] of [[left,entrance-doorHalf],[entrance+doorHalf,right]])box(b-a,.085,.12,(a+b)/2,yy,d+.045,trim,root);}
  box(w+.25,.21,d+.19,x,h+.015,d/2,cream,root);
  box(w+.32,.12,d+.22,x,h+.18,d/2,slate,root);
  // Keep the external glazing solid during walking and allow roof landing.
  const pt=(u:number,z:number):Point=>[e.x+u*Math.cos(e.yaw)+z*Math.sin(e.yaw),e.z-u*Math.sin(e.yaw)+z*Math.cos(e.yaw)];
  colliders.push(wallCollider(pt(x-w/2,d/2),pt(x+w/2,d/2),d,root.position.y+h+.24,root.position.y+h+.24));
 };
 const terraceMat=m(0xa6a49a,.94),jointMat=m(0x77766e,.98),gardenMat=m(0x667b42,.98),wood=m(0x936747,.85),flower=m(0xb95b73,.9);
 const terrace=(root:THREE.Group,e:ReturnType<typeof streetEdge>,depth:number,entry?:number)=>{
  const half=e.length/2-.22,level=root.position.y;
  const height=(u:number,d:number)=>innTerraceHeight(e,level,ground,u,d);
  const pos:number[]=[],uv:number[]=[];
  const emit=(u:number,d:number,y:number)=>{const [x,z]=innLocalPoint(e,u,d);pos.push(x,y,z);uv.push(u/1.1,d/1.1);};
  const nx=Math.ceil(2*half/.65),nz=Math.ceil(depth/.65);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const a=-half+2*half*i/nx,b=-half+2*half*(i+1)/nx,c=depth*j/nz,d=depth*(j+1)/nz;
   for(const [u,v] of [[a,c],[a,d],[b,c],[b,c],[a,d],[b,d]])emit(u,v,height(u,v));
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  add(geo,terraceMat);walkGeos.push(geo);
  // Stone retaining fascia follows the actual local terrain; never leave a floating slab.
  for(let i=0;i<nx;i++){const a=-half+2*half*i/nx,b=-half+2*half*(i+1)/nx,u=(a+b)/2;
   if(entry!==undefined&&Math.abs(u-entry)<1.35)continue;
   const [x,z]=innLocalPoint(e,u,depth),top=height(u,depth),bottom=Math.min(top-.07,ground(x,z)-.08);
   box(b-a+.015,top-bottom,.15,u,(top+bottom)/2-level,depth,sill,root);
  }
  // Paving joints are thin, grounded segments rather than dozens of textured meshes.
  for(let u=Math.ceil(-half);u<half;u+=1.05){
   const a=innLocalPoint(e,u,.08),b=innLocalPoint(e,u,depth-.08);
   rod(v(a[0],height(u,.08)+.009,a[1]),v(b[0],height(u,depth-.08)+.009,b[1]),.008,jointMat);
  }
  if(entry!==undefined){
   const width=2.55,top=height(entry,depth),approach=ground(...innLocalPoint(e,entry,depth+.98))+.06;
   for(let i=0;i<3;i++){
    const d=depth+(i+.5)*.31,y=innStepHeight(top,approach,i+1),bottom=Math.min(y-.10,approach-.12);
    const mesh=box(width,Math.max(.10,y-bottom),.32,entry,(y+bottom)/2-level,d,sill,root);
    if(mesh){const g=mesh.geometry.clone();root.updateMatrixWorld(true);mesh.updateMatrixWorld(true);g.applyMatrix4(mesh.matrixWorld);walkGeos.push(g);geos.push(g);}
   }
   // Planted borders and flower tubs flank, rather than obstruct, the entrance path.
   for(const side of [-1,1]){
    const x=entry+side*1.92,z=depth-.32,y=height(x,z)-level;
    const planter=add(new THREE.CylinderGeometry(.38,.25,.62,10),pot,root);planter.position.set(x,y+.31,z);
    for(let i=0;i<7;i++){const theta=i*2.399,tip=v(x+Math.cos(theta)*.36,y+1.03+(i%3)*.10,z+Math.sin(theta)*.36);rod(v(x,y+.58,z),tip,.032,gardenMat,root);}
   }
  }
  return height;
 };
 const plantedBorder=(root:THREE.Group,e:ReturnType<typeof streetEdge>,depth:number,entry?:number)=>{
  const half=e.length/2-.55,level=root.position.y;
  for(let u=-half+.55;u<half;u+=.82){
   if(entry!==undefined&&Math.abs(u-entry)<2.0)continue;
   const d=depth+.30,[x,z]=innLocalPoint(e,u,d),y=Math.max(.45,ground(x,z))-level;
   const a=add(new THREE.IcosahedronGeometry(.48,1),leaf,root);a.position.set(u,y+.40,d);a.scale.set(1.06,.73,.83);
   if(Math.round((u+half)/.82)%2===0){const f=add(new THREE.IcosahedronGeometry(.12,0),flower,root);f.position.set(u+.12,y+.72,d+.09);}
  }
 };
 const patio=(root:THREE.Group,x:number,z:number,level:number)=>{
  const y=level-root.position.y+.015;
  rod(v(x,y,z),v(x,y+.72,z),.045,iron,root);
  const table=add(new THREE.CylinderGeometry(.54,.54,.07,12),wood,root);table.position.set(x,y+.75,z);
  rod(v(x,y+.79,z),v(x,y+2.35,z),.025,iron,root);
  const umbrella=add(new THREE.ConeGeometry(1.06,.31,10),black,root);umbrella.position.set(x,y+2.18,z);
  for(const side of [-1,1]){
   box(.42,.08,.44,x+side*.74,y+.44,z,wood,root);
   for(const dx of [-.15,.15])for(const dz of [-.15,.15])box(.045,.42,.045,x+side*.74+dx,y+.21,z+dz,iron,root);
   box(.08,.45,.44,x+side*.93,y+.69,z,wood,root);
  }
 };
 const localGable=(root:THREE.Group,x:number,w:number,rise:number,d:number)=>{
  const f=new THREE.Group();f.position.x=x;root.add(f);gable(f,w,rise,d);
 };
 // Edge 6 faces the lake across Borrans Road. Edge 7 is the glazed return;
 // edge 8 is the recessed continuation of the historic frontage.
 {
  const {root,e}=rootFor(INN_LAKE_FRONT);
  for(const x of [-9.2,-6.55,1.15,3.65,7.25,9.8]){
   sash(root,x,5.08,1.10,1.77,false);
   sash(root,x,1.78,1.16,2.08,false);
  }
  localGable(root,-8.0,5.65,1.95,4.4);
  localGable(root,2.15,4.75,1.72,4.0);
  bay(root,-3.40,3.12,.87,.35,6.48,true);
  localGable(root,-3.40,3.80,1.38,3.6);
  veranda(root,-7.95,6.0);
  conservatory(root,6.60,8.0,1.58,e,INN_ENTRANCE_U);
  const floor=terrace(root,e,INN_TERRACE_DEPTH,INN_ENTRANCE_U);
  plantedBorder(root,e,INN_TERRACE_DEPTH,INN_ENTRANCE_U);
  sign(root,2.20,3.60,.27,3.85,.62);
  for(const [x,z] of [[-9.1,2.8],[-5.6,2.8],[-1.0,2.85],[7.0,2.95],[10.1,2.95]])patio(root,x,z,floor(x,z));
  // Stone chimney stacks on the lake wing, not freestanding in the road.
  for(const [x,z,h] of [[-9.8,-2.8,2.1],[-2.7,-3.2,1.75],[2.4,-2.8,1.9],[8.9,-3.0,1.55]]){
   box(.85,h,.84,x,eaves+1.05+h/2,z,stone,root);
   box(1.03,.14,1.02,x,eaves+1.05+h,z,sill,root);
  }
  // Window boxes and planted tubs on terrace.
  for(const x of [-10.4,-5.4,.2,10.9]){
   const y=floor(x,2.0)-root.position.y;
   box(.75,.34,.42,x,y+.25,2.0,pot,root);
   const a=add(new THREE.IcosahedronGeometry(.38,1),leaf,root);a.position.set(x,y+.62,2.0);a.scale.set(1,.85,.75);
  }
 }
 {
  const {root,e}=rootFor(INN_LAKE_RETURN);
  for(const x of [-4.0,0,4.0])sash(root,x,5.05,1.13,1.65);
  conservatory(root,0,Math.min(e.length-.55,10.2),1.25,e);
  terrace(root,e,1.75);
 }
 {
  const {root,e}=rootFor(8),L=e.length;
  for(const x of [-L*.38,-L*.17,L*.13,L*.37]){
   sash(root,x,5.08,1.13,1.76,x>5);sash(root,x,1.83,1.20,2.13,x>5);
  }
  localGable(root,-L*.27,5.4,1.78,4.1);
  localGable(root,L*.32,5.9,2.02,4.2);
  bay(root,-L*.26,3.30,.67,.40,6.3,true);
  bay(root,L*.30,3.28,.73,.45,3.07,false);
  const floor=terrace(root,e,3.35);
  plantedBorder(root,e,3.35);
  for(const [x,z] of [[-5,2.05],[.2,2.1],[5.4,2.1]])patio(root,x,z,floor(x,z));
 }
 // Smaller end/return elevations need windows too, without inventing large extensions.
 for(const i of [2,3,4,5,9,10,21,22,23,24,25,26]){
  const {root,e}=rootFor(i),L=e.length;if(L<2.1)continue;
  const n=Math.min(11,Math.max(1,Math.floor(L/3.0)));
  for(let j=0;j<n;j++){
   const x=-L/2+(j+.5)*L/n;
   if(i===5||i===9||i===10)sash(root,x,5.05,Math.min(1.10,L/n*.48),1.66);
   sash(root,x,1.76,Math.min(1.12,L/n*.48),1.75);
  }
 }
 // Close the lake-wing roof over the actual footprint, splitting at the ridge.
 const westE=streetEdge(b,INN_LAKE_FRONT);
 const depthAt=([x,z]:Point)=>-((x-westE.x)*westE.nx+(z-westE.z)*westE.nz);
 const westRidge=5.4,westY=(p:Point)=>datum(p[0],p[1])+eaves+2.0*Math.max(0,1-Math.abs(depthAt(p)-westRidge)/westRidge);
 const westClip=(side:number)=>{
  const out:Point[]=[];for(let i=0;i<west.length;i++){
   const a=west[i],b=west[(i+1)%west.length],da=depthAt(a)-westRidge,db=depthAt(b)-westRidge,ia=da*side>=-1e-8,ib=db*side>=-1e-8;
   if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }return out;
 };
 const wp:number[]=[],wu:number[]=[];
 for(const side of [-1,1]){
  const poly=westClip(side);for(const face of THREE.ShapeUtils.triangulateShape(poly.map(([x,z])=>new THREE.Vector2(x,z)),[])){
   let [a,b,c]=face.map(i=>poly[i]);if((b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])>0)[b,c]=[c,b];
   // Positive y normal is negative signed area in x/z.
   for(const p of [a,b,c]){wp.push(p[0],westY(p),p[1]);wu.push(p[0]/2,p[1]/2);}
  }
 }
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));wg.setAttribute('uv',new THREE.Float32BufferAttribute(wu,2));wg.computeVertexNormals();add(wg,slate);
 const fp:number[]=[],fu:number[]=[];
 for(let i=0;i<west.length;i++){
  const a=west[i],b=west[(i+1)%west.length],ds=depthAt(a)-westRidge,de=depthAt(b)-westRidge,ps:Point[]=[a];
  if(ds*de<0){const t=ds/(ds-de);ps.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}ps.push(b);
  for(let j=1;j<ps.length;j++){const A=ps[j-1],B=ps[j];for(const [p,y] of [[A,datum(A[0],A[1])+eaves],[B,datum(B[0],B[1])+eaves],[B,westY(B)],[A,datum(A[0],A[1])+eaves],[B,westY(B)],[A,westY(A)]] as [Point,number][]){fp.push(p[0],y,p[1]);fu.push(p[0]/2,y/2);}}
 }
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(fu,2));fg.computeVertexNormals();const westStone=stone.clone();westStone.side=THREE.DoubleSide;materials.push(westStone);add(fg,westStone);
 // Main ridge with connected roof planes; all visible gables have masonry beneath them.
 // Continuous pitched main roof, clipped to the mapped upper-storey polygon.
 const ridge=115.1,roofY=(x:number,z:number)=>datum(x,z)+eaves+2.05*Math.max(0,1-Math.abs(x-ridge)/6.5);
 const clip=(side:number)=>{const out:Point[]=[];for(let i=0;i<main.length;i++){const a=main[i],b=main[(i+1)%main.length],inside=(p:Point)=>side*(p[0]-ridge)>=-1e-8;if(inside(a))out.push(a);if(inside(a)!==inside(b)){const t=(ridge-a[0])/(b[0]-a[0]);out.push([ridge,a[1]+t*(b[1]-a[1])]);}}return out;};
 const roofPositions:number[]=[],roofUV:number[]=[];
 for(const side of [-1,1]){const p=clip(side);for(const face of THREE.ShapeUtils.triangulateShape(p.map(([x,z])=>new THREE.Vector2(x,z)),[])){let [a,b,c]=face.map(i=>p[i]);if((b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])>0)[b,c]=[c,b];for(const [x,z] of [a,b,c]){roofPositions.push(x,roofY(x,z),z);roofUV.push(x/2,z/2);}}}
 const roofGeo=new THREE.BufferGeometry();roofGeo.setAttribute('position',new THREE.Float32BufferAttribute(roofPositions,3));roofGeo.setAttribute('uv',new THREE.Float32BufferAttribute(roofUV,2));roofGeo.computeVertexNormals();add(roofGeo,slate);
 const fill:number[]=[],fillUV:number[]=[];for(let i=0;i<main.length;i++){const a=main[i],b=main[(i+1)%main.length],points:Point[]=[a];if((a[0]-ridge)*(b[0]-ridge)<0){const t=(ridge-a[0])/(b[0]-a[0]);points.push([ridge,a[1]+t*(b[1]-a[1])]);}points.push(b);for(let j=1;j<points.length;j++){const [x,z]=points[j-1],[xx,zz]=points[j];const A=[x,datum(x,z)+eaves,z],B=[xx,datum(xx,zz)+eaves,zz],C=[xx,roofY(xx,zz),zz],D=[x,roofY(x,z),z];fill.push(...A,...B,...C,...A,...C,...D);fillUV.push(0,0,1,0,1,1,0,0,1,1,0,1);}}
 const fillGeo=new THREE.BufferGeometry();fillGeo.setAttribute('position',new THREE.Float32BufferAttribute(fill,3));fillGeo.setAttribute('uv',new THREE.Float32BufferAttribute(fillUV,2));fillGeo.computeVertexNormals();const roofStone=stone.clone();roofStone.side=THREE.DoubleSide;materials.push(roofStone);add(fillGeo,roofStone);
 for(const [x,z,h] of [[114,-326,2.7],[114,-339,2.2],[115,-348,2.3],[128,-374,2.5],[134,-399,2.1]]){const y=datum(x,z)+(z>-354?eaves+1.15:low+.9);box(.95,h,1.04,x,y+h/2-.35,z,stone);box(1.14,.16,1.20,x,y+h-.30,z,sill);for(const dx of [-.27,.27])box(.24,.40,.25,x+dx,y+h-.10,z,pot);}
 // Group the many rigid parts by material to keep mobile draw calls low.
 const surfaces=walkGeos.map(g=>triangleGround(g.getAttribute('position'),g.index,4));
 group.updateMatrixWorld(true);const bins=new Map<THREE.Material,THREE.BufferGeometry[]>();
 group.traverse(o=>{if(o instanceof THREE.Mesh){const orig=o.geometry as THREE.BufferGeometry,g=orig.index?orig.toNonIndexed():orig.clone();g.applyMatrix4(o.matrixWorld);if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));const list=bins.get(o.material as THREE.Material)??[];list.push(g);bins.set(o.material as THREE.Material,list);}});
 group.clear();geos.forEach(g=>g.dispose());geos.length=0;
 for(const [mat,list] of bins){const g=mergeGeometries(list);list.forEach(g=>g.dispose());if(g){geos.push(g);const a=new THREE.Mesh(g,mat);a.castShadow=true;a.receiveShadow=true;group.add(a);}}
 return {group,colliders,surfaceAt:(x:number,z:number)=>{let y=-Infinity;for(const sample of surfaces)y=Math.max(y,sample(x,z)??-Infinity);return Number.isFinite(y)?y:undefined;},dispose(){geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
