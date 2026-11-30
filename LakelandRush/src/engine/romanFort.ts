import * as THREE from 'three';
import {fortWallSegments} from '../geo/romanFort';
import type {Ground} from '../geo/surfaceGround';

// One indexed batch, using the existing shared stone texture. No scan/GLB/extra download.
export function buildRomanFort(ground:Ground,stone:THREE.MeshStandardMaterial){
 const segments=fortWallSegments(ground),p:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[];
 const face=(points:number[][],tex:number[][],tone:number)=>{
  const i=p.length/3;for(let j=0;j<4;j++){p.push(...points[j]);uv.push(...tex[j]);colors.push(tone,tone*.98,tone*.94);}
  indices.push(i,i+1,i+2,i,i+2,i+3);
 };
 for(const [i,s] of segments.entries()){
  const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],len=Math.hypot(dx,dz),nx=-dz/len*s.width/2,nz=dx/len*s.width/2;
  const a=[s.a[0]+nx,s.ya,s.a[1]+nz],b=[s.b[0]+nx,s.yb,s.b[1]+nz],c=[s.b[0]-nx,s.yb,s.b[1]-nz],d=[s.a[0]-nx,s.ya,s.a[1]-nz];
  const lower=(v:number[])=>[v[0],Math.max(.35,ground(v[0],v[2])-.15),v[2]];
  const bottom=[a,b,c,d].map(lower),top=[a,b,c,d];
  const tone=.78+((i*31)%19)/100;
  face([a,b,c,d],[[0,0],[len/1.4,0],[len/1.4,s.width/1.4],[0,s.width/1.4]],tone*.96);
  for(let j=0;j<4;j++){
   const k=(j+1)%4,span=Math.hypot(top[k][0]-top[j][0],top[k][2]-top[j][2])/1.4;
   face([bottom[j],bottom[k],top[k],top[j]],[[0,0],[span,0],[span,s.height/1.4],[0,s.height/1.4]],tone);
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const material=stone.clone();material.color.set(0xb2aa92);material.vertexColors=true;material.side=THREE.DoubleSide;material.bumpScale=.055;
 const mesh=new THREE.Mesh(geo,material);mesh.name='Galava Roman Fort — excavated central range';mesh.receiveShadow=true;mesh.castShadow=false;
 return {mesh,colliders:segments.map(s=>s.collider),dispose(){geo.dispose();material.dispose();}};
}
