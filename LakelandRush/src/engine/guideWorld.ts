import * as THREE from 'three';
import {Line2} from 'three/addons/lines/Line2.js';
import {LineGeometry} from 'three/addons/lines/LineGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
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
export function buildGuideLine(route: GuideRoute, ground: (x: number, z: number) => number) {
  const group = new THREE.Group();
  group.name = 'Guide route';
  const heights = (x: number, z: number) => Math.max(.45, ground(x,z)) + .48;
  const vertices: number[] = [];
  for (let i = 1; i < route.points.length; i++) {
    const [x,z] = route.points[i-1], [endX,endZ] = route.points[i];
    const length = Math.hypot(endX-x,endZ-z);
    if (length < .001) continue;
    const steps = Math.ceil(length/3);
    for (let j = 0; j < steps; j++) {
      const px = x+(endX-x)*j/steps, pz = z+(endZ-z)*j/steps;
      vertices.push(px,heights(px,pz),pz);
    }
  }
  const end = route.points[route.points.length-1];
  vertices.push(end[0],heights(...end),end[1]);
  const geometry = new LineGeometry().setPositions(vertices);
  // Screen-space widths keep the road visible at walking distance and the
  // route legible at overview height. Round segment caps cover bends.
  const materials = [new LineMaterial({color:0xdafaff,linewidth:5,depthWrite:false}),
                     new LineMaterial({color:0x087caa,linewidth:3,depthWrite:false})];
  materials.forEach((material, index) => {
    material.toneMapped = false;
    const line = new Line2(geometry, material);
    line.renderOrder = 12+index;
    group.add(line);
  });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.beginPath(); ctx.arc(32,32,27,0,2*Math.PI);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = '#153b47'; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(32,32,11,0,2*Math.PI); ctx.fillStyle = '#254957'; ctx.fill();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const markers = [route.points[0],end].map(([x,z],index) => {
    const material = new THREE.SpriteMaterial({map,color:index?0xffab78:0x7de3ce,sizeAttenuation:false,depthWrite:false,toneMapped:false});
    const pin = new THREE.Sprite(material);
    pin.position.set(x,heights(x,z)+.06,z);
    pin.scale.setScalar(.024);
    pin.renderOrder = 14;
    group.add(pin);
    return material;
  });
  return {group,compiled:compileRoutePolyline(route.points),dispose(){
    group.removeFromParent();
    geometry.dispose(); map.dispose();
    [...materials,...markers].forEach(material=>material.dispose());
  }};
}
