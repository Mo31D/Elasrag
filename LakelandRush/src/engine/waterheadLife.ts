import {fleeDirection,rememberedAlarm,type Threat} from '../game/crowdMotion';
import * as THREE from 'three';
import {WaterfowlModels,type BirdVisual} from './waterfowl';
import type {AnimalActor} from './animalPlayer';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cruisePose,CRUISE_SPEED,CRUISE_LENGTH,cruiseHullWet,shorePoint,cruiseLocal,cruiseWorld,cruiseDeck,cruiseTop,stepCruiser,type CruiseMotion,type CruiseCommand} from '../game/waterheadLife';
type Wet=(x:number,z:number)=>boolean;
type Clear=(x:number,z:number)=>boolean;
const material=(color:number,roughness=.7)=>new THREE.MeshStandardMaterial({color,roughness});
function makeCruiser(){
 const root=new THREE.Group();root.name='Waterhead heritage passenger steamer';
 const white=material(0xeeeae0,.46),black=material(0x20252b),red=material(0x763e31),wood=material(0x967053),glass=material(0x344d59,.28),metal=material(0xd3d5cc),orange=material(0xd66a32);
 const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
 function add(g:THREE.BufferGeometry,m:THREE.Material){const list=batches.get(m)??[];list.push(g);batches.set(m,list);}
 function box(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material){add(new THREE.BoxGeometry(w,h,d).translate(x,y,z),m);}
 function rod(a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material){const v=b.clone().sub(a),g=new THREE.CylinderGeometry(r,r,v.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);add(g,m);}
 const outline=[[-.18,-22.5],[.18,-22.5],[2.3,-19],[3.55,-13],[3.8,-5],[3.8,11],[3.3,17],[2.1,20.6],[0,21.3],[-2.1,20.6],[-3.3,17],[-3.8,11],[-3.8,-5],[-3.55,-13],[-2.3,-19]];
 function band(y0:number,y1:number,scale0:number,scale1:number,m:THREE.Material){
  const points:number[]=[];for(let i=0;i<outline.length;i++){const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length];
   const a=[x*scale0,y0,z],b=[u*scale0,y0,v],c=[x*scale1,y1,z],d=[u*scale1,y1,v];points.push(...a,...b,...c,...b,...d,...c);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.computeVertexNormals();m.side=THREE.DoubleSide;add(g,m);
 }
 function deck(y:number,scale:number,m:THREE.Material){const shape=new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x*scale,-z)));const g=new THREE.ShapeGeometry(shape);g.rotateX(-Math.PI/2);g.translate(0,y,0);add(g,m);}
 band(-.85,.15,.65,.96,black);band(.15,2.1,.96,1,white);band(1.8,2.1,1,1,red);deck(2.1,1,wood);
 // Two passenger decks, longitudinal glazing, open promenade and bridge.
 box(5.7,2.35,32,0,3.275,0,white);box(6.9,.22,35,0,4.57,0,white);
 box(5.2,2.05,25,0,5.72,-.3,white);box(6.6,.24,29,0,6.87,-.3,wood);
 for(const side of [-1,1]){
  for(let i=0;i<16;i++){const z=-14.5+i*1.9;box(.075,1.15,1.37,side*2.89,3.42,z,glass);box(.09,.075,1.4,side*2.94,3.45,z,metal);}
  for(let i=0;i<12;i++)box(.075,1.0,1.38,side*2.64,5.83,-11.1+i*1.9,glass);
  for(let z=-15;z<=15;z+=2.3){box(.085,.9,.085,side*3.31,5.05,z,metal);box(.085,.85,.085,side*3.17,7.37,z,metal);}
  for(const y of [4.83,5.45])box(.075,.075,30.5,side*3.31,y,0,metal);
  for(const y of [7.09,7.75])box(.075,.075,29.8,side*3.17,y,0,metal);
  for(const z of [-10,0,10]){const g=new THREE.TorusGeometry(.36,.095,6,16);g.rotateY(Math.PI/2);g.translate(side*3.36,5.17,z);add(g,orange);}
  for(const z of [-18,-16,16,18])box(.09,.8,.09,side*2.35,2.5,z,metal);
  rod(new THREE.Vector3(side*.18,2.94,-21),new THREE.Vector3(side*2.35,2.94,-16),.045,metal);
  rod(new THREE.Vector3(side*2.35,2.94,16),new THREE.Vector3(side*.3,2.94,20),.045,metal);
 }
 box(4.1,1.65,4,0,7.8,-8,red);box(4.7,.18,4.6,0,8.72,-8,white);
 for(let x=-1.45;x<=1.5;x+=.97)box(.78,.78,.07,x,8.03,-10.03,glass);
 for(const side of [-1,1])for(const z of [-9,-7])box(.07,.8,1.25,side*2.07,8.02,z,glass);
 for(const z of [-1,4.4]){add(new THREE.CylinderGeometry(.55,.68,2.3,16).translate(0,8.13,z),white);add(new THREE.CylinderGeometry(.61,.61,.43,16).translate(0,9.48,z),black);}
 rod(new THREE.Vector3(0,2.1,-18),new THREE.Vector3(0,9.8,-18),.075,wood);rod(new THREE.Vector3(-1.25,7.9,-18),new THREE.Vector3(1.25,7.9,-18),.05,wood);
 for(const side of [-1,1])for(const z of [12,14,16])box(1.6,.17,.37,side*1.8,7.14,z,wood);
 // Open-air captain station, using the same existing material batches.
 box(.18,.73,.18,0,7.36,-5.32,metal);
 const wheel=new THREE.TorusGeometry(.30,.035,6,16);wheel.translate(0,7.86,-5.32);add(wheel,wood);
 // Merge all static detail into a handful of material batches for mobile.
 for(const [m,gs] of batches){const non=gs.map(g=>g.index?g.toNonIndexed():g);for(const g of non){for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal')g.deleteAttribute(key);}
  const merged=mergeGeometries(non);for(const g of new Set([...gs,...non]))g.dispose();if(merged){const mesh=new THREE.Mesh(merged,m);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);}}
 const wakeMat=new THREE.MeshBasicMaterial({color:0xd3eef0,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide});
 // Tapered V-shaped wake behind stern, fading towards the tail.
 const vertices:number[]=[],colors:number[]=[];
 for(const side of [-1,1])for(let i=0;i<9;i++){const z=21+i*3.3,z2=z+3.3,x=side*(1.1+i*.92),x2=side*(1.1+(i+1)*.92),w=.45+i*.07;
 for(const [xx,zz,fade] of [[x-w,z,1-i/10],[x+w,z,1-i/10],[x2-w,z2,1-(i+1)/10],[x+w,z,1-i/10],[x2+w,z2,1-(i+1)/10],[x2-w,z2,1-(i+1)/10]]){vertices.push(xx,.045,zz);colors.push(fade,fade,fade);}}
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));wg.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));wakeMat.vertexColors=true;
 const wake=new THREE.Mesh(wg,wakeMat);return {root,wake,wakeMat};
}
type Bird=BirdVisual & {kind:'mallard'|'swan';x:number;z:number;homeX:number;homeZ:number;angle:number;phase:number;swimming:boolean;scale:number;speed:number;alarm:number;alarmYaw:number;
 surfaceY:number;visibleSpeed:number;actor:AnimalActor};
