import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {type FlavourId} from '../data/picnicCatalogue';

type Parts={cone:string;scoop:string;pivot:string;attachments:string[]};
type Model={scene:THREE.Group;cone:THREE.Group;scoop:THREE.Group};
const cache=new Map<FlavourId,{refs:number;ready:Promise<Model>}>();
let manifest:Promise<Record<string,Parts>>|undefined;
const base=()=>import.meta.env.BASE_URL+'assets/picnic-flavours-v1/';
function metadata(){if(!manifest)manifest=fetch(base()+'manifest.json').then(r=>{if(!r.ok)throw Error('Flavour manifest unavailable');return r.json() as Promise<Record<string,Parts>>;}).catch(e=>{manifest=undefined;throw e;});return manifest;}
function disposeScene(scene:THREE.Object3D){
 const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>();
 scene.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
 for(const m of ms){for(const v of Object.values(m))if(v instanceof THREE.Texture)ts.add(v);m.dispose();}
 for(const g of gs)g.dispose();for(const t of ts){t.dispose();const d=t.source.data;if(typeof ImageBitmap!=='undefined'&&d instanceof ImageBitmap)d.close();}
}
async function load(id:FlavourId):Promise<Model>{
 const entry=(await metadata())[id];if(!entry)throw Error('Unknown authored flavour '+id);
 const scene=(await new GLTFLoader().loadAsync(base()+id+'.glb')).scene;
 try{
  scene.updateMatrixWorld(true);
  const node=(name:string)=>{const o=scene.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name));if(!o)throw Error('Missing flavour node '+name);return o;};
  const pivot=node(entry.pivot).getWorldPosition(new THREE.Vector3());
  const group=(names:string[],origin:THREE.Vector3)=>{
   const g=new THREE.Group();
   for(const name of names){const o=node(name),copy=o.clone(true);o.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);copy.position.sub(origin);g.add(copy);}
   return g;
  };
  return {scene,cone:group([entry.cone],new THREE.Vector3()),scoop:group([entry.scoop,...entry.attachments],pivot)};
 }catch(e){disposeScene(scene);throw e;}
}
export function acquireFlavour(id:FlavourId){
 let entry=cache.get(id);
 if(!entry){entry={refs:0,ready:load(id)};cache.set(id,entry);}
 entry.refs++;
 const owned=entry;let released=false;
 return {ready:owned.ready,release(){if(released)return;released=true;if(--owned.refs===0){if(cache.get(id)===owned)cache.delete(id);void owned.ready.then(m=>disposeScene(m.scene),()=>{});}}};
}
