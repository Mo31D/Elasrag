import type {RoadFeature,RegionManifest} from '../types/game';
import type {MapTarget} from './mapTravel';
export type GuidePoint=[number,number];
export type GuideMode='walk'|'drive';
export type GuideLeg={from:GuidePoint;to:GuidePoint;name:string;kind:RoadFeature['kind'];bridge:boolean};
export type GuideRoute={legs:GuideLeg[];points:GuidePoint[];distance:number;minutes:number;startOffset:number;endOffset:number;mode:GuideMode};
type Edge={a:number;b:number;p:GuidePoint;q:GuidePoint;length:number;weight:number;forward:boolean;reverse:boolean;road:RoadFeature};
type Arc={to:number;cost:number;leg:GuideLeg};
const dist=(a:GuidePoint,b:GuidePoint)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const key=(p:GuidePoint)=>p[0].toFixed(3)+':'+p[1].toFixed(3);
export function guideAllowed(r:RoadFeature,mode:GuideMode){
 return !/^(private|no|customers|destination|permit|delivery|agricultural|forestry)$/i.test(r.access??'')&&
 (mode==='walk'?['primary','secondary','lane','footpath']:['primary','secondary','lane']).includes(r.kind);
}
export function guideKeys(a:GuidePoint,b:GuidePoint,manifest:RegionManifest){
 const size=manifest.chunkSize,pad=650,minX=Math.min(a[0],b[0])-pad,maxX=Math.max(a[0],b[0])+pad,minZ=Math.min(a[1],b[1])-pad,maxZ=Math.max(a[1],b[1])+pad;
 if(dist(a,b)>5500)return [];
 const keys=manifest.availableChunks.filter(k=>{const [x,z]=k.split('_').map(Number);return x*size<=maxX&&(x+1)*size>=minX&&z*size<=maxZ&&(z+1)*size>=minZ;});
 return keys.length<=60?keys:[];
}
export function calculateGuide(roads:RoadFeature[],start:GuidePoint,end:GuidePoint,mode:GuideMode):GuideRoute|null{
 if(![...start,...end].every(Number.isFinite))return null;
 const ids=new Map<string,number>(),nodes:GuidePoint[]=[],edges:Edge[]=[],adj:Arc[][]=[];
 function node(p:GuidePoint){const k=key(p),old=ids.get(k);if(old!==undefined)return old;const id=nodes.length;nodes.push(p);ids.set(k,id);adj.push([]);return id;}
 const seen=new Set<string>();
 for(const road of roads){if(!guideAllowed(road,mode))continue;
  for(let i=1;i<road.pts.length;i++){const p=road.pts[i-1],q=road.pts[i],length=dist(p,q),k=road.id+':'+key(p)+':'+key(q);if(length<.02||seen.has(k))continue;seen.add(k);
   const one=mode==='drive'&&(road.oneway||road.direction===-1),forward=!one||road.direction!==-1,reverse=!one||road.direction===-1;
   const weight=mode==='walk'?(road.kind==='footpath'?.90:road.kind==='primary'&&!road.sidewalk?1.18:1.03):road.kind==='lane'?1.30:1;
   edges.push({a:node(p),b:node(q),p,q,length,weight,forward,reverse,road});
  }
 }
 function link(a:number,b:number,e:Edge){const from=nodes[a],to=nodes[b];adj[a].push({to:b,cost:dist(from,to)*e.weight,leg:{from,to,name:e.road.name||e.road.ref||(e.road.kind==='footpath'?'Footpath':'Unnamed road'),kind:e.road.kind,bridge:!!e.road.bridge}});}
 for(const e of edges){if(e.forward)link(e.a,e.b,e);if(e.reverse)link(e.b,e.a,e);}
 function nearest(p:GuidePoint){let best:{e:Edge;t:number;q:GuidePoint;d:number}|null=null;for(const e of edges){const dx=e.q[0]-e.p[0],dz=e.q[1]-e.p[1],t=Math.max(0,Math.min(1,((p[0]-e.p[0])*dx+(p[1]-e.p[1])*dz)/(e.length**2))),q:GuidePoint=[e.p[0]+dx*t,e.p[1]+dz*t],d=dist(p,q);if(!best||d<best.d)best={e,t,q,d};}return best;}
 const a=nearest(start),b=nearest(end);if(!a||!b||a.d>40||b.d>40)return null;
 const source=nodes.length;nodes.push(a.q);adj.push([]);const target=nodes.length;nodes.push(b.q);adj.push([]);
 if(a.e.forward)link(source,a.e.b,a.e);if(a.e.reverse)link(source,a.e.a,a.e);
 if(b.e.forward)link(b.e.a,target,b.e);if(b.e.reverse)link(b.e.b,target,b.e);
 if(a.t<1e-7)link(source,a.e.a,a.e);if(a.t>1-1e-7)link(source,a.e.b,a.e);
 if(b.t<1e-7)link(b.e.a,target,b.e);if(b.t>1-1e-7)link(b.e.b,target,b.e);
 if(a.e===b.e&&((b.t>=a.t&&a.e.forward)||(b.t<=a.t&&a.e.reverse)))link(source,target,a.e);
 const costs=new Float64Array(nodes.length).fill(Infinity),prev=new Int32Array(nodes.length).fill(-1),via:(GuideLeg|undefined)[]=[],heap:[number,number][]=[];
 function push(n:number,c:number){let i=heap.length;heap.push([n,c]);while(i){const p=(i-1)>>1;if(heap[p][1]<=c)break;heap[i]=heap[p];i=p;}heap[i]=[n,c];}
 function pop(){const root=heap[0],last=heap.pop()!;if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;if(heap[j][1]>=last[1])break;heap[i]=heap[j];i=j;}heap[i]=last;}return root;}
 costs[source]=0;push(source,0);
 while(heap.length){const [n,c]=pop();if(c!==costs[n])continue;if(n===target)break;for(const arc of adj[n]){const next=c+arc.cost;if(next+1e-8<costs[arc.to]){costs[arc.to]=next;prev[arc.to]=n;via[arc.to]=arc.leg;push(arc.to,next);}}}
 if(!Number.isFinite(costs[target]))return null;
 const legs:GuideLeg[]=[];for(let n=target;n!==source;n=prev[n]){if(n<0||!via[n])return null;const leg=via[n]!;if(dist(leg.from,leg.to)>.0001)legs.push(leg);}legs.reverse();
 if(!legs.length)return null;
 const points=[legs[0].from,...legs.map(l=>l.to)],distance=legs.reduce((sum,l)=>sum+dist(l.from,l.to),0),minutes=legs.reduce((sum,l)=>sum+dist(l.from,l.to)/(mode==='walk'?75:l.kind==='lane'?350:550),0);
 return {legs,points,distance,minutes,startOffset:a.d,endOffset:b.d,mode};
}
export function guideTurns(route:GuideRoute){const out:{name:string;distance:number;at:number}[]=[];let at=0;for(const l of route.legs){const d=dist(l.from,l.to),last=out.at(-1);if(last?.name===l.name)last.distance+=d;else out.push({name:l.name,distance:d,at});at+=d;}return out;}
export function guideDistance(d:number){return d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m';}
export function guideShare(from:MapTarget,to:MapTarget,mode:GuideMode,url:string){const u=new URL(url);u.search='';u.hash='';u.searchParams.set('guide',JSON.stringify({from:[from.x,from.z,from.name],to:[to.x,to.z,to.name],mode}));return u.toString();}
export function readGuideShare(url:string):{from:MapTarget;to:MapTarget;mode:GuideMode}|null{try{const raw=new URL(url).searchParams.get('guide');if(!raw||raw.length>800)return null;const v=JSON.parse(raw);const target=(a:unknown,id:string):MapTarget|null=>Array.isArray(a)&&a.length===3&&typeof a[0]==='number'&&typeof a[1]==='number'&&Number.isFinite(a[0])&&Number.isFinite(a[1])&&Math.abs(a[0])<30000&&Math.abs(a[1])<30000&&typeof a[2]==='string'?{id,name:a[2].slice(0,100),x:a[0],z:a[1]}:null;const from=target(v.from,'shared-start'),to=target(v.to,'shared-end');return from&&to&&(v.mode==='walk'||v.mode==='drive')?{from,to,mode:v.mode}:null;}catch{return null;}}
