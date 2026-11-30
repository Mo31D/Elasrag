import type { LakeData, TerrainGridData } from '../types/game';
import { sampleTerrainHeight } from './projection';

export const STOCK_GHYLL_ID = 4733486;
export const BRIDGE_HOUSE_ID = 389884072;
export const BRIDGE_HOUSE_POINT = [1.3,-1744.5] as const;
// Render the surveyed town reach only. Width, depth and water stage are provisional;
// OSM provides a centreline, not surveyed bank polygons or bathymetry.
export const CHANNEL_HALF_WIDTH=1.65;
const BANK_BLEND=2.5, CELL=16;
type Point={x:number;z:number;y:number};
type Segment={a:Point;b:Point};
const profileCache=new WeakMap<TerrainGridData,{lake:LakeData|null;profile:ReturnType<typeof createProfile>}>();
export function stockGhyllProfile(lake:LakeData|null,terrain:TerrainGridData|null){
 if(!terrain)return createProfile(lake,terrain);
 const cached=profileCache.get(terrain);if(cached&&cached.lake===lake)return cached.profile;
 const profile=createProfile(lake,terrain);profileCache.set(terrain,{lake,profile});return profile;
}
function createProfile(lake:LakeData|null,terrain:TerrainGridData|null){
  const detail=terrain?.detail;
  const way=lake?.waterways?.find(w=>w.id===STOCK_GHYLL_ID);
  const points:Point[]=[];
  const cells=new Map<string,Segment[]>();
  const bands=new Map<number,Set<number>>();
  const key=(x:number,z:number)=>Math.floor(x/CELL)+':'+Math.floor(z/CELL);
  const ground=(x:number,z:number)=>sampleTerrainHeight(terrain,x,z);
  const inside=(x:number,z:number)=>!!detail&&x>detail.minX+85&&x<detail.maxX-85&&z>detail.minZ+85&&z<detail.maxZ-85;
  if(way&&detail){
    let started=false;
    for(let i=1;i<way.pts.length;i++){
      const a=way.pts[i-1],b=way.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<.01)continue;
      const n=Math.ceil(len);
      for(let j=i===1?0:1;j<=n;j++){
        const x=a[0]+dx*j/n,z=a[1]+dz*j/n;
        if(!inside(x,z)){if(started)break;continue;}
        started=true;
        const nx=-dz/len,nz=dx/len;
        const bank=Math.min(ground(x+nx*4,z+nz*4),ground(x-nx*4,z-nz*4));
        const y=Math.min(ground(x,z)+.30,bank-.35);
        points.push({x,z,y});
      }
      if(started&&!inside(b[0],b[1]))break;
    }
  }
  // Local median suppresses isolated bridge/deck spikes in the 4 m DTM.
  const ys=points.map((_,i)=>{const v=points.slice(Math.max(0,i-3),i+4).map(p=>p.y).sort((a,b)=>a-b);return v[Math.floor(v.length/2)];});
  points.forEach((p,i)=>p.y=ys[i]);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],seg={a,b};
    if(Math.hypot(b.x-a.x,b.z-a.z)>2.1)continue;
    const r=CHANNEL_HALF_WIDTH+BANK_BLEND+1;
    for(let x=Math.floor((Math.min(a.x,b.x)-r)/CELL);x<=Math.floor((Math.max(a.x,b.x)+r)/CELL);x++)
      for(let z=Math.floor((Math.min(a.z,b.z)-r)/CELL);z<=Math.floor((Math.max(a.z,b.z)+r)/CELL);z++){
        const k=x+':'+z;const arr=cells.get(k)??[];arr.push(seg);cells.set(k,arr);
      }
    for(let z=Math.floor(Math.min(a.z,b.z)-r);z<=Math.ceil(Math.max(a.z,b.z)+r);z++){
      const xs=bands.get(z)??new Set<number>();
      for(let x=Math.floor(Math.min(a.x,b.x)-r);x<=Math.ceil(Math.max(a.x,b.x)+r);x++)xs.add(x);
      bands.set(z,xs);
    }
  }
  function nearest(x:number,z:number){
    let best:{distance:number;y:number}|undefined;
    for(const {a,b} of cells.get(key(x,z))??[]){
      const dx=b.x-a.x,dz=b.z-a.z;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
      const distance=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
      if(!best||distance<best.distance)best={distance,y:a.y+(b.y-a.y)*t};
    }
    return best&&best.distance<=CHANNEL_HALF_WIDTH+BANK_BLEND?best:undefined;
  }
  function carved(x:number,z:number,h:number){
    const p=nearest(x,z);if(!p)return h;
    const t=Math.max(0,Math.min(1,(p.distance-CHANNEL_HALF_WIDTH)/BANK_BLEND));
    return Math.min(h,(p.y-.40)*(1-t)+h*t);
  }
  return {points,nearest,carved,rows:[...bands.keys()],columns:(z:number)=>[...(bands.get(Math.round(z))??[])],bridgeBase:()=>{
    const [x,z]=BRIDGE_HOUSE_POINT,p=nearest(x,z);
    // Existing arch crest is 0.75 m below model origin; keep it above the stream.
    return Math.max(ground(x-6,z),ground(x+6,z),(p?.y??ground(x,z))+1.6);
  }};
}
