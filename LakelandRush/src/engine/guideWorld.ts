import * as THREE from 'three';
import {compileRoutePolyline,sampleCompiledRoute,type CompiledRoute} from '../geo/projection';
import type {GuideRoute,GuidePoint} from '../geo/guideRouting';
export type GuideView={x:number;z:number;yaw:number;height:number;top:boolean;route:CompiledRoute|null;distance:number;playing:boolean;speed:number};
export function createGuideView(x:number,z:number):GuideView{return {x,z,yaw:0,height:115,top:false,route:null,distance:0,playing:false,speed:24};}
export function guideFit(v:GuideView,points:GuidePoint[],aspect:number){if(!points.length)return;const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);v.x=(minX+maxX)/2;v.z=(minZ+maxZ)/2;v.yaw=0;v.top=true;v.height=THREE.MathUtils.clamp(Math.max((maxX-minX)/Math.max(.45,aspect),maxZ-minZ)*.84+35,35,900);v.playing=false;}
export function guideCamera(camera:THREE.PerspectiveCamera,v:GuideView,ground:(x:number,z:number)=>number,dt:number){
 if(v.playing&&v.route){v.distance=Math.min(v.route.totalLength,v.distance+dt*v.speed);const p=sampleCompiledRoute(v.route,v.distance);v.x=p.x;v.z=p.z;if(v.distance>=v.route.totalLength)v.playing=false;}
 const h=Math.max(.45,ground(v.x,v.z)),back=v.top?.01:v.height*.62,eye=new THREE.Vector3(v.x+Math.sin(v.yaw)*back,h+v.height,v.z+Math.cos(v.yaw)*back);
 camera.position.lerp(eye,1-Math.exp(-12*dt));camera.up.set(0,1,0);if(v.top)camera.up.set(-Math.sin(v.yaw),0,-Math.cos(v.yaw));camera.lookAt(v.x,h,v.z);camera.fov=58;camera.updateProjectionMatrix();
}
export function buildGuideLine(route:GuideRoute,ground:(x:number,z:number)=>number){
 const group=new THREE.Group();group.name='Guide route';const compiled=compileRoutePolyline(route.points);
 const mats=[new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),new THREE.MeshBasicMaterial({color:0x1479ff,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4})],geometries:THREE.BufferGeometry[]=[];
 for(const [width,dy,material] of [[3.2,.48,mats[0]],[2.1,.52,mats[1]]] as const){const vertices:number[]=[];
  for(const l of route.legs){const dx=l.to[0]-l.from[0],dz=l.to[1]-l.from[1],length=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(length/3));if(length<.001)continue;const rx=-dz/length*width/2,rz=dx/length*width/2;
   for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,x=l.from[0]+dx*a,z=l.from[1]+dz*a,xx=l.from[0]+dx*b,zz=l.from[1]+dz*b,y=Math.max(.45,ground(x,z))+dy,yy=Math.max(.45,ground(xx,zz))+dy;vertices.push(x+rx,y,z+rz,x-rx,y,z-rz,xx+rx,yy,zz+rz,xx+rx,yy,zz+rz,x-rx,y,z-rz,xx-rx,yy,zz-rz);}
  }const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometries.push(g);const mesh=new THREE.Mesh(g,material);mesh.renderOrder=12+(dy>.5?1:0);group.add(mesh);
 }
 for(const [i,p] of [route.points[0],route.points.at(-1)!].entries()){const g=new THREE.CylinderGeometry(2.4,2.4,.24,20),m=new THREE.MeshBasicMaterial({color:i?0xe75a4f:0x20c9b0});geometries.push(g);mats.push(m);const o=new THREE.Mesh(g,m);o.position.set(p[0],Math.max(.45,ground(...p))+.75,p[1]);group.add(o);}
 return {group,compiled,dispose(){group.removeFromParent();geometries.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}};
}
