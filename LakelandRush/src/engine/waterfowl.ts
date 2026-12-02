import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {BirdAttitude, BirdFlightPose} from './animalPlayer';

export type WaterfowlKind = 'drake' | 'hen' | 'swan';
type V = [number, number, number];
type Painter = (x: number, y: number, z: number) => THREE.Color;
type NeckShape = {points: V[]; radii: number[]; pitch: number};
type Wing = {folded: THREE.Mesh; shoulder: THREE.Group; wrist: THREE.Group};
export interface BirdVisual {
  root: THREE.Group;
  setLowDetail(low: boolean): void;
  pose(time: number, speed: number, wet: boolean, air: boolean, feed: boolean,
       flight?: BirdFlightPose, attitude?: BirdAttitude): void;
}
const color = (value: number) => new THREE.Color(value);
const fixed = (value: number): Painter => { const c = color(value); return () => c; };
const v = (p: V) => new THREE.Vector3(...p);
const mix = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;
const TAU = Math.PI * 2;

function painted(geometry: THREE.BufferGeometry, paint: Painter) {
  const points = geometry.attributes.position, colors = [];
  for (let i = 0; i < points.count; i++) {
    const c = paint(points.getX(i), points.getY(i), points.getZ(i));
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.deleteAttribute('uv');
  return geometry;
}

function oval(at: V, dimensions: V, paint: Painter, pitch = 0, segments = 16) {
  const geometry = new THREE.SphereGeometry(1, segments, Math.max(6, Math.floor(segments * .66)));
  geometry.scale(...dimensions);
  geometry.rotateX(pitch);
  geometry.translate(...at);
  return painted(geometry, paint);
}

function batch(parts: THREE.BufferGeometry[]) {
  for (const part of parts) if (!part.index) part.setIndex(Array.from({length:part.attributes.position.count},(_,i)=>i));
  const out = mergeGeometries(parts);
  for (const geometry of parts) geometry.dispose();
  if (!out) throw new Error('Could not merge waterfowl geometry');
  return out;
}

// A closed, spatially lofted profile rather than a collection of visible balls.
// The second radial scale shapes a flattened bill or blends a neck into the breast.
function loft(points: V[], radii: number[], flatten: number, rings = 28, slices = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map(v), false, 'catmullrom');
  const vertices: number[] = [], triangles: number[] = [];
  const x = new THREE.Vector3(1, 0, 0);
  const tangent = new THREE.Vector3(), across = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    const u = i / rings, p = curve.getPoint(u);
    curve.getTangent(u, tangent);
    across.crossVectors(tangent, x).normalize();
    const f = u * (radii.length - 1), k = Math.min(radii.length - 2, Math.floor(f));
    const r = Math.max(.001, mix(radii[k], radii[k + 1], f - k));
    for (let j = 0; j < slices; j++) {
      const a = j / slices * TAU, rx = Math.cos(a) * r, ry = Math.sin(a) * r * flatten;
      vertices.push(p.x + rx, p.y + across.y * ry, p.z + across.z * ry);
      if (i < rings) {
        const A = i * slices + j, B = i * slices + ((j + 1) % slices);
        triangles.push(A, B, A + slices, B, B + slices, A + slices);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

const palette = {
  drake: {belly: 0xc2c3b7, back: 0x6a685d, chest: 0x552c26, mantle: 0x777469, edge: 0xa2a098, primary: 0x484843, head: 0x165744, foot: 0xc56c2d, upperBill: 0xccb73b, lowerBill: 0xaa942b},
  hen: {belly: 0xa28a70, back: 0x634b37, chest: 0x8b7357, mantle: 0x705339, edge: 0xc09d70, primary: 0x514233, head: 0xa38e72, foot: 0xab632d, upperBill: 0x766951, lowerBill: 0xb6773d},
  swan: {belly: 0xd7dbdd, back: 0xf2f0e6, chest: 0xf1eee4, mantle: 0xf1f0e9, edge: 0xe1e2dc, primary: 0xe6e4dc, head: 0xf4f0e7, foot: 0x353637, upperBill: 0xeb861e, lowerBill: 0xcf7017},
};
function neckShapes(swan: boolean): [NeckShape, NeckShape, NeckShape] {
  if (swan) return [
    {points:[[0,.238,-.24],[0,.385,-.445],[0,.585,-.51],[0,.788,-.365],[0,.986,-.34],[0,1.04,-.486]],radii:[.129,.115,.080,.067,.066,.090],pitch:-.18},
    {points:[[0,.238,-.24],[0,.35,-.46],[0,.385,-.64],[0,.394,-.81],[0,.398,-.98],[0,.406,-1.11]],radii:[.144,.103,.078,.068,.062,.084],pitch:.01},
    {points:[[0,.238,-.24],[0,.35,-.44],[0,.35,-.64],[0,.27,-.79],[0,.13,-.85],[0,-.038,-.87]],radii:[.145,.119,.081,.067,.066,.09],pitch:-.94},
  ];
  return [
    {points:[[0,.21,-.23],[0,.30,-.29],[0,.416,-.31],[0,.48,-.355]],radii:[.141,.098,.083,.105],pitch:-.012},
    {points:[[0,.21,-.23],[0,.294,-.33],[0,.323,-.43],[0,.333,-.525]],radii:[.141,.099,.088,.098],pitch:.024},
    {points:[[0,.21,-.23],[0,.28,-.34],[0,.21,-.45],[0,.096,-.52]],radii:[.141,.102,.084,.097],pitch:-.72},
  ];
}

type Template = {
  body: THREE.BufferGeometry; neck: THREE.BufferGeometry; head: THREE.BufferGeometry;
  eyes: THREE.BufferGeometry; shin: THREE.BufferGeometry; foot: THREE.BufferGeometry;
  wings: {folded: THREE.BufferGeometry; proximal: THREE.BufferGeometry; distal: THREE.BufferGeometry}[];
  farBody: THREE.BufferGeometry; farNeck: THREE.BufferGeometry; farHead: THREE.BufferGeometry;
  neckPositions: THREE.Vector3[]; neckPitches: number[];
};
function makeTemplate(kind: WaterfowlKind): Template {
  const swan = kind === 'swan', hen = kind === 'hen', drake = kind === 'drake', p = palette[kind];
  const belly = color(p.belly), back = color(p.back), chest = color(p.chest), tint = color(p.head);
  const wingBase = color(p.mantle), edge = color(p.edge), low = color(p.primary);
  const dark = fixed(swan ? 0x212224 : 0x272521);
  const profile: V[] = [[0,.22,-.51],[0,.23,-.43],[0,.235,-.29],[0,.241,-.03],[0,.253,.20],[0,.29,.42],[0,.34,.56],[0,.36,.64]];
  const bodyPaint: Painter = (x,y,z) => {
    const upper = clamp((y - .18) * 3.7, 0, 1);
    const front = clamp((-z - (drake ? .18 : .24)) * 5, 0, 1);
    const channel = Math.sin(z * 151 + Math.sin(y * 70 + x * 31) * 2.1);
    const detail = hen ? .89 + .16*Math.sin(z*123+y*49+x*39)*Math.cos(y*99-z*26) + .13*Math.sin(z*47-y*83-x*53) :
      drake ? .98 + .027 * channel : .99 + .014 * channel;
    return belly.clone().lerp(back, upper).lerp(chest, front).multiplyScalar(detail);
  };
  const bodyRadii=[.003,.143,.24,.29,.255,.171,.071,.001];
  const tail: THREE.BufferGeometry[] = [painted(loft(profile,bodyRadii,.735,32,22),bodyPaint)];
  const farParts=[painted(loft(profile,bodyRadii,.735,16,12),bodyPaint)];
  for (let j = -3; j <= 3; j++) {
    tail.push(oval([j*.036,.354+(.018-Math.abs(j)*.004),.46-Math.abs(j)*.018],
      [.044,.024,.179 - Math.abs(j)*.018], fixed(drake ? (Math.abs(j) < 2 ? 0x37372e : 0xe8e6d9) : p.mantle), -.28, 10));
  }
  if(drake) {
    for (const side of [-1,1]) {
      const curl = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side*.022,.38,.48), new THREE.Vector3(side*.023,.424,.55),
        new THREE.Vector3(side*.020,.482,.55), new THREE.Vector3(side*.016,.494,.50),
        new THREE.Vector3(side*.018,.464,.474),
      ]);
      tail.push(painted(new THREE.TubeGeometry(curl,12,.016,6,false),fixed(0x1d211d)));
    }
  }

  const shapes = neckShapes(swan);
  const neckPaint: Painter = (x,y,z) => {
    const r = swan ? .98 + Math.sin(y * 17 + z * 12) * .025 : 1;
    if (drake && y > .310 && y < .366) return color(0xe6e6da);
    if (drake && y < .316) return chest.clone().lerp(tint, clamp((y-.25)*15,0,.35));
    if (hen) return tint.clone().multiplyScalar(.86 + .13 * Math.sin(y * 85 + z * 33 + x * 14));
    return tint.clone().multiplyScalar(r);
  };
  const makeNeck=(rings:number,slices:number)=>{
    const g=painted(loft(shapes[0].points,shapes[0].radii,.86,rings,slices),neckPaint);
    const morphs=shapes.slice(1).map(s=>loft(s.points,s.radii,.86,rings,slices));
    g.morphAttributes.position=morphs.map(m=>m.attributes.position);
    g.morphAttributes.normal=morphs.map(m=>m.attributes.normal);
    for(const morph of morphs)morph.dispose();
    return g;
  };
  const neck=makeNeck(26,16),farNeck=makeNeck(13,9);

  const head = [];
  const headColor: Painter = (x,y,z) => {
    if (drake) return color(0x17462f).lerp(color(0x257b69), clamp(.4+y*4+x*1.4,0,1));
    if (swan) return tint.clone().multiplyScalar(.96 + clamp(y+.11,0,.24)*.35);
    const stripe = Math.abs(y - (.022 - z*.15)) < .018 && Math.abs(x) > .071;
    const cheek=tint.clone().lerp(color(0xc1a687),clamp((-y+.025)*10,0,.76));
    return cheek.lerp(color(0x4c3b2c),stripe?.81:clamp((y+.03)*4,0,.46));
  };
  const headAt: V=[0,.016,-.032],headSize: V=[swan?.091:.112,swan?.099:.108,swan?.147:.129];
  head.push(oval(headAt,headSize,headColor,-.12,24));
  const farHead=[oval(headAt,headSize,headColor,-.12,10)];
  const billStart = swan?-.123:-.115, billEnd = swan?-.34:-.285;
  const bill = (dy: number, r: number, layers: number, pigment: number, rings=12,slices=16) =>
    painted(loft([[0,-.021+dy,billStart],[0,-.028+dy,billStart-.047],[0,-.048+dy,billEnd+.055],
      [0,-.048+dy,billEnd+.011],[0,-.047+dy,billEnd]], [r*.67,r*.96,r,r*.81,.001],layers,rings,slices),
    (x,y,z) => {
      if(swan && (z > billStart-.033 || z < billEnd+.03) || !swan && z < billEnd+.006) return color(0x2d2b23);
      if(hen&&dy>=0) {
        const patch=clamp(.6 + Math.abs(x)*16 - Math.sin(z*43)*.28,0,1);
        return color(pigment).lerp(color(0xa97642),patch*.65);
      }
      return color(pigment);
    });
  head.push(bill(.008,swan?.063:.070,swan?.56:.37,p.upperBill),bill(-.016,swan?.051:.067,.26,p.lowerBill));
  farHead.push(bill(0,swan?.063:.070,swan?.62:.49,p.upperBill,7,9));
  if (swan) {
    head.push(oval([0,.011,-.128],[.071,.052,.061],dark,.20));
    farHead.push(oval([0,.011,-.128],[.071,.052,.061],dark,.20,8));
  }
  const eyes = [];
  for (const side of [-1,1]) {
    if(swan) head.push(oval([side*.069,.029,-.100],[.029,.043,.055],dark,.45,12));
    else head.push(oval([side*.025,-.005,-.202],[.009,.006,.014],dark,0,10));
    eyes.push(oval([side*(swan?.087:.102),.041,-.086],[.014,.019,.019],fixed(0x503a25),0,12));
    eyes.push(oval([side*(swan?.095:.112),.042,-.09],[.012,.015,.014],fixed(0x161511),0,12));
    eyes.push(oval([side*(swan?.103:.120),.047,-.095],[.003,.004,.004],fixed(0xc1bfb0),0,8));
  }

  const footTint = fixed(p.foot);
  const shin = oval([0,-.073,.009],[swan?.039:.030,.102,.034],footTint,.10,12);
  const footParts: THREE.BufferGeometry[] = [];
  const toes = new THREE.Shape();
  [[-.042,.013],[-.063,.047],[-.092,.126],[-.059,.121],[-.02,.144],[0,.160],[.019,.141],
    [.065,.123],[.094,.129],[.068,.068],[.035,.013]].forEach(([x,z],i) =>
    i===0 ? toes.moveTo(x,z) : toes.lineTo(x,z));
  const web = new THREE.ExtrudeGeometry(toes,{depth:.013,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:.009,bevelThickness:.007});
  // Shape XY becomes local X/-Z sole, so the broad toes point forward.
  web.rotateX(-Math.PI/2);
  footParts.push(painted(web,footTint));
  for (const x of [-.061,0,.061]) {
    footParts.push(oval([x*.56,.017,-.078],[.015,.013,.078],footTint,.06,10));
    footParts.push(oval([x,.009,-.141],[.012,.008,.022],fixed(swan?0x232425:0x71431f),.10,8));
  }

  const wings: Template['wings'] = [];
  for (const side of [-1,1]) {
    const folded: THREE.BufferGeometry[] = [oval([side*.209,.307,.015],[.133,swan?.134:.113,.394],() => wingBase,-.13)];
    const spec = color(0x3d57a7), band = color(0xe1ded0);
    farParts.push(oval([side*.207,.301,.015],[.129,swan?.124:.104,.381],(x,y,z)=>{
      if(!swan&&Math.abs(x)>.31&&z>.102&&z<.29)return z<.135||z>.255?band:spec;
      return wingBase.clone().lerp(edge,clamp((y-.30)*4,0,.55));
    },-.12,10));
    for (let row=0; row<3; row++) for (let k=0;k<7;k++) {
      const z=-.22+k*.083+row*.032, x=side*(.275-.031*row-.06*Math.abs(z));
      const y=.302+row*.050+.04*(z+.12);
      const feather = oval([0,0,0],[.042,.020,.115],(xx,yy,zz) => {
        const base = wingBase.clone().lerp(edge, Math.pow(clamp((zz+.025)*8,0,1),3)*.68);
        if (hen) base.multiplyScalar(.81 + .21*Math.sin(k*67.2+row*11.7));
        return base;
      },-.10,10);
      feather.rotateY(-side*.15);
      feather.translate(x,y,z);
      folded.push(feather);
    }
    for(let k=0;k<5;k++) {
      const z=.10+k*.048, height=(swan?.364:.322)+k*.009;
      const m = swan ? () => wingBase.clone().lerp(edge,k*.095) : (x:number,y:number,zz:number) => {
        if (zz<z-.066||zz>z+.055) return band;
        return spec.clone().multiplyScalar(.92+.07*k);
      };
      folded.push(oval([side*(.322-k*.006),height,z],[.022,.029,.087],m,-.11,16));
    }
    const span=swan?1.04:.735, tipX=span*.53;
    const proximal: THREE.BufferGeometry[] = [
      oval([side*span*.27,.003,.003],[span*.32,.055,swan?.228:.18],()=>wingBase,0,16)
    ];
    // Secondary flight feathers with a white-edged mallard speculum.
    for (let i=0;i<8;i++) {
      const x=side*span*(.072+i*.060), z=.054+i*.014;
      const secondary = oval([0,0,0],[span*.099,.019,swan?.213:.165],(xx,yy,zz) => {
        if (swan) return edge.clone().lerp(wingBase,clamp(.7-zz*3+i*.012,0,1));
        if (zz>.052&&zz<.12) return spec.clone().multiplyScalar(.85+i*.019);
        if ((zz>.035&&zz<=.052)||(zz>=.12&&zz<.134)) return band;
        return zz>.13 ? low : wingBase;
      },0,14);
      secondary.rotateY(side*.12); secondary.translate(x,.002,z); proximal.push(secondary);
    }
    const distal: THREE.BufferGeometry[] = [
      oval([side*span*.17,.008,-.009],[span*.28,.028,swan?.154:.126],()=>wingBase,0,14)
    ];
    // Fanned, individually shaped primary tips, with tapered camber.
    for (let i=0;i<9;i++) {
      const x=side*span*(.075+i*.035), z=.095+i*.012;
      const primary = oval([0,0,0],[span*(.18+i*.008),mix(.027,.017,i/8),span*(.112-i*.004)],(xx,yy,zz)=>
        low.clone().lerp(edge,clamp((.45-side*xx*2)*(.54+i*.03),0,1)),.05,12);
      primary.rotateY(-side*(.19+i*.061));
      primary.translate(x,-.008+i*.0007,z);
      distal.push(primary);
    }
    wings.push({folded:batch(folded),proximal:batch(proximal),distal:batch(distal)});
  }
  return {body:batch(tail),neck,head:batch(head),eyes:batch(eyes),shin,foot:batch(footParts),wings,
    farBody:batch(farParts),farNeck,farHead:batch(farHead),
    neckPositions:shapes.map(s=>v(s.points.at(-1)!)),neckPitches:shapes.map(s=>s.pitch)};
}

