import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createRunnerModel,animateRunnerRig} from './models';

const ROOT=import.meta.env.BASE_URL+'assets/lakeside-picnic-v4/';
import {picnicWalkable,PICNIC_PLACEMENTS,picnicPosition,PICNIC_VENDOR,PICNIC_FRONT_Z,PICNIC_DOOR_WIDTH,PICNIC_DOOR_HEIGHT,picnicFrontWall} from '../game/picnicLayout';
import {layoutPicnicSampleStock} from './picnicStock';
import {createPicnicEntranceDisplays,createPicnicDoorstep,createPicnicHeldGrip} from './picnicEntrance';
import {createIceCream,reachHand} from './leisure';
import {DEFAULT_ICE,type IceOrder} from '../data/picnicCatalogue';
function disposeObjects(root:THREE.Object3D,borrowed:Set<THREE.Texture>){
  const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>();
  root.traverse(o=>{if(o instanceof THREE.Mesh){if(o instanceof THREE.InstancedMesh)o.dispose();gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
  for(const m of ms){for(const v of Object.values(m))if(v instanceof THREE.Texture&&!borrowed.has(v))ts.add(v);m.dispose();}
  gs.forEach(g=>g.dispose());ts.forEach(t=>{t.dispose();const data=t.source.data;if(typeof ImageBitmap!=='undefined'&&data instanceof ImageBitmap)data.close();});root.clear();
}
export async function createLakesidePicnicInterior(environment:THREE.Texture|null,shadow:THREE.Texture,signal:AbortSignal){
  const scene=new THREE.Scene();scene.name='Lakeside Picnic customer interior';scene.background=new THREE.Color(0xc5d9dc);
  scene.environment=environment;scene.environmentIntensity=.55;scene.fog=new THREE.Fog(0xc5d9dc,12,36);
  const borrowed=new Set<THREE.Texture>([shadow]);if(environment)borrowed.add(environment);
  const loader=new GLTFLoader();
  const load=async(name:string)=>{
    const response=await fetch(ROOT+name,{signal});if(!response.ok)throw Error('Picnic asset unavailable: '+name);
    const asset=await loader.parseAsync(await response.arrayBuffer(),ROOT);
    if(signal.aborted){disposeObjects(asset.scene,borrowed);throw new DOMException('Aborted','AbortError');}
    return asset.scene;
  };
  const heldScene=new THREE.Scene();heldScene.name='Picnic first-person item pass';
  heldScene.environment=environment;heldScene.environmentIntensity=.50;
  let disposed=false;const iceCleanup:Array<()=>void>=[];
  const dispose=()=>{if(disposed)return;disposed=true;for(const cleanup of iceCleanup)cleanup();disposeObjects(scene,borrowed);disposeObjects(heldScene,borrowed);};
  try{
    const names=['Lakeside_Picnic_Fixtures.glb','Lakeside_Picnic_Interior_Ceiling_V.glb','Lakeside_Picnic_Sample_Stock.glb','Lakeside_Picnic_Vendor_Apron.glb'];
    const results=await Promise.allSettled(names.map(load));
    for(const result of results)if(result.status==='fulfilled')scene.add(result.value);
    if(signal.aborted||results.some(r=>r.status==='rejected'))throw Error('Picnic interior load cancelled or incomplete');
    const [fixtures,ceiling,stock,apron]=results.map(r=>(r as PromiseFulfilledResult<THREE.Group>).value);
    fixtures.name='Measured shop shell, fixtures and shelf anchors';ceiling.name='Interior V ceiling';
    stock.name='Nine J9 trays';
    const anchors:THREE.Object3D[]=[];
    for(const child of [...fixtures.children,...ceiling.children,...stock.children]){
      // The original meshes store world-aligned authoring coordinates baked
      // into their vertices, while the slot empties carry their own position.
      const nodeZone=String(child.userData.zone??child.userData.fixtureOrProxyGroup??'');
      const isJ9Stock=child.parent===stock&&child.name.startsWith('j9-stock__');
      if(child.parent===stock&&!isJ9Stock){child.visible=false;continue;}
      const plan=PICNIC_PLACEMENTS[isJ9Stock?'j9-case':nodeZone];
      if(plan===null){child.visible=false;continue;}
      if(!plan)continue;
      if(child.name.startsWith('slot__')){
        const [x,z]=picnicPosition(child.position.x,child.position.z,plan);
        child.position.set(x,child.position.y,z);
        if(nodeZone!=='j9-case')anchors.push(child);
      }else{
        child.scale.x*=plan.sx??1;child.scale.z*=plan.sz??1;
        child.position.x+=plan.tx??0;child.position.z+=plan.tz??0;
      }
    }
    const front=createPicnicEntranceDisplays();
    scene.add(front.group,layoutPicnicSampleStock([...anchors,...front.anchors]));

    const vendor=createRunnerModel(shadow);vendor.root.name='Lakeside Picnic seller';vendor.root.position.set(PICNIC_VENDOR.x,0,PICNIC_VENDOR.z);vendor.root.rotation.y=-Math.PI/2;
    vendor.backpack.visible=false;vendor.scarfTail.visible=false;vendor.flightSuit.visible=false;
    vendor.root.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof THREE.MeshStandardMaterial){const c=m.color.getHex();if([0x34625d,0x293f41,0x528078].includes(c))m.color.setHex(0x303a36);}});
    vendor.bodyPivot.add(apron);scene.add(vendor.root);
    const cone=createIceCream(),held=createIceCream();iceCleanup.push(()=>cone.dispose(),()=>held.dispose());scene.add(cone.root);
    const grip=createPicnicHeldGrip();grip.group.add(held.root);heldScene.add(grip.group,new THREE.HemisphereLight(0xfff2db,0x958072,2.0));
    const gripKey=new THREE.DirectionalLight(0xffece0,1.50);gripKey.position.set(.4,3,2);heldScene.add(gripKey);
    const conePos=new THREE.Vector3(),receive=new THREE.Vector3();
    const mat=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.82});
    const green=mat(0x264b39),plaster=mat(0xe2ddcf);
    const glass=new THREE.MeshStandardMaterial({color:0xb8d9dc,transparent:true,opacity:.12,roughness:.2,depthWrite:false});
    const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);scene.add(mesh);};
    // Match the exterior opening: two solid piers and a continuous header.
    // The only transparent surfaces are the two panes inside the actual door.
    const frontWall=new THREE.Group();frontWall.name='Picnic solid entrance wall';scene.add(frontWall);
    for(const segment of picnicFrontWall()){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(segment.width,segment.height,.16),plaster);
      mesh.position.set(segment.x,segment.y,PICNIC_FRONT_Z);frontWall.add(mesh);
    }
    const half=PICNIC_DOOR_WIDTH/2,stile=.064,paneW=half-stile;
    for(const side of [-1,1]){
      const x=side*half/2;
      box(x,1.387,PICNIC_FRONT_Z,paneW,2.50,.025,glass);
      for(const xx of [side*(half-stile/2),side*stile/2])box(xx,PICNIC_DOOR_HEIGHT/2,PICNIC_FRONT_Z,stile,PICNIC_DOOR_HEIGHT,.08,green);
      for(const y of [.11,1.10,PICNIC_DOOR_HEIGHT-.035])box(x,y,PICNIC_FRONT_Z,paneW,.07,.08,green);
      box(side*.15,1.13,PICNIC_FRONT_Z-.048,.038,.20,.065,green);
    }
    box(0,.024,PICNIC_FRONT_Z,PICNIC_DOOR_WIDTH,.048,.16,green);
    scene.add(createPicnicDoorstep());
    scene.add(new THREE.HemisphereLight(0xfff4e5,0x726c62,2.1));
    const key=new THREE.DirectionalLight(0xfff1df,2.0);key.position.set(1,5,2);scene.add(key);
    const fill=new THREE.DirectionalLight(0xffe6cc,.72);fill.position.set(-2.8,3,-2);scene.add(fill);
    return {scene,available:picnicWalkable,dispose,setIceOrder(order:IceOrder){cone.setOrder(order,true);held.setOrder(order,true);},clearIceOrder(){cone.setOrder(DEFAULT_ICE);held.setOrder(DEFAULT_ICE);},get authoredFlavours(){return String(cone.root.userData.authoredFlavours??'');},
    holdIce(camera:THREE.PerspectiveCamera,fraction:number){
      grip.group.visible=fraction>0;held.root.visible=fraction>0;if(fraction<=0)return;
      camera.updateMatrixWorld(true);
      grip.group.position.set(Math.min(.34,.28*camera.aspect+.026),-.36,-.78).applyMatrix4(camera.matrixWorld);
      grip.group.quaternion.copy(camera.quaternion);held.setMelt(fraction);
    },
    renderHeld(renderer:THREE.WebGLRenderer,camera:THREE.Camera){
      if(!grip.group.visible)return;
      const clear=renderer.autoClear,reset=renderer.info.autoReset;
      renderer.autoClear=false;renderer.info.autoReset=false;
      try{renderer.clearDepth();renderer.render(heldScene,camera);}finally{renderer.autoClear=clear;renderer.info.autoReset=reset;}
    },
    update(dt:number,time:number,x:number,z:number,serve=0,transfer=0){
      const dx=x-vendor.root.position.x,dz=z-vendor.root.position.z;
      const desired=Math.atan2(-dx,-dz),base=-Math.PI/2;
      const delta=Math.atan2(Math.sin(desired-base),Math.cos(desired-base));
      vendor.root.rotation.y=base+THREE.MathUtils.clamp(delta,-.65,.65)*Math.min(1,Math.max(0,1-Math.hypot(dx,dz)/8));
      animateRunnerRig(vendor,{stridePhase:0,speedMps:0,isAirborne:false,isSliding:false,isGrinding:false,steerTilt:0,squashY:1,time,dt,waterMode:'land'});
      cone.root.visible=serve>.01&&transfer<.999;
      if(serve>.01){
        const hand=reachHand(vendor,1,conePos.set(.25,.10+serve*.28,-.12-serve*.27));
        vendor.bodyPivot.localToWorld(hand);
        receive.set(x-.18,1.29,z+.22);
        cone.root.position.copy(hand).lerp(receive,transfer);
        cone.root.position.y+=.24*Math.sin(Math.PI*transfer); // clear the J9 glazing
      }
    }};
  }catch(error){dispose();throw error;}
}
