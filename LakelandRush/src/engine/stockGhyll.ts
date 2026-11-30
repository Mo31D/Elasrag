import * as THREE from 'three';
import { CHANNEL_HALF_WIDTH, type stockGhyllProfile } from '../geo/stockGhyll';

export function buildStockGhyll(profile:ReturnType<typeof stockGhyllProfile>){
  const group=new THREE.Group();group.name='Stock Ghyll — surveyed town reach';
  const pts=profile.points;
  if(pts.length<2)return group;
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  let distance=0;
  for(let i=0;i<pts.length;i++){
    const p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
    if(i)distance+=Math.hypot(p.x-a.x,p.z-a.z);
    const nx=-dz/len,nz=dx/len;
    for(const side of [-1,1]){
      pos.push(p.x+nx*side*CHANNEL_HALF_WIDTH,p.y,p.z+nz*side*CHANNEL_HALF_WIDTH);
      uv.push(side===-1?0:1,distance*.25);
    }
    if(i&&Math.hypot(p.x-a.x,p.z-a.z)<=2.1){const q=(i-1)*2;idx.push(q,q+2,q+1,q+1,q+2,q+3);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({color:0x476e70,roughness:.28,metalness:.12,side:THREE.DoubleSide});
  // Directional ripple texture is procedural, with no external image dependency.
  const size=64,bytes=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const v=Math.sin(y*.59+Math.sin(x*.41)*1.9)*.12+Math.sin(y*1.33+x*.15)*.035;
    const o=(y*size+x)*4;bytes[o]=128+v*125;bytes[o+1]=128+Math.cos(y*.59+Math.sin(x*.41)*1.9)*30;bytes[o+2]=250;bytes[o+3]=255;
  }
  const tex=new THREE.DataTexture(bytes,size,size);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true;
  m.normalMap=tex;m.normalScale.set(.35,.35);
  const mesh=new THREE.Mesh(g,m);mesh.name='Stock Ghyll water';mesh.receiveShadow=true;group.add(mesh);
  return group;
}
