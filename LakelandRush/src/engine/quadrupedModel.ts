import * as THREE from 'three';
import {batchAnimalDetail} from './animalDetail';

type V=[number,number,number];
type Leg={hip:THREE.Group;joint:THREE.Group;foot:THREE.Group;upper:number;lower:number;ground:number};
type Kind='sheep'|'dog';
const TAU=Math.PI*2;

// Original meshes. All opaque detail is vertex coloured and batched per joint;
// no additional network asset or per-animal texture is required.
export function createQuadruped(kind:Kind,variant=0){
 const sheep=kind==='sheep';
 const root=new THREE.Group(), torso=new THREE.Group(), neck=new THREE.Group(), head=new THREE.Group(), tail=new THREE.Group();
 const jaw=new THREE.Group(),ears:THREE.Group[]=[],legs:Leg[]=[];
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.91});
 const coat=sheep?0x81848a:[0xa96a39,0x49403a,0xc6a47b,0x935a3c][variant%4];
 const light=sheep?0xddd7cd:[0xe6c197,0x948071,0xead4b7,0xd9a678][variant%4];
 const dark=sheep?0x484645:0x362821;
 function shape(parent:THREE.Group,pos:V,size:V,colour:number,h=14,v=10,fleece=0,gradient=0){
  const geo=new THREE.SphereGeometry(1,h,v),p=geo.getAttribute('position'),colors=[];
  const base=new THREE.Color(colour);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const weave=Math.sin(x*23+y*29+z*17)*Math.cos(y*37-z*19+x*11);
   const wave=Math.sin(x*10-z*15)*Math.cos(y*17+z*12);
   const bump=1+fleece*(weave*.55+wave*.45);
   p.setXYZ(i,x*bump,y*bump,z*bump);
   const shade=1+(y*.055+wave*.046+weave*.027)*(sheep?1.4:1)+gradient*z;
   colors.push(base.r*shade,base.g*shade,base.b*shade);
  }
  geo.computeVertexNormals();geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geo,mat);mesh.position.set(...pos);mesh.scale.set(...size);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 }
 // A single longitudinal skin blends chest, waist and hips without
 // intersecting primitive seams. Each ring is [z, centreY, halfWidth, halfHeight].
 function skin(parent:THREE.Group,rings:number[][],palette:(z:number,y:number,x:number)=>THREE.Color,bumps=0,segments=28){
  const positions:number[]=[],colors:number[]=[],uv:number[]=[],indices:number[]=[];
  const sections=(rings.length-1)*5;
  const sample=(i:number,j:number,t:number)=>{
   const p=rings[Math.max(0,i-1)][j],q=rings[i][j],r=rings[i+1][j],u=rings[Math.min(i+2,rings.length-1)][j];
   return .5*((2*q)+(-p+r)*t+(2*p-5*q+4*r-u)*t*t+(-p+3*q-3*r+u)*t*t*t);
  };
  for(let row=0;row<=sections;row++){
   const f=row*(rings.length-1)/sections,i=Math.min(rings.length-2,Math.floor(f)),t=f-i;
   const z=sample(i,0,t),cy=sample(i,1,t),w=Math.max(.001,sample(i,2,t)),h=Math.max(.001,sample(i,3,t));
   for(let j=0;j<segments;j++){
    const theta=j*TAU/segments,cs=Math.cos(theta),sn=Math.sin(theta);
    const texture=Math.sin(z*63+theta*12)*Math.cos(z*43-theta*9)*.55+Math.sin(z*26+theta*5)*Math.cos(z*35+theta*3)*.45;
    const bump=1+bumps*texture;
    positions.push(cs*w*bump,cy+sn*h*bump,z);uv.push(j/segments,row/sections);
    const tone=palette(z,sn,cs),shade=1+.087*texture+.083*sn;
    colors.push(tone.r*shade,tone.g*shade,tone.b*shade);
   }
  }
  for(let i=0;i<sections;i++)for(let j=0;j<segments;j++){
   const a=i*segments+j,b=i*segments+(j+1)%segments;
   indices.push(a,b,a+segments,b,b+segments,a+segments);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 }
 const colour=(c:number)=>new THREE.Color(c);
 const pivot=(parent:THREE.Group,pos:V)=>{const g=new THREE.Group();g.position.set(...pos);parent.add(g);return g;};
 const hipY=sheep?.49:.43;
 torso.name='torso';torso.position.y=hipY;root.add(torso);
 if(sheep){
  const fleece=colour(coat),tips=colour(0xb1aba6);
  skin(torso,[[-.56,.205,.012,.021],[-.45,.214,.195,.237],[-.28,.194,.302,.337],[-.01,.196,.345,.365],[.28,.172,.322,.329],[.48,.143,.242,.267],[.604,.156,.015,.024]],(z,y,x)=>
   fleece.clone().lerp(tips,THREE.MathUtils.clamp(.31+y*.08+Math.sin(z*23+x*13)*.12,0,1)),.062,52);
 }else{
  const fur=colour(coat),bib=colour(light),saddle=colour(dark);
  skin(torso,[[-.445,.105,.014,.022],[-.36,.085,.133,.163],[-.23,.075,.161,.200],[-.04,.075,.156,.169],[.17,.094,.138,.142],[.29,.104,.153,.161],[.43,.109,.105,.123],[.49,.125,.009,.018]],(z,y,x)=>
   fur.clone().lerp(bib,THREE.MathUtils.clamp((-y-.18)*1.15+(z<-.11?.15:0)-Math.abs(x)*.12,0,.91))
    .lerp(saddle,Math.max(0,y-.24)*.38),.016,32);
 }
 neck.name='neck';neck.position.set(0,sheep?.29:.21,sheep?-.34:-.30);torso.add(neck);
 const neckMesh=shape(neck,[0,.008,-.041],sheep?[.18,.268,.201]:[.129,.183,.167],sheep?0xb9afa0:coat,24,16,sheep?.043:0);
 neckMesh.rotation.x=sheep?.49:.58;
 head.position.set(0,sheep?.084:.075,sheep?-.195:-.139);neck.add(head);
 if(sheep){
  const face=colour(light),muzzle=colour(0xbfb6ab);
  skin(head,[[-.302,-.112,.026,.026],[-.24,-.091,.070,.068],[-.16,-.051,.086,.091],[-.084,0,.113,.132],[.012,.030,.135,.153],[.107,.054,.096,.115],[.155,.049,.006,.012]],
   (z,y)=>face.clone().lerp(muzzle,Math.max(0,(-z-.06)*3.1-y*.20)),.018,28);
  shape(head,[0,-.111,-.291],[.061,.031,.030],0x605d58,14,10);
 }else{
  const fur=colour(coat),bib=colour(light),saddle=colour(dark);
  skin(head,[[-.249,-.030,.030,.025],[-.208,-.028,.067,.049],[-.13,-.029,.075,.063],[-.074,.013,.111,.112],[.018,.029,.119,.121],[.09,.027,.095,.098],[.143,.013,.016,.024]],
   (z,y)=>fur.clone().lerp(bib,THREE.MathUtils.clamp((-z-.07)*5.3-y*.14,0,.84)).lerp(saddle,Math.max(0,y-.50)*.22),.012,28);
  shape(head,[0,-.026,-.235],[.055,.032,.041],0x1b1817,14,10);
  shape(head,[.012,-.011,-.257],[.021,.008,.013],0x504541,12,8);
 }
 jaw.position.set(0,-.052,-.065);head.add(jaw);
 shape(jaw,[0,sheep?-.087:-.041,sheep?-.094:-.076],sheep?[.081,.043,.123]:[.083,.035,.12],sheep?light:dark);
 for(const sign of [-1,1]){
  const eyeX=sign*(sheep?.112:.105);
  shape(head,[eyeX,.045,-.078],[.029,.025,.029],sheep?0x675846:dark);
  shape(head,[eyeX*1.11,.045,-.084],[.016,.014,.017],0x1c1715);
  shape(head,[eyeX*1.22,.054,-.089],[.004,.004,.004],0xe9ddc2,8,6);
  shape(head,[sign*(sheep?.032:.035),sheep?-.105:-.027,sheep?-.294:-.266],[.011,.006,.006],0x191717,8,6);
  const ear=pivot(head,[sign*(sheep?.102:.103),.083,.036]);ears.push(ear);
  if(sheep){
   shape(ear,[sign*.107,.02,.004],[.132,.039,.069],light).rotation.z=sign*.24;
   shape(ear,[sign*.118,-.001,-.013],[.091,.025,.048],0x9e837c).rotation.z=sign*.24;
  }else{
   shape(ear,[sign*.043,-.058,.008],[.065,.125,.071],coat).rotation.z=sign*.27;
   shape(ear,[sign*.047,-.062,-.014],[.043,.088,.053],dark).rotation.z=sign*.27;
  }
 }
 tail.position.set(0,sheep?.28:.13,sheep?.51:.36);torso.add(tail);
 if(sheep){shape(tail,[0,-.065,.046],[.088,.149,.084],light,18,12,.043).rotation.x=-.26;}
 else{
  shape(tail,[0,.068,.095],[.052,.063,.146],coat,18,12).rotation.x=-.56;
  const tip=pivot(tail,[0,.12,.193]);
  shape(tip,[0,.066,.055],[.044,.055,.109],coat,18,12).rotation.x=-.73;
  shape(tip,[0,.116,.106],[.032,.045,.061],light).rotation.x=-.86;
 }
 for(const back of [false,true])for(const sign of [-1,1]){
  const hip=pivot(torso,[sign*(sheep?.205:.119),0,back?(sheep?.31:.277):(sheep?-.282:-.251)]);
  const upper=sheep?(back?.24:.23):(back?.208:.199),lower=sheep?.208:.192;
  const joint=pivot(hip,[0,-upper,0]),foot=pivot(joint,[0,-lower,0]);foot.name='foot-'+legs.length;
  shape(hip,[0,-upper*.37,0],sheep?[.067,.169,.073]:[back?.080:.056,.153,back?.112:.069],sheep?light:coat,18,12);
  shape(joint,[0,-lower*.53,0],sheep?[.035,.155,.039]:[.034,.139,.040],light,14,10);
  if(sheep){
   for(const toe of [-1,1])shape(foot,[toe*.025,.005,-.016],[.026,.040,.06],dark,12,8);
  }else{
   shape(foot,[0,.001,-.027],[.047,.038,.072],dark,14,9);
   for(const toe of [-1,0,1])shape(foot,[toe*.025,-.009,-.073],[.018,.022,.029],dark,10,7);
  }
  legs.push({hip,joint,foot,upper,lower,ground:hipY-(sheep?.043:.039)});
 }
 if(!sheep){
  const collarGeo=new THREE.TorusGeometry(.13,.018,7,22),collarColor=new THREE.Color(0x81372c);
  collarGeo.setAttribute('color',new THREE.Float32BufferAttribute(Array.from({length:collarGeo.getAttribute('position').count},()=>[collarColor.r,collarColor.g,collarColor.b]).flat(),3));
  const collar=new THREE.Mesh(collarGeo,mat);
  collar.rotation.x=Math.PI/2-.45;collar.position.set(0,.012,-.025);neck.add(collar);
  shape(neck,[0,-.096,-.124],[.027,.036,.013],0xb0854d,12,8);
 }
 batchAnimalDetail(root);
 // Solve foot placement with a two-segment IK leg rather than simply rocking
 // the legs. The stance phase pushes back at the same speed the body advances.
 const clamp=THREE.MathUtils.clamp;
 let cycle=variant*.13,lastTime:number|undefined,strideSpeed=0,feedBlend=0,wetBlend=0;
 function pose(t:number,speed:number,wet:boolean,feed:boolean,delta?:number){
  const dt=delta??(lastTime===undefined||t<lastTime?0:Math.min(.067,t-lastTime));lastTime=t;
  const snap=delta===0||dt<=0;
  const blend=(a:number,b:number,k:number)=>snap?b:a+(b-a)*(1-Math.exp(-dt*k));
  strideSpeed=blend(strideSpeed,speed,10);feedBlend=blend(feedBlend,feed?1:0,7);wetBlend=blend(wetBlend,wet?1:0,8);
  const running=clamp((strideSpeed-(sheep?1.2:1.4))/(sheep?2.8:3.8),0,1);
  const active=clamp(strideSpeed/.25,0,1);
  const reach=(sheep?.12:.10)+running*(sheep?.19:.25);
  const hz=wet?(.45+strideSpeed*2.9)*active:Math.min(5,Math.max(.1,strideSpeed/(reach*3.4)));
  cycle=(cycle+dt*hz)%1;
  const bodyBob=Math.sin(cycle*2*TAU)*active*(.009+.025*running);
  torso.position.y=hipY+bodyBob-wetBlend*(sheep?.23:.21);
  torso.rotation.x=-feedBlend*(sheep?.17:.11)+active*running*Math.sin(cycle*TAU)*.055;
  torso.rotation.z=Math.sin(cycle*TAU)*active*(.017+.019*running);
  neck.rotation.x=-feedBlend*(sheep?.97:.60)+wetBlend*.18+Math.sin(cycle*2*TAU)*active*.056;
  head.rotation.x=feedBlend*(sheep?-.29:-.18)+Math.sin(t*2.1)*.023*(1-active);
  head.rotation.y=(1-feedBlend)*(.115*Math.sin(t*.84+variant)+active*.026*Math.sin(cycle*TAU));
  jaw.rotation.x=feedBlend*(.12+.135*Math.max(0,Math.sin(t*(sheep?8.8:7.2))));
  tail.rotation.y=Math.sin(t*(sheep?3.5:7.8)+(variant*.72))*(sheep?.08:active*.21+.25);
  tail.rotation.x=(sheep?.035:.14)*Math.sin(cycle*TAU)+wetBlend*.22;
  ears.forEach((ear,i)=>{ear.rotation.z=(i?1:-1)*(Math.sin(t*7.2+i)*.018+active*.032*Math.sin(cycle*TAU));ear.rotation.x=active*running*.20*Math.sin(cycle*TAU+i);});
  for(let i=0;i<legs.length;i++){
   const {hip,joint,foot,upper,lower,ground}=legs[i];
   const diagonal=i===0||i===3?0:.5;
   const offset=THREE.MathUtils.lerp(diagonal,[0,.10,.53,.65][i],sheep?running*.62:running);
   const ph=(cycle+offset)%1,stance=.65-running*.20, swing=(ph-stance)/(1-stance);
   const z=(ph<stance?(ph/stance*2-1):Math.cos(Math.PI*swing))*reach*active;
   const lift=(ph<stance?0:Math.sin(Math.PI*swing))*(.069+running*.074)*active;
   const restBend=sheep?.06:.058;
   const forward=-(z+wetBlend*Math.sin(ph*TAU)*.122);
   const down=ground+bodyBob-restBend-lift-wetBlend*(.071+.065*Math.cos(ph*TAU));
   const len=clamp(Math.hypot(forward,down),Math.abs(upper-lower)+.001,upper+lower-.001);
   const knee=(i<2?-1:1)*(Math.PI-Math.acos(clamp((upper*upper+lower*lower-len*len)/(2*upper*lower),-1,1)));
   hip.rotation.x=Math.atan2(forward,down)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee));
   joint.rotation.x=knee;
   foot.rotation.x=-hip.rotation.x-knee+(ph<stance?0:lift*3)+wetBlend*.2;
   foot.position.y=-lower-(1-wetBlend)*restBend*(ph<stance?1:.35);
  }
 }
 pose(0,0,false,false,0);
 root.name=sheep?'Herdwick sheep':'Lakeland dog';
 return {root,pose};
}
