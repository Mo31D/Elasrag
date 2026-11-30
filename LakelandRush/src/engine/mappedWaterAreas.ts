import * as THREE from 'three';
import type {LakeData,TerrainGridData} from '../types/game';
// Mapped polygon boundaries, surface heights approximate. Never modifies lake physics or bridges.
export function buildMappedWaterAreas(lake:LakeData|null,ground:(x:number,z:number)=>number,detail:TerrainGridData['detail']){
 const group=new THREE.Group();if(!detail)return group;
 const material=new THREE.MeshStandardMaterial({color:0x456b78,roughness:.38,metalness:.08,side:THREE.DoubleSide});
 for(const area of lake?.waterAreas??[]){
  const outer=area.rings[0];if(!outer||outer.length<4)continue;
  // Only render polygons entirely within the recovered terrain. Other water remains reference data.
  if(outer.some(([x,z])=>x<detail.minX+24||x>detail.maxX-24||z<detail.minZ+24||z>detail.maxZ-24))continue;
  const toVec=(r:Array<[number,number]>)=>r.map(([x,z])=>new THREE.Vector2(x,-z));
  const shape=new THREE.Shape(toVec(outer));for(const hole of area.rings.slice(1))shape.holes.push(new THREE.Path(toVec(hole)));
  const geo=new THREE.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,ground(pos.getX(i),pos.getZ(i))+.06);
  pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new THREE.Mesh(geo,material);mesh.name=`OSM water ${area.id}`;group.add(mesh);
 }
 return group;
}
