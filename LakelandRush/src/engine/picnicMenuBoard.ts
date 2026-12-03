import * as THREE from 'three';

export const PICNIC_MENU_ASSET='regions/windermere/assets/lakeside-picnic-ice-cream-menu.webp';
export const PICNIC_MENU_ASPECT=900/332;
const WINDOW_PLANTERS=[5.65,7.69] as const; // front-elevation coordinates in the authored asset
const FRAME_DEPTH=.024;

export function picnicMenuMount(frontWidth:number){
  const width=2.31;
  return {
    x:(WINDOW_PLANTERS[0]+WINDOW_PLANTERS[1])*.5-frontWidth*.5,
    y:1.66,
    z:.10+FRAME_DEPTH*.5+.002, // facade is at depth 0, shop group is .10 m inside it
    width,
    height:width/PICNIC_MENU_ASPECT,
    depth:FRAME_DEPTH,
  };
}

export function createPicnicMenuBoard(frontWidth:number,url:string,loader=new THREE.TextureLoader()){
  const mount=picnicMenuMount(frontWidth);
  const root=new THREE.Group();
  root.name='Lakeside Picnic exterior ice cream menu';
  root.position.set(mount.x,mount.y,mount.z);
  root.visible=false;
  let disposed=false;
  const texture=loader.load(url,()=>{
    if(disposed)return;
    root.visible=true;
  },undefined,()=>{root.visible=false;});
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;

  const backingGeometry=new THREE.BoxGeometry(mount.width+.022,mount.height+.022,mount.depth);
  const faceGeometry=new THREE.PlaneGeometry(mount.width,mount.height);
  const backingMaterial=new THREE.MeshStandardMaterial({color:0x33302a,roughness:.83});
  const faceMaterial=new THREE.MeshStandardMaterial({map:texture,roughness:.9});
  const backing=new THREE.Mesh(backingGeometry,backingMaterial);
  const art=new THREE.Mesh(faceGeometry,faceMaterial);
  art.name='Photo-sourced menu print';
  art.position.z=mount.depth*.5+.001;
  root.add(backing,art);

  return {root,dispose(){
    if(disposed)return;
    disposed=true;
    root.removeFromParent();
    texture.dispose();
    backingGeometry.dispose();faceGeometry.dispose();
    backingMaterial.dispose();faceMaterial.dispose();
  }};
}
