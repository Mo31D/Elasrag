import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {X,Search,MapPin,Navigation,Footprints,Car,Play,Pause,Share2,Plus,Minus,Compass,LocateFixed,Route,RotateCw} from 'lucide-react';
import type {LakelandEngine} from '../engine/LakelandEngine';
import {fromStop,type MapTarget} from '../geo/mapTravel';
import {calculateGuide,guideKeys,guideDistance,guideTurns,guideShare,type GuideMode,type GuideRoute,type GuidePoint} from '../geo/guideRouting';
import type {WorldChunkData} from '../types/game';
import navigation from '../data/ambleside-navigation.json';
const btn='pointer-events-auto inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/90 px-3 text-xs font-medium text-white active:bg-slate-700';
const input='w-full min-w-0 rounded-lg border border-white/15 bg-slate-800/90 px-3 py-2.5 text-sm text-white placeholder:text-slate-400';
const curated=navigation.stops.map(s=>({...fromStop(s),x:s.spawn[0],z:s.spawn[1]}));
type Props={engine:LakelandEngine;player:MapTarget;initial?:{from:MapTarget;to:MapTarget;mode:GuideMode}|null;onClose:(keep:boolean)=>void;onFollow:(target:MapTarget)=>void;onBusiness:(id:string)=>void};
export function GuideOverlay({engine,player,initial,onClose,onFollow,onBusiness}:Props){
 const [from,setFrom]=useState<MapTarget>(initial?.from??player),[to,setTo]=useState<MapTarget|null>(initial?.to??null),[mode,setMode]=useState<GuideMode>(initial?.mode??'walk');
 const [query,setQuery]=useState(''),[searchField,setSearchField]=useState<'from'|'to'|null>(null),[pick,setPick]=useState<'from'|'to'|null>(null);
 const [route,setRoute]=useState<GuideRoute|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[copied,setCopied]=useState(false),[steps,setSteps]=useState(false),[speed,setSpeed]=useState(24);
 const [view,setView]=useState(()=>engine.guideStatus());const cache=useRef(new Map<string,WorldChunkData>()),request=useRef(0);
 const gestures=useRef(new Map<number,{x:number;y:number}>()),origin=useRef<{x:number;y:number;moved:boolean}|null>(null);
 const places=[player,...curated,...(engine.getRegionManifest()?.settlements??[]).map(s=>({id:'settlement-'+s.id,name:s.name,x:s.x,z:s.z,kind:s.kind}))];
 const results=places.filter(p=>p.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0,12);
 useEffect(()=>{const timer=window.setInterval(()=>setView(engine.guideStatus()),180);return()=>window.clearInterval(timer);},[engine]);
 useEffect(()=>{
  const id=++request.current;const ctrl=new AbortController();setRoute(null);setError('');setCopied(false);engine.clearGuideLine();
  if(!to){setBusy(false);return()=>ctrl.abort();}
  setBusy(true);const manifest=engine.getRegionManifest(),start:GuidePoint=[from.x,from.z],end:GuidePoint=[to.x,to.z];
  const run=async()=>{
   if(!manifest)throw Error('Geographic data is not ready.');
   const keys=guideKeys(start,end,manifest);if(!keys.length)throw Error('This route is outside the current detailed guide area. Choose a closer destination.');
   for(let i=0;i<keys.length;i+=5)await Promise.all(keys.slice(i,i+5).map(async k=>{if(cache.current.has(k))return;const r=await fetch(import.meta.env.BASE_URL+'regions/'+manifest.id+'/chunks/'+k+'.json',{signal:ctrl.signal});if(!r.ok)throw Error('A map tile could not be loaded. Try another destination.');const data=await r.json() as WorldChunkData;if(cache.current.size>=65)cache.current.delete(cache.current.keys().next().value!);cache.current.set(k,data);}));
   if(ctrl.signal.aborted||request.current!==id)return;
   const roads=keys.flatMap(k=>cache.current.get(k)?.roads??[]),r=calculateGuide(roads,start,end,mode);
   if(!r)throw Error('No connected mapped route found for this travel mode. Try another point.');
   setRoute(r);engine.setGuideRoute(r);
  };
  void run().catch(e=>{if(!ctrl.signal.aborted&&request.current===id)setError(e instanceof Error?e.message:'Route unavailable.');}).finally(()=>{if(!ctrl.signal.aborted&&request.current===id)setBusy(false);});
  return()=>ctrl.abort();
 },[engine,from,to,mode]);
 function choose(p:MapTarget,field:'from'|'to'){if(field==='from')setFrom(p);else setTo(p);setQuery('');setSearchField(null);setPick(null);engine.guideFocus([p.x,p.z]);}
 function down(e:PointerEvent<HTMLDivElement>){if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);gestures.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(gestures.current.size===1)origin.current={x:e.clientX,y:e.clientY,moved:false};else if(origin.current)origin.current.moved=true;}
 function move(e:PointerEvent<HTMLDivElement>){const last=gestures.current.get(e.pointerId);if(!last)return;const other=[...gestures.current.entries()].find(([id])=>id!==e.pointerId)?.[1];const dx=e.clientX-last.x,dy=e.clientY-last.y;gestures.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(origin.current&&Math.hypot(e.clientX-origin.current.x,e.clientY-origin.current.y)>7)origin.current.moved=true;
  if(other){const a=Math.hypot(last.x-other.x,last.y-other.y),b=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(a>8&&b>8)engine.guideZoom(a/b);}
  else if(origin.current?.moved){if(e.shiftKey)engine.guideRotate(-dx*.008);else engine.guidePan(dx,dy);}
 }
 function up(e:PointerEvent<HTMLDivElement>){const o=origin.current;gestures.current.delete(e.pointerId);if(gestures.current.size===0){origin.current=null;if(o&&!o.moved){if(pick){const p=engine.guidePick(e.clientX,e.clientY);if(p)choose({id:'pin-'+p.join(','),name:'Map pin',x:p[0],z:p[1]},pick);}else{const id=engine.pickBusiness(e.clientX,e.clientY);if(id)onBusiness(id);}}}}
 async function share(){if(!to)return;const url=guideShare(from,to,mode,window.location.href);try{if(navigator.share){await navigator.share({title:'Lakeland 3D Guide',text:from.name+' → '+to.name,url});return;}await navigator.clipboard.writeText(url);setCopied(true);}catch{try{await navigator.clipboard.writeText(url);setCopied(true);}catch{setError('Sharing is unavailable in this browser.');}}}
 return <div className="fixed inset-0 z-30 pointer-events-none select-none" data-testid="guide-overlay">
  <div className="absolute inset-0 pointer-events-auto touch-none" data-testid="guide-gestures" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={e=>{gestures.current.delete(e.pointerId);origin.current=null;}} onWheel={e=>engine.guideZoom(Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.004))}/>
  <section className="absolute left-3 top-3 right-16 sm:right-auto sm:w-[340px] max-h-[48dvh] overflow-y-auto rounded-2xl border border-white/15 bg-slate-950/90 p-3 text-white shadow-xl pointer-events-auto">
   <div className="flex items-center justify-between gap-2 mb-2"><h2 className="text-base font-semibold flex items-center gap-2"><Navigation size={18} className="text-cyan-300"/> Lakeland 3D Guide</h2><button className={btn+' !min-h-8 !px-2'} aria-label="Close guide" onClick={()=>onClose(false)}><X size={18}/></button></div>
   <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-teal-400 shrink-0"/><button className={input+' text-left'} onClick={()=>{setSearchField('from');setQuery('')}} aria-label="Choose starting point">{from.name}</button><button className={btn+' !px-2'} aria-label="Pin starting point" onClick={()=>{setPick('from');setSearchField(null)}}><MapPin size={16}/></button></div>
   <div className="flex items-center gap-2 mt-2"><MapPin size={17} className="text-rose-400 shrink-0"/><button className={input+' text-left'} onClick={()=>{setSearchField('to');setQuery('')}} aria-label="Choose destination">{to?.name??'Search destination'}</button><button className={btn+' !px-2'} aria-label="Pin destination" onClick={()=>{setPick('to');setSearchField(null)}}><MapPin size={16}/></button></div>
   {pick&&<div className="mt-2 text-xs text-cyan-200 flex items-center justify-between">Tap the map to place {pick==='from'?'start':'destination'}<button onClick={()=>setPick(null)} aria-label="Cancel pin"><X size={15}/></button></div>}
   {searchField&&<div className="mt-2"><label className="flex items-center gap-2"><Search size={16}/><input aria-label="Search places" placeholder="Search places" className={input} value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="max-h-36 overflow-y-auto mt-1">{results.map(p=><button key={p.id} className="w-full text-left text-sm py-2 px-2 rounded hover:bg-white/10 border-b border-white/5" onClick={()=>choose(p,searchField)}>{p.name}</button>)}{!results.length&&<p className="text-xs p-2 text-slate-300">No matching place. Use a map pin.</p>}</div></div>}
   <div className="grid grid-cols-2 gap-2 mt-3">{(['walk','drive'] as const).map(m=><button key={m} aria-pressed={mode===m} className={btn+(mode===m?' !bg-cyan-300 !text-slate-950':'')} onClick={()=>setMode(m)}>{m==='walk'?<Footprints size={17}/>:<Car size={17}/>} {m==='walk'?'Walking':'Driving'}</button>)}</div>
  </section>
  <div className="absolute right-3 top-3 flex flex-col gap-2 pointer-events-auto">
   <button className={btn+' !px-3'} aria-label="Zoom guide in" onClick={()=>engine.guideZoom(.7)}><Plus size={20}/></button>
   <button className={btn+' !px-3'} aria-label="Zoom guide out" onClick={()=>engine.guideZoom(1.4)}><Minus size={20}/></button>
   <button className={btn+' !px-3'} aria-label="Rotate guide" onClick={()=>engine.guideRotate(Math.PI/4)}><RotateCw size={19}/></button>
   <button className={btn+' !px-3'} aria-label="Toggle overhead view" aria-pressed={!!view?.top} onClick={()=>engine.guideTop(!engine.guideStatus()?.top)}><Compass size={19}/></button>
   <button className={btn+' !px-3'} aria-label="Center on player" onClick={()=>engine.guideCenter()}><LocateFixed size={19}/></button>
   {route&&<button className={btn+' !px-3'} aria-label="Fit route" onClick={()=>engine.guideFitRoute()}><Route size={19}/></button>}
  </div>
  <div className="absolute left-3 bottom-3 right-3 sm:right-auto sm:w-[420px] pointer-events-auto">
   {(busy||error||route)&&<section className="rounded-2xl border border-white/15 bg-slate-950/90 p-3 text-white shadow-xl">
    {busy?<p role="status" className="text-sm">Calculating connected route…</p>:error?<p role="alert" className="text-sm text-amber-200">{error}</p>:route&&<>
     <div className="flex justify-between items-center"><div><strong data-testid="guide-distance" className="text-lg">{guideDistance(route.distance)}</strong><span className="ml-2 text-sm text-cyan-200">~{Math.max(1,Math.round(route.minutes))} min</span><div className="text-[11px] text-slate-300">Mapped route · estimate, verify access and crossings</div></div><button className={btn} onClick={()=>setSteps(!steps)} aria-expanded={steps}>Roads</button></div>
     {(route.startOffset>5||route.endOffset>5)&&<p className="text-[11px] text-amber-200 mt-1">Starts/ends at nearest mapped access ({Math.round(route.startOffset)} m / {Math.round(route.endOffset)} m away).</p>}
     {steps&&<div className="max-h-28 overflow-y-auto mt-2 border-t border-white/10">{guideTurns(route).map((s,i)=><button key={i} className="flex w-full justify-between gap-2 py-1.5 text-xs text-left" onClick={()=>engine.guideSeek(s.at/route.distance)}><span>{s.name}</span><span className="shrink-0 text-slate-300">{guideDistance(s.distance)}</span></button>)}</div>}
     <div className="flex items-center gap-2 mt-2"><button className={btn+' !bg-cyan-300 !text-slate-950'} onClick={()=>{engine.guidePreview(!engine.guideStatus()?.playing);setView(engine.guideStatus())}} aria-label={view?.playing?'Pause journey preview':'Preview journey'}>{view?.playing?<Pause size={16}/>:<Play size={16}/>} {view?.playing?'Pause':'Preview'}</button><button className={btn} onClick={()=>{if(to)onFollow(to)}}><Navigation size={15}/> Follow</button><button className={btn} onClick={()=>void share()}><Share2 size={15}/> {copied?'Copied':'Share'}</button></div>
     <div className="flex items-center gap-2 mt-2"><input className="min-w-0 flex-1 accent-cyan-300" type="range" min={0} max={1000} value={Math.round((view?.progress??0)*1000)} aria-label="Journey progress" onChange={e=>engine.guideSeek(Number(e.target.value)/1000)}/><select className="bg-slate-800 text-white text-xs rounded p-1" aria-label="Preview speed" value={speed} onChange={e=>{const n=Number(e.target.value);setSpeed(n);engine.guideSpeed(n)}}>{[12,24,48,80].map(n=><option key={n} value={n}>{Number((n/24).toFixed(1))}×</option>)}</select></div>
    </>}
   </section>}
   <div className="mt-1 text-[10px] text-white/90 bg-slate-950/75 rounded px-2 py-1 inline-block">Drag to pan · pinch to zoom · {view?.height??115} m · © OpenStreetMap contributors</div>
  </div>
 </div>;
}