export class WaterfowlModels {
  private templates = new Map<WaterfowlKind,Template>();
  private surface = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76});
  private eye = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.24});

  create(kind: WaterfowlKind): BirdVisual {
    let template=this.templates.get(kind);
    if(!template){template=makeTemplate(kind);this.templates.set(kind,template);}
    const T=template, swan=kind==='swan', root=new THREE.Group(), body=new THREE.Group();
    root.name=kind==='swan'?'Mute swan':kind==='hen'?'Mallard hen':'Mallard drake';
    body.name='bird attitude'; root.add(body);
    const mesh = (g:THREE.BufferGeometry, material=this.surface) => new THREE.Mesh(g,material);
    const hull=mesh(T.body),farHull=mesh(T.farBody),neck=mesh(T.neck),farNeck=mesh(T.farNeck),head=new THREE.Group();
    const headDetail=mesh(T.head),eyes=mesh(T.eyes,this.eye),farHead=mesh(T.farHead);
    neck.name='pose-blended neck';head.name='head';head.add(headDetail,eyes,farHead);
    const wings: Wing[] = [], legs: {thigh:THREE.Group;ankle:THREE.Group}[]=[];
    body.add(hull,farHull,neck,farNeck,head);
    for(const [i,side] of [-1,1].entries()){
      const folded=mesh(T.wings[i].folded),shoulder=new THREE.Group(),wrist=new THREE.Group();
      shoulder.name=side<0?'left shoulder':'right shoulder';
      wrist.name='wing wrist';
      shoulder.position.set(side*.19,.278,-.105);
      wrist.position.set(side*(swan?1.04:.735)*.53,.002,.005);
      shoulder.add(mesh(T.wings[i].proximal),wrist);
      wrist.add(mesh(T.wings[i].distal));
      body.add(folded,shoulder); wings.push({folded,shoulder,wrist});
      const thigh=new THREE.Group(),ankle=new THREE.Group();
      thigh.name='leg stroke';ankle.name='webbed foot';
      thigh.position.set(side*(swan?.162:.126),.179,swan?.125:.098);
      ankle.position.set(0,-.170,.018);ankle.add(mesh(T.foot)); ankle.scale.setScalar(swan?1.17:.91);
      thigh.add(mesh(T.shin),ankle);body.add(thigh);legs.push({thigh,ankle});
    }
    let extended=0,stretch=0,dip=0,waterline=0,stepPhase=0,flapPhase=0,lowDetail=false;
    farHull.visible=farNeck.visible=farHead.visible=false;
    const setLowDetail=(low:boolean)=>{
      lowDetail=low;
      hull.visible=neck.visible=headDetail.visible=eyes.visible=!low;
      farHull.visible=farNeck.visible=farHead.visible=low;
    };
    const pose:BirdVisual['pose'] = (t,speed,wet,air,feed,flight,attitude) => {
      const runway=!air&&flight==='takeoff', launch=flight==='takeoff', land=flight==='landing';
      const glide=flight==='glide', wingsOut=air||runway;
      const dt=attitude?.dt??0, k=dt>0?1-Math.exp(-dt*9):1, m=dt>0?1-Math.exp(-dt*15):1;
      const strideSpeed=wet?(swan?.95:1.18):(swan?1.05:1.10);
      const motion=clamp(speed/strideSpeed,0,1);
      const stepFreq=(wet?(swan?1.65:2.36):(swan?1.83:2.44))*Math.min(1.8,.60+motion*.74+(runway?.35:0));
      if(dt>0){
        stepPhase=(stepPhase+dt*stepFreq*TAU)%TAU;
        if(wingsOut&&!glide)flapPhase=(flapPhase+dt*(swan?3.1:5.25)*(launch?1.11:land?.82:1)*TAU)%TAU;
      } else if(t===0) { stepPhase=flapPhase=0; }
      const oscillation=dt>0?stepPhase:t*TAU*stepFreq;
      const cycle=dt>0?flapPhase:t*TAU*(swan?3.1:5.25);
      extended=mix(extended,wingsOut?1:0,m);
      stretch=mix(stretch,wingsOut?(land?.65:1):0,k);
      dip=mix(dip,feed?(wet?(.92+.08*Math.sin(t*4)):.90):0,k);
      waterline=mix(waterline,wet?1:0,k);
      const headMix=dip*(1-stretch);
      for(const n of [neck,farNeck]){
        n.morphTargetInfluences![0]=stretch;
        n.morphTargetInfluences![1]=headMix;
      }
      head.position.copy(T.neckPositions[0]).multiplyScalar(1-stretch-headMix)
        .addScaledVector(T.neckPositions[1],stretch).addScaledVector(T.neckPositions[2],headMix);
      head.rotation.x=T.neckPitches[0]*(1-stretch-headMix)+T.neckPitches[1]*stretch+T.neckPitches[2]*headMix;
      head.rotation.y=wingsOut?0:Math.sin(t*(wet?.9:1.3))*(.07-.035*motion)*(1-dip);
      const stanceBob=wet?Math.sin(t*2.1)*.012+Math.cos(oscillation*2)*.010*motion:
        (.012 + .010*Math.cos(oscillation*2))*motion;
      body.position.y=mix(body.position.y,-waterline*(swan?.073:.071)+(wingsOut?0:stanceBob),k);
      body.rotation.x=mix(body.rotation.x,(attitude?.pitch??0)+(feed&&wet?.105:0)+
        (wingsOut&&!glide?.027*Math.sin(cycle):.018*Math.sin(t*2.3)*motion),m);
      body.rotation.z=mix(body.rotation.z,(attitude?.bank??0)+(wingsOut?(glide?.011*Math.sin(t*1.7):.023*Math.sin(cycle)):
        Math.sin(oscillation)*motion*(wet?.022:.066)),m);
      for(const [i,side] of [-1,1].entries()){
        const wing=wings[i], leg=legs[i], stride=oscillation+i*Math.PI;
        const flap=Math.cos(cycle+i*(land?.12:.03)), sweep=Math.sin(cycle-.58);
        wing.folded.visible=!lowDetail&&extended<.38;
        wing.shoulder.visible=!lowDetail&&extended>=.38;
        leg.thigh.visible=!lowDetail;
        wing.shoulder.rotation.x=mix(.15,glide?.020:.12*sweep,extended);
        wing.shoulder.rotation.y=side*mix(-.82,glide?.07:.095+.14*sweep,extended);
        wing.shoulder.rotation.z=side*mix(-.65,glide?.12:.12+flap*(launch?1.02:land?.58:.80),extended);
        wing.wrist.rotation.z=side*(glide?-.06:.27*Math.sin(cycle-.92));
        wing.wrist.rotation.y=side*mix(-.65,glide?.058:.09+Math.max(0,-flap)*.32,extended);
        const forwardSwing=Math.sin(stride)*motion, recovery=Math.max(0,Math.cos(stride))*motion;
        const airborneLeg=air?(land?.51:-1.12):0;
        leg.thigh.rotation.x=mix(leg.thigh.rotation.x,air?airborneLeg:forwardSwing*(wet?.68:.53),m);
        leg.thigh.rotation.z=mix(leg.thigh.rotation.z,side*(air?(land?.10:.12):wet?.24:.072),m);
        leg.ankle.position.y=mix(leg.ankle.position.y,-.170+recovery*(air?0:wet?.045:.057),m);
        leg.ankle.rotation.x=mix(leg.ankle.rotation.x,air?(land?-.18:.97):(wet?.57*recovery:.35*recovery-.14*forwardSwing),m);
      }
    };
    pose(0,0,false,false,false);
    return {root,pose,setLowDetail};
  }
}