export class WaterheadLife{
 private cruiser=makeCruiser();private birds:Bird[]=[];private travelled=0;private t=0;private rippleClock=0;private routeValid=false;private manualCourse=false;private motion:CruiseMotion={...cruisePose(CRUISE_LENGTH*.48),speed:CRUISE_SPEED};
 constructor(private scene:THREE.Scene,private wet:Wet,private clearWater:Clear,private clearLand:Clear,private ground:(x:number,z:number)=>number,private ripple:(x:number,z:number,r:number)=>void){
  // Validate centreline and full hull margin against source shoreline before showing.
  this.routeValid=true;for(let i=0;i<720;i++)if(!cruiseHullWet(cruisePose(CRUISE_LENGTH*i/720),wet)){this.routeValid=false;break;}
  scene.add(this.cruiser.root,this.cruiser.wake);this.cruiser.root.visible=this.cruiser.wake.visible=this.routeValid;
  const models=new WaterfowlModels();
  for(let i=0;i<20;i++){
   const swan=i<8,swimming=i%5!==4,z=-350+i*5.4,x=shorePoint(z,wet);if(x===null)continue;
   let px=x+(swimming?-(3+i%4):2+i%3),pz=z,found=false;
   for(let j=0;j<16;j++){const a=px+(j%2?1:-1)*Math.floor(j/2)*.55;if(swimming?clearWater(a,pz):clearLand(a,pz)){px=a;found=true;break;}}
   if(!found)continue;
   const m=models.create(swan?'swan':i%2?'hen':'drake');
   const scale=swan?.91+(i%3)*.035:.51+(i%3)*.028;
   const kind=swan?'swan':'mallard';
   const initialY=swimming?-.08:Math.max(.45,ground(px,pz));
   m.root.scale.setScalar(scale);scene.add(m.root);
   const actor:AnimalActor={...m,kind};
   this.birds.push({...m,kind,x:px,z:pz,homeX:px,homeZ:pz,angle:i*2.399,phase:i*.83,swimming,scale,speed:swimming?(swan?.52:.61):(swan?.27:.34),alarm:0,alarmYaw:i*2.399,surfaceY:initialY,visibleSpeed:0,actor});
  }
  this.advanceCruiser(0,0,-280);
  this.update(0,0,-280);
 }
 contains(x:number,z:number):boolean{
  if(!this.routeValid)return false;const p=this.cruiser.root,dx=x-p.position.x,dz=z-p.position.z,a=p.rotation.y;
  return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<4.5&&Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<23;
 }
 get cruiseMotion(){return this.routeValid?this.motion:null;}
 get cruiseY(){return this.cruiser.root.position.y;}
 localAt(x:number,z:number){return this.routeValid?cruiseLocal(this.motion,x,z):null;}
 worldAt(x:number,z:number){return cruiseWorld(this.motion,x,z);}
 deckAt(x:number,z:number){const p=this.localAt(x,z);if(!p)return undefined;const h=cruiseDeck(p.x,p.z);return h===undefined?undefined:h+this.cruiseY;}
 topAt(x:number,z:number){const p=this.localAt(x,z);if(!p)return undefined;const h=cruiseTop(p.x,p.z);return h===undefined?undefined:h+this.cruiseY;}
 stopCruiser(){this.motion.speed=0;this.manualCourse=true;}
 advanceCruiser(dt:number,playerX:number,playerZ:number,command?:CruiseCommand,clear?:Wet){
  if(!this.routeValid)return;
  if(command)this.manualCourse=true;
  if(this.manualCourse){this.motion=stepCruiser(this.motion,command??{steer:0,throttle:CRUISE_SPEED/6},dt,clear??this.wet);}
  else{this.travelled+=dt*CRUISE_SPEED;this.motion={...cruisePose(this.travelled+CRUISE_LENGTH*.48),speed:CRUISE_SPEED};}
  const p=this.motion,g=this.cruiser.root;g.position.set(p.x,Math.sin(this.t*.85)*.055,p.z);g.rotation.set(0,p.yaw,0);
  this.cruiser.wake.position.set(p.x,0,p.z);this.cruiser.wake.rotation.y=p.yaw;this.cruiser.wakeMat.opacity=.22*Math.min(1,Math.abs(p.speed)/CRUISE_SPEED);
  const near=Math.hypot(playerX-p.x,playerZ-p.z)<750;g.visible=near;this.cruiser.wake.visible=near&&Math.abs(p.speed)>.15;
 }
 update(dt:number,playerX:number,playerZ:number,threats:readonly Threat[]=[]){
  this.t+=dt;
  this.rippleClock+=dt;const emit=this.rippleClock>.48;if(emit)this.rippleClock=0;
  for(let i=0;i<this.birds.length;i++){
   const b=this.birds[i];if(b.root.userData.animalControlled)continue;const distance=Math.hypot(playerX-b.x,playerZ-b.z);b.root.visible=distance<170;if(!b.root.visible)continue;
   b.setLowDetail(distance>(b.kind==='swan'?23:17));
   const observed=fleeDirection(b.x,b.z,threats);b.alarm=rememberedAlarm(b.alarm,observed?.alarm??0,dt);if(observed)b.alarmYaw=observed.yaw;const alarm=b.alarm>.08?{yaw:b.alarmYaw,alarm:b.alarm}:null;const d=Math.hypot(b.x-b.homeX,b.z-b.homeZ);const neighbours=this.birds.filter(o=>o!==b&&o.swimming===b.swimming&&Math.hypot(o.x-b.x,o.z-b.z)<1.1&&!o.root.userData.animalControlled);const separation=fleeDirection(b.x,b.z,neighbours.map(o=>({x:o.x,z:o.z,radius:1.1})));const target=alarm?alarm.yaw:separation?separation.yaw:d>7?Math.atan2(b.x-b.homeX,b.z-b.homeZ):b.angle+Math.sin(this.t*.28+b.phase)*dt*.38;
   const diff=Math.atan2(Math.sin(target-b.angle),Math.cos(target-b.angle));
   const turn=(alarm?3.8:(b.kind==='swan'?1.0:1.6));
   b.angle+=THREE.MathUtils.clamp(diff,-turn*dt,turn*dt);
   const resting=!alarm&&!separation&&Math.sin(this.t*.19+b.phase)<-.55;
   const feeding=!alarm&&!separation&&!resting&&Math.sin(this.t*.41+b.phase)<-.45;
   const moving=!!alarm||!!separation||(!resting&&!feeding&&Math.sin(this.t*.62+b.phase)>-.45);
   const speed=moving?(alarm?b.speed+alarm.alarm*1.4:b.speed):0;
   b.visibleSpeed+= (speed-b.visibleSpeed)*(1-Math.exp(-dt*(speed>0?4:6)));
   const step=b.visibleSpeed*dt,x=b.x-Math.sin(b.angle)*step,z=b.z-Math.cos(b.angle)*step;
   let advanced=false;
   if(b.swimming?this.clearWater(x,z):this.clearLand(x,z)){
    b.x=x;b.z=z;advanced=true;
   }else if(!b.swimming&&alarm&&this.clearWater(x,z)){
    b.swimming=true;b.homeX=b.x=x;b.homeZ=b.z=z;advanced=true;
   }else if(b.swimming&&!alarm&&!resting&&Math.sin(this.t*.027+b.phase)>.82&&this.clearLand(x,z)){
    b.swimming=false;b.homeX=b.x=x;b.homeZ=b.z=z;advanced=true;
   }else{
    b.angle+=dt*2.8;
    b.visibleSpeed*=Math.exp(-dt*10);
   }
   const y=b.swimming?-.08:Math.max(.45,this.ground(b.x,b.z));
   b.surfaceY=dt>0?THREE.MathUtils.lerp(b.surfaceY,y,1-Math.exp(-dt*12)):y;
   b.root.position.set(b.x,b.surfaceY,b.z);b.root.rotation.y=b.angle;
   b.pose(this.t+b.phase,advanced?b.visibleSpeed:0,b.swimming,false,feeding,undefined,{bank:0,pitch:0,dt});
   if(emit&&advanced&&b.visibleSpeed>.12&&b.swimming&&i%3===Math.floor(this.t)%3)
    this.ripple(b.x+Math.sin(b.angle)*b.scale*.39,b.z+Math.cos(b.angle)*b.scale*.39,b.scale*.55);
  }
 }
 selectableAnimals(){return this.birds.map(b=>b.actor);}
 dispose(){
  const mats=new Set<THREE.Material>(),geos=new Set<THREE.BufferGeometry>();
  for(const root of [this.cruiser.root,this.cruiser.wake,...this.birds.map(b=>b.root)]){root.removeFromParent();root.traverse(o=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});}
  geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
 }
}
