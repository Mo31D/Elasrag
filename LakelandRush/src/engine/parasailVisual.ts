import * as THREE from 'three';
import type {BoatMotion} from '../game/waterNavigation';
import type {Flight} from '../game/parasailing';
export class ParasailVisual {
 private root=new THREE.Group();
 private wing=new THREE.Group();
 private harness=new THREE.Group();
 private rope:THREE.Mesh<THREE.CylinderGeometry,THREE.MeshStandardMaterial>;
 constructor(scene:THREE.Scene){
  this.root.name='Parasailing equipment';this.root.add(this.wing,this.harness);scene.add(this.root);
  const cloth=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.82});
  const geo=new THREE.SphereGeometry(3.5,48,16,0,Math.PI*2,0,Math.PI*.48);
  const pos=geo.getAttribute('position'),colors:number[]=[];
  const palette=[0x153f78,0xf4f0de,0xdb5140,0xf4f0de,0x153f78,0xf4f0de,0xdb5140,0xf4f0de];
  for(let i=0;i<pos.count;i++){
   const a=(Math.atan2(pos.getZ(i),pos.getX(i))+Math.PI*2)%(Math.PI*2);
   const c=new THREE.Color(palette[Math.floor(a/(Math.PI*2)*palette.length)%palette.length]);
   const shade=.94+.06*Math.cos(a*24);colors.push(c.r*shade,c.g*shade,c.b*shade);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.scale(1,.64,.92);geo.translate(0,4.6,0);
  this.wing.add(new THREE.Mesh(geo,cloth));
  const points:number[]=[];for(let i=0;i<24;i++){
   const a=i*Math.PI/12;points.push(Math.cos(a)*3.49,4.73,Math.sin(a)*3.21,Math.cos(a)>0?.22:-.22,.25,0);
  }
  const lines=new THREE.BufferGeometry();lines.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  this.wing.add(new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:0xdce2dd})));
  const web=new THREE.MeshStandardMaterial({color:0x292b2e,roughness:.85});
  const orange=new THREE.MeshStandardMaterial({color:0xe47727,roughness:.8});
  const add=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material)=>{
   const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);this.harness.add(o);
  };
  add(.45,.13,.36,0,-.17,0,web);add(.36,.085,.4,0,.06,0,orange);
  for(const side of [-1,1]){add(.09,.44,.065,side*.16,.25,-.15,web);add(.10,.13,.34,side*.13,-.35,0,web);add(.07,.48,.07,side*.24,.36,0,orange);}
  this.rope=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,1,6),new THREE.MeshStandardMaterial({color:0xe4d4aa,roughness:.9}));
  this.rope.frustumCulled=false;scene.add(this.rope);
 }
 update(b:BoatMotion,s:Flight,player:THREE.Vector3,roll:number,first:boolean,t:number){
  this.root.position.copy(player);this.root.rotation.set(0,b.yaw,roll);
  this.harness.position.y=.91;this.harness.visible=!first;
  this.wing.position.y=1.26;this.wing.scale.setScalar(Math.max(.05,Math.min(1,s.extension*3)));
  this.wing.rotation.z=Math.sin(t*2.3)*.035*s.extension;this.wing.visible=s.extension>.035;
  const a=new THREE.Vector3(b.x+Math.sin(b.yaw)*2.61,.77,b.z+Math.cos(b.yaw)*2.61);
  const end=player.clone().add(new THREE.Vector3(0,.96,0)),dir=end.clone().sub(a);
  this.rope.position.copy(a).add(end).multiplyScalar(.5);this.rope.scale.y=Math.max(.01,dir.length());
  this.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
 }
 dispose(){
  this.root.removeFromParent();this.rope.removeFromParent();const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();
  this.root.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});
  geos.add(this.rope.geometry);mats.add(this.rope.material);geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
 }
}
