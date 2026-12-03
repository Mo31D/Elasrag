import * as THREE from 'three';
import {sectionSurface} from './animalSurface';
import {BoatAttendant} from './boatAttendant';
import {ATTENDANT_STATION} from '../game/boatAttendant';
import {compileRoutePolyline,sampleCompiledRoute,type CompiledRoute} from '../geo/projection';
import realm from '../data/waterhead-public-realm.json';
import town from '../data/town-walks.json';
import {nextWalkDistance,chooseRefuge,forecastRisk,dogOwnerStep,type VehicleForecast,type Threat} from '../game/crowdMotion';
type Clear=(x:number,z:number)=>boolean;
type Person={root:THREE.Group;head:THREE.Group;arms:THREE.Group[];legs:THREE.Group[];route:CompiledRoute;distance:number;dir:1|-1;speed:number;phase:number;pause:number;kind:number;dog?:Dog;x:number;z:number;yaw:number;offset:number;yieldTime:number;chaseTrail?:{x:number;z:number}[]};
type ControlledDog={root:THREE.Group;speed:number};
type Dog={root:THREE.Group;legs:THREE.Group[];tail:THREE.Group;lead:THREE.Line<THREE.BufferGeometry,THREE.LineBasicMaterial>;x:number;z:number;yaw:number;phase:number};
const colours=[0x31455d,0xb55945,0x62765b,0xd2ae73,0x795b88,0x397d87,0x5f6061,0xb9b5a7];
const skin=[0xd2a07b,0x9b674c,0xe1b695,0x744a35,0xbc8862];
export class PedestrianWorld{
 readonly attendant:BoatAttendant;
 private people:Person[]=[];private geos=new Set<THREE.BufferGeometry>();private mats=new Set<THREE.Material>();private materialCache=new Map<number,THREE.MeshStandardMaterial>();private time=0;
 private boxGeo=new THREE.BoxGeometry(1,1,1);private sphereGeo=new THREE.SphereGeometry(1,10,7);
 // All dogs share the same coat and limb geometry, including during possession.
 private dogBody=sectionSurface([[-.41,.51,.044,.061],[-.34,.49,.135,.18],[-.23,.43,.171,.211],
   [-.06,.426,.182,.19],[.12,.459,.143,.149],[.27,.444,.162,.168],[.40,.454,.091,.125],[.44,.46,.009,.025]],16);
 private dogHarness=sectionSurface([[-.112,.425,.184,.196],[-.076,.426,.186,.195]],16);
 private dogHead=sectionSurface([[-.626,.526,.039,.028],[-.58,.529,.072,.048],[-.485,.548,.084,.065],
   [-.444,.588,.111,.102],[-.363,.601,.132,.124],[-.278,.585,.088,.10],[-.242,.549,.020,.052]],14);
 private dogTail=sectionSurface([[0,.015,.056,.061],[.10,.048,.062,.069],[.22,.105,.043,.056],
   [.32,.169,.024,.032],[.38,.195,.003,.004]],12);
 private dogLeg(hind:boolean){
   const rings=[[-.348,.036,-.038],[-.29,.031,-.016],[-.203,.034,hind?.068:.006],
     [-.14,.048,hind?.044:.007],[-.066,.060,hind?-.012:0],[.035,.080,0],[.08,.047,.005]];
   const geo=new THREE.LatheGeometry(rings.map(([y,r])=>new THREE.Vector2(r,y)),10);
   const pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)*1.12+rings[i%rings.length][2]);
   geo.computeVertexNormals();return geo;
 }
 private dogLegs=[this.dogLeg(false),this.dogLeg(true)];
 constructor(private scene:THREE.Scene,private ground:(x:number,z:number)=>number,private clear:Clear,private dogClear:Clear=clear){
  this.attendant=new BoatAttendant(scene,ground,clear);
  for(const geometry of [this.boxGeo,this.sphereGeo,this.dogBody,this.dogHarness,this.dogHead,this.dogTail,...this.dogLegs])this.geos.add(geometry);
  const shore=realm.sidewalk.filter(p=>p.id===121559793||p.id===339185882||p.id===1567958533||p.id===1567958538);
  const specs=[...shore.map((p,i)=>({p,n:i===0?8:i===1?3:2})),...town.map(p=>({p,n:2}))];
  let i=0;
  for(const {p,n} of specs){const route=compileRoutePolyline(p.points.map(q=>[q[0],q[1]]));if(route.totalLength<5)continue;
   for(let k=0;k<n;k++,i++){const distance=(k+.65)/(n+.3)*route.totalLength,s=sampleCompiledRoute(route,distance);
    const root=new THREE.Group(),head=new THREE.Group(),arms:THREE.Group[]=[],legs:THREE.Group[]=[];
    const coat=colours[i%colours.length],pants=[0x303b43,0x434d59,0x766853][i%3],face=skin[i%skin.length],hair=[0x49392d,0x282525,0x9b835f,0x76716e][i%4];
    const height=[1.0,.94,1.07,.90,1.02][i%5];root.scale.setScalar(height);
    this.mesh(root,false,coat,0,1.04,0,.44,.58,.29);this.mesh(root,true,coat,0,1.29,0,.24,.13,.16);
    head.position.y=1.45;root.add(head);this.mesh(head,true,face,0,.06,0,.137,.17,.13);this.mesh(head,true,hair,0,.155,.025,.14,.10,.13);for(const side of [-1,1]){this.mesh(head,true,face,side*.132,.06,.003,.022,.037,.023);this.mesh(head,true,0x39302d,side*.046,.083,-.116,.014,.009,.008);}this.mesh(head,true,face,0,.051,-.134,.022,.028,.025);this.mesh(head,true,0x925f50,0,.008,-.118,.036,.007,.008);
    if(i%4===0)this.mesh(head,true,hair,0,.035,.115,.115,.19,.08);
    if(i%5===0){this.mesh(head,true,coat,0,.185,0,.15,.085,.15);this.mesh(head,false,coat,0,.175,-.135,.22,.03,.15);}
    for(const side of [-1,1]){const arm=new THREE.Group();arm.position.set(side*.245,1.27,0);root.add(arm);this.mesh(arm,false,coat,0,-.205,0,.145,.40,.17);this.mesh(arm,true,face,0,-.455,0,.065,.08,.065);arms.push(arm);
     const leg=new THREE.Group();leg.position.set(side*.115,.76,0);root.add(leg);this.mesh(leg,false,pants,0,-.33,0,.17,.66,.20);this.mesh(leg,false,0x302c27,0,-.685,-.065,.19,.13,.30);legs.push(leg);}
    if(i%3===0){this.mesh(root,false,0x48534d,0,1.08,.22,.34,.44,.20);this.mesh(root,false,0xa8a28d,0,1.26,.32,.27,.06,.04);}
    if(i%6===2)this.mesh(root,false,0x967252,.34,.68,.01,.23,.29,.19);
    this.scene.add(root);root.position.set(s.x,Math.max(.45,this.ground(s.x,s.z)),s.z);root.visible=false;
    const person:Person={root,head,arms,legs,route,distance,dir:i%2?1:-1,speed:.78+(i%5)*.12,phase:i*.91,pause:i%4===0?3:0,kind:i%4,x:s.x,z:s.z,yaw:Math.atan2(-s.tx,-s.tz),offset:0,yieldTime:0};
    if((i%5===1||i===6)&&this.dogClear(s.x,s.z))person.dog=this.makeDog(i,s.x,s.z);
    this.people.push(person);
   }
  }
 }
 private material(c:number){let m=this.materialCache.get(c);if(!m){m=new THREE.MeshStandardMaterial({color:c,roughness:.82});this.materialCache.set(c,m);this.mats.add(m);}return m;}
 private mesh(g:THREE.Group,sphere:boolean,c:number,x:number,y:number,z:number,a:number,b:number,d:number){const o=new THREE.Mesh(sphere?this.sphereGeo:this.boxGeo,this.material(c));o.position.set(x,y,z);o.scale.set(a,b,d);g.add(o);return o;}
 private makeDog(i:number,x:number,z:number):Dog{
  const root=new THREE.Group(),legs:THREE.Group[]=[],tail=new THREE.Group(),coat=[0xc1a67f,0x40352a,0xe2ded1,0x9a7048][i%4];this.scene.add(root);
  root.scale.setScalar(.75+(i%3)*.15);
  const fur=this.material(coat);
  root.add(new THREE.Mesh(this.dogBody,fur),new THREE.Mesh(this.dogHead,fur),
    new THREE.Mesh(this.dogHarness,this.material(0x904438)));
  this.mesh(root,true,0x282524,0,.538,-.625,.043,.031,.024);
  for(const side of [-1,1]){
    this.mesh(root,true,0x211d19,side*.104,.620,-.455,.017,.017,.014);
    const ear=this.mesh(root,true,coat,side*.13,.562,-.337,.041,.108,.065);
    ear.rotation.z=side*.18;ear.rotation.x=-.22;
    for(let j=0;j<2;j++){
      const leg=new THREE.Group();leg.position.set(side*.122,.37,j===0?-.205:.267);
      leg.add(new THREE.Mesh(this.dogLegs[j],fur));
      this.mesh(leg,true,coat,0,-.335,-.054,.044,.034,.075);
      root.add(leg);legs.push(leg);
    }
  }
  tail.position.set(0,.48,.35);tail.add(new THREE.Mesh(this.dogTail,fur));root.add(tail);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,0,0,0,0,0],3));const mat=new THREE.LineBasicMaterial({color:0x55483b});const lead=new THREE.Line(geometry,mat);lead.frustumCulled=false;this.geos.add(geometry);this.mats.add(mat);this.scene.add(lead);root.visible=lead.visible=false;
  return {root,legs,tail,lead,x,z,yaw:0,phase:i};
 }
 private chasePose(p:Person,dt:number,nx:number,nz:number,moved:number,targetX:number,targetZ:number){
  const speed=dt>0?moved/dt:0,run=Math.min(1,speed/3.2),moving=speed>.02;
  const dx=moving?nx-p.x:targetX-p.x,dz=moving?nz-p.z:targetZ-p.z;
  if(Math.hypot(dx,dz)>.03){const yaw=Math.atan2(-dx,-dz);p.yaw+=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw))*Math.min(1,dt*12);}
  p.x=nx;p.z=nz;
  if(moving)p.phase+=moved*(5.8-2.3*run);
  p.root.position.set(nx,Math.max(.45,this.ground(nx,nz))+(moving?Math.abs(Math.sin(p.phase))*(.025+.065*run):0),nz);
  p.root.rotation.set(moving?.10*run:0,p.yaw,0);
  const blend=Math.min(1,dt*14),reach=!moving&&Math.hypot(targetX-nx,targetZ-nz)<.9;
  for(let j=0;j<2;j++){
   const swing=moving?Math.sin(p.phase+j*Math.PI)*(.48+.65*run):0;
   p.legs[j].rotation.x=THREE.MathUtils.lerp(p.legs[j].rotation.x,swing,blend);
   p.arms[j].rotation.x=THREE.MathUtils.lerp(p.arms[j].rotation.x,reach?-.9:-swing*.75,blend);
  }
  p.head.rotation.y=THREE.MathUtils.lerp(p.head.rotation.y,0,blend);
 }
 update(dt:number,playerX:number,playerZ:number,playerY:number,busBlocked:(x:number,z:number)=>boolean,forecast:readonly VehicleForecast[]=[],controlledDog?:ControlledDog){
  this.time+=dt;this.attendant.update(dt,playerX,playerZ,playerY);
  for(const p of this.people){
   const near=Math.hypot(p.x-playerX,p.z-playerZ)<120;p.root.visible=near;
   const d=p.dog,controlled=!!d&&d.root.userData.animalControlled;
   if(d&&controlled){
    d.lead.visible=false;
    if(controlledDog?.root===d.root){
     const trail=p.chaseTrail??=[{x:p.x,z:p.z}];
     const target=d.root.position;
     const safe=(x:number,z:number)=>this.clear(x,z)&&!busBlocked(x,z)&&forecastRisk(x,z,forecast)<.25&&Math.abs(this.ground(x,z)-this.ground(p.x,p.z))<.65;
     const step=dogOwnerStep(p.x,p.z,target.x,target.z,controlledDog.speed,dt,safe);
     this.chasePose(p,dt,step.x,step.z,step.moved,target.x,target.z);
     const last=trail[trail.length-1];
     if(Math.hypot(p.x-last.x,p.z-last.z)>.55)trail.push({x:p.x,z:p.z});
    }
    continue;
   }
   if(d&&p.chaseTrail){
    // The dog is restored by AnimalPlayer.release; the owner walks back along
    // the actual pursuit path before rejoining their original mapped route.
    d.lead.visible=false;d.root.visible=Math.hypot(d.x-playerX,d.z-playerZ)<120&&this.dogClear(d.x,d.z);
    const trail=p.chaseTrail;
    while(trail.length>1&&Math.hypot(p.x-trail[trail.length-1].x,p.z-trail[trail.length-1].z)<.12)trail.pop();
    const target=trail[trail.length-1];
    const safe=(x:number,z:number)=>this.clear(x,z)&&!busBlocked(x,z)&&forecastRisk(x,z,forecast)<.25;
    const step=dogOwnerStep(p.x,p.z,target.x,target.z,1.8,dt,safe,0);
    this.chasePose(p,dt,step.x,step.z,step.moved,target.x,target.z);
    if(trail.length===1&&Math.hypot(p.x-target.x,p.z-target.z)<.015){p.chaseTrail=undefined;p.root.rotation.x=0;}
    continue;
   }
   if(d)d.root.visible=d.lead.visible=near&&this.dogClear(d.x,d.z);
   if(!near)continue;
   const playerDist=Math.hypot(p.x-playerX,p.z-playerZ),close=playerDist<1.65&&Math.abs(playerY-p.root.position.y)<2;
   p.pause=Math.max(0,p.pause-dt);
   const n=nextWalkDistance(p.distance,p.dir,p.speed,dt,p.route.totalLength),q=sampleCompiledRoute(p.route,n.distance),base=sampleCompiledRoute(p.route,p.distance);
   const risk=forecastRisk(p.x,p.z,forecast);p.yieldTime=risk>.14?1.1:Math.max(0,p.yieldTime-dt);
   const refuge=p.yieldTime>0?chooseRefuge(p.x,p.z,[-2.8,-2,-1.2,-.6,.6,1.2,2,2.8].map(offset=>({x:base.x+base.rx*offset,z:base.z+base.rz*offset,offset})),forecast,(x,z)=>this.clear(x,z)&&!busBlocked(x,z)&&!this.people.some(a=>a!==p&&a.root.visible&&Math.hypot(a.x-x,a.z-z)<.65)):null;
   let escaping=false,escapeYaw=p.yaw;
   if(refuge){const dx=refuge.x-p.x,dz=refuge.z-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*(risk>.6?3.1:1.8));if(d>.01){const x=p.x+dx/d*step,z=p.z+dz/d*step;if(this.clear(x,z)&&(!busBlocked(x,z)||forecastRisk(x,z,forecast)<risk)){p.x=x;p.z=z;p.offset=(p.x-base.x)*base.rx+(p.z-base.z)*base.rz;p.phase+=dt*14;escaping=true;escapeYaw=Math.atan2(-dx,-dz);}}}
   if(!p.yieldTime){p.offset*=Math.exp(-dt*2);}
   q.x+=q.rx*p.offset;q.z+=q.rz*p.offset;
   const crowded=this.people.some(a=>a!==p&&a.root.visible&&Math.hypot(q.x-a.x,q.z-a.z)<.62&&Math.hypot(q.x-a.x,q.z-a.z)<Math.hypot(p.x-a.x,p.z-a.z));
   let moving=!p.yieldTime&&!close&&!crowded&&this.attendant.distance(q.x,q.z)>.65&&(!p.dog||p.dog.root.userData.animalControlled||!p.dog.root.visible||Math.hypot(p.x-p.dog.x,p.z-p.dog.z)<2.2)&&p.pause===0&&this.clear(q.x,q.z)&&!busBlocked(q.x,q.z)&&forecastRisk(q.x,q.z,forecast)<.25;
   if(moving){p.distance=n.distance;p.dir=n.dir;p.x=q.x;p.z=q.z;p.phase+=dt*p.speed*7;if(n.distance===0||n.distance===p.route.totalLength)p.pause=1.2+p.kind*.5;}
   else if(!p.yieldTime&&!close&&!crowded&&p.pause===0){p.dir=p.dir===1?-1:1;p.pause=.8;}
   const desired=escaping?escapeYaw:p.yieldTime>0?p.yaw:close?Math.atan2(p.x-playerX,p.z-playerZ):Math.atan2(-q.tx*p.dir,-q.tz*p.dir);
   p.yaw+=Math.atan2(Math.sin(desired-p.yaw),Math.cos(desired-p.yaw))*Math.min(1,dt*6);
   p.root.position.set(p.x,Math.max(.45,this.ground(p.x,p.z))+(moving||escaping?Math.abs(Math.sin(p.phase))*(escaping?.045:.022):0),p.z);p.root.rotation.set(0,p.yaw,0);
   const wave=!p.yieldTime&&close&&p.kind===1?Math.sin(this.time*5)*.18-.95:0;
   for(let j=0;j<2;j++){const swing=moving||escaping?Math.sin(p.phase+j*Math.PI)*(escaping?.83:.47):0;p.legs[j].rotation.x=THREE.MathUtils.lerp(p.legs[j].rotation.x,swing,dt*10);p.arms[j].rotation.x=THREE.MathUtils.lerp(p.arms[j].rotation.x,j===1&&wave!==0?wave:-swing*.62,dt*10);}
   p.head.rotation.y=p.yieldTime>0?Math.sin(this.time*2)*.35:p.kind===2&&!moving?Math.sin(this.time*.5+p.phase)*.55:0;
   if(p.dog&&!p.dog.root.userData.animalControlled){const d=p.dog,tx=p.x+Math.cos(p.yaw)*1.0+Math.sin(p.yaw)*.30,tz=p.z-Math.sin(p.yaw)*1.0+Math.cos(p.yaw)*.30,dx=tx-d.x,dz=tz-d.z,l=Math.hypot(dx,dz);
    if(l>.12){const step=Math.min(l,dt*(p.yieldTime>0?3.5:1.55)),x=d.x+dx/l*step,z=d.z+dz/l*step;if(this.clear(x,z)&&this.dogClear(x,z)&&(!busBlocked(x,z)||forecastRisk(x,z,forecast)<forecastRisk(d.x,d.z,forecast))){d.x=x;d.z=z;d.yaw=Math.atan2(-dx,-dz);d.phase+=dt*10;}}
    d.root.position.set(d.x,Math.max(.45,this.ground(d.x,d.z)),d.z);d.root.rotation.y=d.yaw;d.root.visible=d.lead.visible=this.dogClear(d.x,d.z)&&Math.hypot(p.x-d.x,p.z-d.z)<3.5;
    for(let j=0;j<4;j++)d.legs[j].rotation.x=l>.15?Math.sin(d.phase+(j%2)*Math.PI+(j>1?Math.PI:0))*(p.yieldTime>0?.72:.45):0;d.tail.rotation.y=Math.sin(this.time*7+d.phase)*.42;
    const pos=d.lead.geometry.getAttribute('position'),hx=p.x+Math.cos(p.yaw)*.32,hz=p.z-Math.sin(p.yaw)*.32,hy=p.root.position.y+.86;
    const size=d.root.scale.y,anchorX=d.x-Math.sin(d.yaw)*.094*size,anchorZ=d.z-Math.cos(d.yaw)*.094*size,dy=d.root.position.y+.621*size;
    pos.setXYZ(0,hx,hy,hz);pos.setXYZ(1,(hx+anchorX)/2,(hy+dy)/2-.17,(hz+anchorZ)/2);pos.setXYZ(2,anchorX,dy,anchorZ);pos.needsUpdate=true;
   }
  }
 }
 vulnerablePositions(){const out:{x:number;z:number}[]=[];if(this.attendant.stationVisible)out.push({x:ATTENDANT_STATION.x,z:ATTENDANT_STATION.z});for(const p of this.people){if(!p.root.visible)continue;out.push({x:p.x,z:p.z});if(p.dog&&p.dog.root.visible&&!p.dog.root.userData.animalControlled)out.push({x:p.dog.x,z:p.dog.z});}return out;}
 distanceToNearest(x:number,z:number){let d=this.attendant.distance(x,z);for(const p of this.people){if(!p.root.visible)continue;d=Math.min(d,Math.hypot(x-p.x,z-p.z));if(p.dog&&p.dog.root.visible&&!p.dog.root.userData.animalControlled)d=Math.min(d,Math.hypot(x-p.dog.x,z-p.dog.z));}return d;}
 near(x:number,z:number,r=.65){return this.distanceToNearest(x,z)<r;}
 hide(){this.attendant.hide();for(const p of this.people){p.root.visible=false;if(p.dog)p.dog.root.visible=p.dog.lead.visible=false;}}
 threats():Threat[]{const out:Threat[]=[];if(this.attendant.stationVisible)out.push({x:ATTENDANT_STATION.x,z:ATTENDANT_STATION.z,radius:3.4});for(const p of this.people){if(!p.root.visible)continue;out.push({x:p.x,z:p.z,radius:3.4});if(p.dog&&p.dog.root.visible&&!p.dog.root.userData.animalControlled)out.push({x:p.dog.x,z:p.dog.z,radius:6});}return out;}
 selectableAnimals(){return this.people.flatMap(p=>p.dog?[{root:p.dog.root,kind:'dog' as const,pose:(t:number,s:number,wet:boolean,air:boolean,feed:boolean)=>{const d=p.dog!;for(let j=0;j<4;j++)d.legs[j].rotation.x=s>.05?Math.sin(t*(wet?10:8)+(j%2)*Math.PI+(j>1?Math.PI:0))*.6:0;d.tail.rotation.y=Math.sin(t*7)*.4;d.root.rotation.x=feed?-.13:0;}}]:[]);}
 dispose(){this.attendant.dispose();for(const p of this.people){p.root.removeFromParent();p.dog?.root.removeFromParent();p.dog?.lead.removeFromParent();}this.geos.forEach(g=>g.dispose());this.mats.forEach(m=>m.dispose());}
}
