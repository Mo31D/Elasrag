import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {Map,Menu,ArrowUp,ArrowDown,RotateCcw,Compass,Bird,ChevronsUp,UserRoundCog,Leaf,UserRound,Ship,ShipWheel,Square,LogOut,LogIn,IceCreamCone,Search,X,Navigation,Info} from 'lucide-react';
import type {GameHUDProps} from './GameHUD';
import {floatingInput,floatingStickOrigin,EXPLORE_PACE_LABEL,type ExplorePace} from '../game/exploreControls';
import navigation from '../data/ambleside-navigation.json';
import {mapDistance} from '../geo/mapTravel';
const control='pointer-events-auto flex items-center justify-center rounded-full border border-white/35 bg-slate-950/55 text-white active:bg-white/30 touch-none';
const paceOrder:ExplorePace[]=['walk','run','sprint'];
const paths=navigation.approaches.map(a=>a.points);
// Human posture pictograms; accessible action names stay on the button only.
function SeatActionIcon({standing}:{standing:boolean}){
 return <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
  {standing?<><circle cx="13" cy="5" r="2.5"/><path d="M13 10v10m-5-6 5-4 5 4m-5 6-4 8m4-8 4 8M23 20V9m-4 4 4-4 4 4"/></>:<><circle cx="12" cy="5" r="2.5"/><path d="M12 10v9h9v9m-9-16 7 3m-11-3v10h12M8 22v6m12-6v6M25 5v10m-3-3 3 3 3-3"/></>}
 </svg>;
}
export function ExploreHUD(p:GameHUDProps){
 const {hud}=p;
 const [touch,setTouch]=useState(()=>window.matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0);
 const [stick,setStick]=useState<{dx:number;dy:number}|null>(null);
 const [origin,setOrigin]=useState<{x:number;y:number}|null>(null);
 const zoneRef=useRef<HTMLDivElement>(null);
 const pedalRef=useRef<HTMLButtonElement>(null);
 const pedalPointer=useRef<number|null>(null);
 const active=useRef<{id:number;x:number;y:number;tapX:number;tapY:number;moved:boolean}|null>(null);
 const latest=useRef(p);latest.current=p;
 const mapRef=useRef<HTMLCanvasElement>(null);
 const radius=32;
 function clearMove(){const a=active.current;active.current=null;setStick(null);setOrigin(null);latest.current.onTouchSteer(0);latest.current.onTouchAdvance(0);if(a&&zoneRef.current?.hasPointerCapture(a.id))zoneRef.current.releasePointerCapture(a.id);}
 function clearPedal(){const id=pedalPointer.current;pedalPointer.current=null;latest.current.onAccelerator(false);if(id!==null&&pedalRef.current?.hasPointerCapture(id))pedalRef.current.releasePointerCapture(id);}
 function clear(){clearMove();clearPedal();latest.current.onFlightVertical(0);}
 useEffect(()=>{
   const media=window.matchMedia('(pointer: coarse)');
   const update=()=>{clear();setTouch(media.matches||navigator.maxTouchPoints>0)};
   window.addEventListener('blur',clear);window.addEventListener('resize',update);document.addEventListener('visibilitychange',clear);
   media.addEventListener('change',update);
   return()=>{window.removeEventListener('blur',clear);window.removeEventListener('resize',update);document.removeEventListener('visibilitychange',clear);media.removeEventListener('change',update);latest.current.onTouchSteer(0);latest.current.onTouchAdvance(0);latest.current.onAccelerator(false);};
 },[]);
 useEffect(()=>{
   const c=mapRef.current,ctx=c?.getContext('2d');if(!c||!ctx)return;
   const w=c.width,h=c.height,scale=.45;
   ctx.clearRect(0,0,w,h);ctx.fillStyle='#12252e';ctx.fillRect(0,0,w,h);
   const draw=(pts:number[][],closed=false)=>{ctx.beginPath();pts.forEach(([x,z],i)=>{const px=w/2+(x-hud.playerX)*scale,py=h/2+(z-hud.playerZ)*scale;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);});if(closed)ctx.closePath();};
   ctx.fillStyle='#21596f';for(const ring of p.lakeData?.outerRings??[]){draw(ring,true);ctx.fill();}
   ctx.fillStyle='#12252e';for(const ring of p.lakeData?.innerRings??[]){draw(ring,true);ctx.fill();}
   ctx.strokeStyle='#d0b88b';ctx.lineWidth=2.5;for(const path of paths){draw(path);ctx.stroke();}
   if(p.waypoint){const dx=(p.waypoint.x-hud.playerX)*scale,dz=(p.waypoint.z-hud.playerZ)*scale,k=Math.min(1,(w/2-12)/Math.max(1,Math.hypot(dx,dz)));ctx.strokeStyle='#22d3ee';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(w/2,h/2);ctx.lineTo(w/2+dx*k,h/2+dz*k);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#22d3ee';ctx.beginPath();ctx.arc(w/2+dx*k,h/2+dz*k,4,0,Math.PI*2);ctx.fill();}
   ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-hud.playerHeading);ctx.fillStyle='#f5e7aa';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.restore();
   ctx.fillStyle='#fff';ctx.font='10px Arial';ctx.fillText('N',w/2-3,11);
 },[hud.playerX,hud.playerZ,hud.playerHeading,p.lakeData,p.waypoint]);
 function move(e:PointerEvent<HTMLDivElement>){
  const a=active.current;if(!a||a.id!==e.pointerId)return;
  if(Math.hypot(e.clientX-a.tapX,e.clientY-a.tapY)>9)a.moved=true;
  const v=floatingInput(a,{x:e.clientX,y:e.clientY},radius);
  setStick({dx:v.x*radius,dy:-v.y*radius});p.onTouchSteer(v.x);p.onTouchAdvance(v.y);
 }
 const pace=hud.explorePace??'run';
 const driving=hud.waterMode==='rowing'||hud.busMode==='driver'||hud.cruiseMode==='captain';
 useEffect(()=>{if(!driving)clearPedal();},[driving]);
 return <div data-testid="explore-hud-v5" className="fixed inset-0 z-10 pointer-events-none select-none">
  <div className="absolute flex items-start justify-between gap-2" style={{top:'max(10px, env(safe-area-inset-top))',left:'max(12px, env(safe-area-inset-left))',right:'max(12px, env(safe-area-inset-right))'}}>
   <button type="button" onClick={p.onOpenMap} aria-label="Open world map" className="pointer-events-auto flex items-start gap-2 text-left text-white">
    <span className="relative block h-[84px] w-[84px] sm:h-[104px] sm:w-[104px] shrink-0 overflow-hidden rounded-full border-2 border-white/40 bg-slate-950/70"><canvas ref={mapRef} width={116} height={116} className="h-full w-full"/><Map size={15} className="absolute bottom-2 right-3 text-white"/></span>
    <span className="mt-1 max-w-[34vw] rounded-lg bg-slate-950/65 px-2 py-1.5"><span className="block truncate text-xs font-semibold">{hud.nearSettlement}</span>{!hud.insideShop&&!hud.cleanExploreMode&&hud.nearLandmark&&<span className="block truncate text-[10px] text-teal-100">{hud.nearLandmark}</span>}</span>
   </button>
   <div className="flex items-center gap-2 pointer-events-auto">
   {!hud.insideShop&&!hud.parasailing&&!hud.cruiseMode&&!hud.busMode&&!hud.animal&&!hud.leisureMode&&hud.waterMode!=='rowing'&&<button type="button" aria-label="Open 3D guide" className={control+' h-12 w-12 rounded-xl'} onClick={()=>{clear();p.onOpenGuide()}}><Navigation size={22}/></button>}
   <button type="button" aria-label="Pause and settings menu" onClick={p.onPause} className={control+' h-12 w-12 rounded-xl'}><Menu size={23}/></button></div>
  </div>
  {hud.nearbyBusiness&&<button type="button" aria-label="Lakeside Picnic information" data-testid="business-info-button" onClick={()=>{clear();p.onOpenBusiness(hud.nearbyBusiness!)}} className="absolute top-[116px] left-3 pointer-events-auto flex items-center gap-2 rounded-xl border border-white/20 bg-slate-950/85 px-3 py-2 text-xs text-white shadow-lg"><Info size={17} className="text-cyan-200"/> Lakeside Picnic</button>}
  {p.waypoint&&!hud.insideShop&&!hud.parasailing&&<button type="button" aria-label="Clear waypoint" onClick={p.onClearWaypoint} className={'absolute left-3 pointer-events-auto max-w-[65vw] rounded-lg bg-slate-950/75 px-2.5 py-1.5 text-left text-xs text-cyan-200 '+(hud.nearbyBusiness?'top-[164px]':'top-[112px]')}><span className="block truncate">◆ {p.waypoint.name} · {mapDistance({x:hud.playerX,z:hud.playerZ},p.waypoint)}</span><span className="text-[9px] opacity-70">Direct distance · tap to clear</span></button>}
  {hud.picnicShelf&&<button type="button" data-testid="picnic-shelf-marker" aria-label="Browse products" style={{left:hud.picnicShelf.x+'%',top:hud.picnicShelf.y+'%'}} className={control+' absolute z-20 h-11 w-11 -translate-x-1/2 -translate-y-1/2 !border-teal-100/75 !bg-slate-950/85 text-teal-100 shadow-lg focus-visible:ring-2 focus-visible:ring-teal-100'} onClick={()=>{clear();p.onPicnicShelf()}}><Search size={22} aria-hidden="true"/></button>}
  {hud.picnicDoor&&<div className="absolute z-20 flex items-center gap-1.5" data-testid="picnic-door-actions" style={{left:hud.picnicDoor.x+'%',top:hud.picnicDoor.y+'%',flexDirection:hud.canBuyIce&&hud.picnicDoor.x>75?'row-reverse':'row',transform:hud.canBuyIce&&hud.picnicDoor.x>75?'translate(-72px,-50%)':'translate(-22px,-50%)'}}>
    <button type="button" aria-label="Enter shop" className={control+' h-11 w-11 !border-teal-100/75 !bg-slate-950/85 text-teal-100 shadow-lg focus-visible:ring-2 focus-visible:ring-teal-100'} onClick={()=>{clear();p.onShopDoor()}}><LogIn size={23} aria-hidden="true"/></button>
    {hud.canBuyIce&&<button type="button" aria-label="Buy ice cream" className={control+' h-11 w-11 !border-amber-100/75 !bg-slate-950/85 text-amber-100 shadow-lg focus-visible:ring-2 focus-visible:ring-amber-100'} onClick={()=>{clear();p.onLeisureAction('buy')}}><IceCreamCone size={23} aria-hidden="true"/></button>}
  </div>}
  {hud.characterSwitch&&<button type="button" data-testid="character-switch" title={'Play as '+hud.characterSwitch.target} aria-label={'Play as '+hud.characterSwitch.target} className="pointer-events-auto absolute z-20 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-teal-200 bg-slate-950/85 text-teal-100 shadow-lg active:bg-teal-500" style={{left:hud.characterSwitch.x+'%',top:hud.characterSwitch.y+'%'}} onClick={()=>{clear();p.onSwitchCharacter()}}><UserRoundCog size={22}/></button>}
  {hud.animal&&<div className="absolute top-[116px] left-3 rounded-xl bg-slate-950/80 px-3 py-2 text-xs text-white"><strong>{hud.animal.label}</strong><div>{hud.animal.launch?'Taking off':hud.animal.landing?'Landing':hud.flying?'Flying':hud.animal.feeding?'Feeding':hud.animal.wet?'Swimming':'On land'}</div>{hud.animal.canFly&&<div className="mt-1 h-1 w-24 rounded bg-white/20"><div className="h-full rounded bg-teal-300" style={{width:(100*hud.animal.energy)+'%'}}/></div>}</div>}
  {hud.parasailing&&<div className="absolute top-[116px] left-3 max-w-[52vw] rounded-xl border border-teal-200/30 bg-slate-950/80 px-3 py-2 text-xs text-white" role="status"><strong className="text-teal-100">Parasailing Experience</strong><div>{hud.parasailing.phase} · {Math.round(hud.parasailing.altitude)} m</div><div className="mt-1 text-white/70">{hud.parasailing.canReturn?(touch?'Steer left / right with joystick':'A / D or arrow keys to steer'):'Stay aboard while returning'}</div></div>}
   {hud.actionCallout&&!hud.parasailing&&<div className="absolute left-1/2 top-28 max-w-[70%] -translate-x-1/2 rounded-lg bg-slate-950/75 px-3 py-2 text-xs text-white">{hud.actionCallout}</div>}
  {touch&&<div ref={zoneRef} role="group" aria-label="Floating movement joystick" data-testid="floating-joystick-zone" className="pointer-events-auto absolute touch-none overflow-hidden" style={{left:0,bottom:0,width:'50%',height:'25%',maxWidth:'50vw',maxHeight:'25dvh'}}
   onPointerDown={e=>{if(active.current||e.button!==0)return;const rect=e.currentTarget.getBoundingClientRect();const hit=floatingStickOrigin(rect,{x:e.clientX,y:e.clientY},Math.min(55,rect.width/2,rect.height/2));if(!hit)return;e.preventDefault();e.stopPropagation();active.current={id:e.pointerId,...hit.input,tapX:e.clientX,tapY:e.clientY,moved:false};setOrigin(hit.visual);setStick({dx:0,dy:0});e.currentTarget.setPointerCapture(e.pointerId);}}
   onPointerMove={move} onPointerUp={e=>{if(active.current?.id===e.pointerId){const tap=!active.current.moved&&Math.hypot(e.clientX-active.current.tapX,e.clientY-active.current.tapY)<=9;clearMove();if(tap)p.onSelectAnimal(e.clientX,e.clientY);}}} onPointerCancel={e=>{if(active.current?.id===e.pointerId)clearMove()}} onLostPointerCapture={e=>{if(active.current?.id===e.pointerId)clearMove()}}>
    <div data-testid="floating-joystick" className="pointer-events-none absolute flex items-center justify-center rounded-full border-2 border-white/30 bg-slate-950/25"
      style={{width:'min(110px, 100%, 25dvh)',aspectRatio:'1 / 1',...(origin?{left:origin.x,top:origin.y,transform:'translate(-50%, -50%)'}:{left:'min(max(22px, env(safe-area-inset-left)), max(0px, calc(100% - 110px)))',bottom:'min(calc(clamp(48px, 10dvh, 100px) + env(safe-area-inset-bottom, 0px)), max(0px, calc(100% - 110px)))'})}}>
      <div className="pointer-events-none h-12 w-12 rounded-full border border-white/70 bg-white/40 shadow-md" style={{transform:'translate('+(stick?.dx??0)+'px,'+(stick?.dy??0)+'px)'}}/>
    </div>
  </div>}
  {!touch&&<div className="absolute bottom-4 left-4 rounded-lg bg-slate-950/60 p-2 text-xs text-white">WASD · drag to look · Shift boost · 1 / 2 / 3 pace · Space jump/up · Q down · F fly · E interact · C switch character</div>}
  <div className="absolute flex flex-col items-end gap-2" style={{right:'max(14px, env(safe-area-inset-right))',bottom:'calc(max(16px, env(safe-area-inset-bottom)) + 4px)'}}>

   {hud.leisureMode==='buying'&&<div className="flex items-center gap-2"><span className="rounded-lg bg-slate-950/75 px-3 py-2 text-xs text-white">Buying ice cream…</span><button type="button" aria-label="Cancel purchase" className={control+' h-11 w-11'} onClick={()=>p.onLeisureAction('cancel')}><X size={23}/></button></div>}
   {(hud.canSit||hud.leisureMode==='seated')&&<button type="button" data-testid="seat-action" aria-label={hud.leisureMode==='seated'?'Stand up':'Sit down'} className={control+' h-14 w-14'} onClick={()=>{clear();p.onLeisureAction(hud.leisureMode==='seated'?'stand':'sit')}}><SeatActionIcon standing={hud.leisureMode==='seated'}/></button>}
   {!!hud.iceRemaining&&hud.iceRemaining>0&&<span className="rounded-lg bg-slate-950/70 px-3 py-2 text-xs text-white">Ice cream · {Math.ceil(hud.iceRemaining)}s</span>}
   {hud.canStartParasail&&<button type="button" data-testid="parasail-start" className="pointer-events-auto rounded-xl bg-teal-300 px-4 py-3 text-sm font-semibold text-slate-950 shadow-lg" onClick={()=>{clear();p.onParasail()}}>Parasailing Experience</button>}
    {hud.parasailing?.canReturn&&<button type="button" data-testid="parasail-return" className="pointer-events-auto rounded-xl bg-white/90 px-4 py-3 text-sm font-semibold text-slate-950" onClick={()=>{clear();p.onParasailReturn()}}>Return to pier</button>}
    {!hud.animal&&hud.canTalkAttendant&&<button type="button" data-testid="talk-boat-attendant" className="pointer-events-auto rounded-xl bg-teal-200 px-4 py-3 text-sm font-semibold text-slate-950" onClick={()=>{clear();p.onTalkAttendant()}}>Talk to boat attendant</button>}
   {hud.picnicIndoor&&hud.canBuyIce&&!hud.leisureMode&&<button type="button" aria-label="Buy ice cream" className={control+' h-11 w-11 !border-amber-100/75 text-amber-100'} onClick={()=>{clear();p.onLeisureAction('buy')}}><IceCreamCone size={23}/></button>}
   {hud.picnicIndoor&&!hud.leisureMode&&<button type="button" aria-label="Leave shop" className={control+' h-11 w-11'} onClick={()=>{clear();p.onShopDoor()}}><LogOut size={22} aria-hidden="true"/></button>}
   {!hud.animal&&!hud.nearPicnicDoor&&!hud.picnicIndoor&&(hud.canEnterShop||hud.insideShop)&&<button type="button" className="pointer-events-auto rounded-xl bg-teal-200 px-4 py-3 text-sm font-semibold text-slate-950" onClick={p.onShopDoor}>{hud.insideShop?'Leave shop':'Enter shop'}</button>}
   {hud.canBoardCruise&&<button type="button" aria-label="Board steamer" className={control+' h-12 px-4 gap-2 rounded-xl'} onClick={()=>{clear();p.onCruiseAction('board')}}><Ship size={23}/>Board steamer</button>}
   {hud.cruiseMode&&<><span data-testid="cruise-status" data-speed={hud.cruiseSpeedKmh??0} className="rounded-lg bg-slate-950/75 px-3 py-2 text-xs text-teal-100">{hud.cruiseMode==='captain'?'Captain':'Passenger'} · {Math.round(hud.cruiseSpeedKmh??0)} km/h</span><div className="flex gap-2"><button type="button" aria-label={hud.cruiseMode==='captain'?'Become passenger':'Take the helm'} className={control+' h-12 w-12'} onClick={()=>{clear();p.onCruiseAction(hud.cruiseMode==='captain'?'passenger':'captain')}}>{hud.cruiseMode==='captain'?<UserRound size={23}/>:<ShipWheel size={24}/>}</button>{hud.cruiseMode==='captain'&&<button type="button" aria-label="Stop steamer" className={control+' h-12 w-12'} onClick={()=>{clear();p.onCruiseAction('stop')}}><Square size={21}/></button>}<button type="button" aria-label="Leave steamer" className={control+' h-12 w-12'} onClick={()=>{clear();p.onCruiseAction('leave')}}><LogOut size={21}/></button></div></>}
   {!hud.animal&&(hud.canBoardBus||hud.busMode)&&<button type="button" className="pointer-events-auto rounded-xl bg-lime-200 px-4 py-3 text-sm font-semibold text-slate-950" onClick={()=>{clear();p.onBusInteract()}}>{hud.busMode?'Leave bus':'Board 599 bus'}</button>}
   {hud.canDriveBus&&<button type="button" className="pointer-events-auto rounded-xl bg-white/90 px-4 py-3 text-sm font-semibold text-slate-950" onClick={()=>{clear();p.onBusDrive()}}>Take the wheel</button>}
   {hud.busMode&&<span className="rounded-lg bg-slate-950/75 px-3 py-2 text-xs text-lime-100">{hud.busMode==='driver'?'Driving · '+Math.round(hud.speedKmh)+' km/h':'599 · Passenger'}</span>}
   {!hud.animal&&(hud.canBoardBoat||hud.waterMode==='rowing')&&<button type="button" className="pointer-events-auto rounded-xl bg-teal-200 px-4 py-3 text-sm font-semibold text-slate-950" onClick={()=>{clear();p.onWaterInteract()}}>{hud.waterMode==='rowing'?'Leave boat':hud.boatKind==='motorboat'?'Board motorboat':'Board rowboat'}</button>}
   {!hud.animal&&(hud.waterMode==='swimming'||hud.waterMode==='rowing')&&<span className="rounded-lg bg-slate-950/70 px-3 py-2 text-xs text-teal-100">{hud.waterMode==='swimming'?'Swimming':hud.boatKind==='motorboat'?'Motorboat · throttle / steer':'Rowing · forward / steer'}</span>}
   {!hud.leisureMode&&!hud.cruiseMode&&!hud.parasailing&&!hud.flying&&!hud.busMode&&!hud.insideShop&&hud.waterMode!=='swimming'&&hud.waterMode!=='rowing'&&<div className="pointer-events-auto flex rounded-xl border border-white/20 bg-slate-950/65 p-1 text-xs text-white" role="group" aria-label="Movement speed">{paceOrder.map(mode=><button key={mode} type="button" aria-pressed={pace===mode} className={'min-h-9 rounded-lg px-2.5 touch-none '+(pace===mode?'bg-white/90 font-bold text-slate-900':'text-white/85')} onClick={()=>p.onSetExplorePace(mode)}><span className="block whitespace-nowrap">{hud.animal?(mode==='walk'?'Walk':mode==='run'?'Run':'Fast'):EXPLORE_PACE_LABEL[mode]}</span></button>)}</div>}
   {!hud.animal&&hud.waterMode==='swimming'&&<div role="group" aria-label="Swimming speed" className="pointer-events-auto flex rounded-xl border border-white/20 bg-slate-950/65 p-1 text-xs text-white">{[false,true].map(fast=><button type="button" key={String(fast)} aria-pressed={!!hud.fastSwim===fast} className={'min-h-10 rounded-lg px-3 touch-none '+(!!hud.fastSwim===fast?'bg-white/90 font-bold text-slate-900':'text-white/85')} onClick={()=>p.onSetSwimFast(fast)}>{fast?'Fast swim':'Swim'}</button>)}</div>}
   {driving&&!hud.cruiseMode&&<span className="rounded-lg bg-slate-950/70 px-3 py-1.5 text-xs text-white">{Math.round(hud.speedKmh)} km/h{!touch?' · Shift boost':''}</span>}
   {hud.flying&&!hud.animal&&<div role="group" aria-label="Flight speed" className="pointer-events-auto flex rounded-xl border border-white/20 bg-slate-950/80 p-1 text-xs text-white">{[1,2,4].map(n=><button key={n} type="button" aria-pressed={(hud.flightBoost??1)===n} onClick={()=>p.onFlightBoost(n)} className={'min-h-9 px-3 rounded-lg '+((hud.flightBoost??1)===n?'bg-cyan-300 text-slate-950':'')}>{n}×</button>)}</div>}
   <div className="flex items-center gap-2 empty:hidden" data-testid="flight-action-row">{hud.animal&&<><button type="button" className={control+' h-12 w-12'} aria-label="Return to human character" onClick={()=>{clear();p.onExitAnimal()}}><UserRound size={22}/></button><button type="button" className={control+' h-12 w-12 '+(hud.animal.feeding?'!bg-teal-500':'')} aria-label="Feed or graze" onClick={()=>{clear();p.onFeedAnimal()}}><Leaf size={22}/></button></>}
    {!hud.leisureMode&&!hud.parasailing&&(!hud.animal||hud.animal.canFly)&&!hud.busMode&&!hud.insideShop&&hud.waterMode!=='rowing'&&<button type="button" data-testid="flight-toggle" aria-label={hud.animal?'Take off or land':'Toggle free flight'} aria-pressed={!!(hud.flying||hud.animal?.launch)} onClick={()=>{p.onFlightVertical(0);p.onToggleFlight()}} className={control+' h-12 w-12 '+(hud.flying||hud.animal?.launch?'!bg-teal-500 !text-slate-950':'')}><Bird size={23}/></button>}
   </div>
   <div className="flex items-end gap-3">
    {touch&&driving&&<button ref={pedalRef} type="button" data-testid="accelerator-pedal" aria-label="Hold accelerator" aria-pressed={!!hud.accelerating} className={control+' h-[76px] w-[64px] flex-col gap-0.5 rounded-2xl border-2 '+(hud.accelerating?'!bg-teal-400 !text-slate-950':'')} onPointerDown={e=>{if(e.button!==0||pedalPointer.current!==null)return;e.preventDefault();e.stopPropagation();pedalPointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);p.onAccelerator(true)}} onPointerUp={e=>{if(pedalPointer.current===e.pointerId)clearPedal()}} onPointerCancel={e=>{if(pedalPointer.current===e.pointerId)clearPedal()}} onLostPointerCapture={e=>{if(pedalPointer.current===e.pointerId)clearPedal()}}><ChevronsUp size={28}/><span className="text-[10px] font-semibold">ACCEL</span></button>}
    <button type="button" aria-label="Recenter camera behind player" onClick={p.onRecenterExploreCamera} className={control+' h-11 w-11'}><RotateCcw size={19}/></button>
    {!hud.animal&&<button type="button" aria-label="Switch camera view" onClick={p.onToggleExploreView} className={control+' h-11 w-11'}><Compass size={21}/></button>}
    {touch&&(hud.flying||hud.animal?.launch)&&[-1,1].map(dir=><button key={dir} type="button" aria-label={dir>0?'Fly up':'Fly down'} className={control+' h-12 w-12'} onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);p.onFlightVertical(dir)}} onPointerUp={()=>p.onFlightVertical(0)} onPointerCancel={()=>p.onFlightVertical(0)} onLostPointerCapture={()=>p.onFlightVertical(0)}>{dir>0?<ArrowUp size={23}/>:<ArrowDown size={23}/>}</button>)}
    {!hud.leisureMode&&!hud.cruiseMode&&!hud.parasailing&&!hud.animal&&touch&&!hud.busMode&&!hud.insideShop&&!hud.flying&&hud.waterMode!=='swimming'&&hud.waterMode!=='rowing'&&<button type="button" aria-label="Jump (tap twice for double jump)" className={control+' h-16 w-16'} onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();p.onTouchJump()}} onClick={e=>{if(e.detail===0)p.onTouchJump()}}><ArrowUp size={26}/></button>}
   </div>
  </div>
 </div>;
}
