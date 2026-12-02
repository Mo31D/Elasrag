import {useEffect,useRef,useState} from 'react';
import {X,MapPin,Navigation,Clock,Phone,ExternalLink,IceCreamCone,Store,ShoppingBag,Globe,ChevronRight} from 'lucide-react';
import type {BusinessProfile} from '../data/businessProfiles';
const button='flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold border border-white/15 bg-white/5 text-white active:bg-white/15';
export function BusinessPanel({profile,onClose,onDirections,onVirtualBuy,canBuy}:{profile:BusinessProfile;onClose:()=>void;onDirections:()=>void;onVirtualBuy:()=>void;canBuy:boolean}){
 const [tab,setTab]=useState<'about'|'menu'>('about'),[imageFailed,setImageFailed]=useState(false);
 const close=useRef<HTMLButtonElement>(null);
 useEffect(()=>{close.current?.focus();},[]);
 return <div className="fixed inset-0 z-[55] flex items-end sm:items-center sm:justify-end sm:p-5 bg-slate-950/35" onClick={onClose}>
  <article role="dialog" aria-modal="true" aria-label={profile.name+' information'} data-testid="business-profile" className="w-full sm:w-[410px] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl bg-slate-950 border border-white/15 text-white shadow-2xl" onClick={e=>e.stopPropagation()}>
   <div className="relative h-40 sm:h-48 bg-emerald-950 overflow-hidden">
    {!imageFailed?<img src={profile.photo} alt="Real Lakeside Picnic shop frontage" className="h-full w-full object-cover object-center" onError={()=>setImageFailed(true)}/>:<div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-emerald-100/85"><Store size={25} aria-hidden="true"/><span>Shop photograph unavailable</span></div>}
    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950 to-transparent"/>
    <span className="absolute top-3 left-3 bg-slate-950/80 rounded-full px-3 py-1 text-[11px] font-medium">Real location</span>
    <button ref={close} aria-label="Close place information" className="absolute top-3 right-3 h-10 w-10 bg-slate-950/85 rounded-full flex items-center justify-center" onClick={onClose}><X size={22}/></button>
   </div>
   <div className="px-4 pb-[max(20px,env(safe-area-inset-bottom))] -mt-1">
    <div className="text-xs font-medium text-emerald-300">{profile.established}</div>
    <h2 className="font-display font-bold text-2xl leading-tight mt-1">{profile.name}</h2>
    <p className="text-sm text-slate-300 mt-1">{profile.category}</p>
    <p className="flex items-center gap-1.5 text-xs text-slate-400 mt-2"><MapPin size={15}/>{profile.address}</p>
    <div className="grid grid-cols-2 gap-2 mt-4">
     <button className={button+' !bg-cyan-300 !text-slate-950'} onClick={onDirections}><Navigation size={17}/> Directions</button>
     <a className={button} href={profile.website} target="_blank" rel="noopener noreferrer"><Globe size={17}/> Website <ExternalLink size={13}/></a>
    </div>
    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-800/80 mt-4" role="group" aria-label="Place information sections">
     {(['about','menu'] as const).map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)} className={'py-2 rounded-lg text-sm '+(tab===t?'bg-slate-600 font-semibold':'text-slate-300')}>{t==='about'?'Overview':'Menu & prices'}</button>)}
    </div>
    {tab==='about'?<div className="mt-4 space-y-4">
     <p className="text-sm leading-relaxed text-slate-200">{profile.description}</p>
     <section className="flex gap-3"><Clock size={18} className="shrink-0 text-emerald-300 mt-0.5"/><div><h3 className="text-sm font-semibold">Opening hours</h3><p className="text-xs leading-relaxed text-slate-300 mt-1">{profile.hours}</p></div></section>
     <section className="flex gap-3"><Store size={18} className="shrink-0 text-emerald-300 mt-0.5"/><div><h3 className="text-sm font-semibold">Visiting & orders</h3><p className="text-xs leading-relaxed text-slate-300 mt-1">{profile.visit}</p></div></section>
     <section><h3 className="text-sm font-semibold mb-2">What you’ll find</h3><div className="flex flex-wrap gap-1.5">{profile.services.map(s=><span key={s} className="rounded-full bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200">{s}</span>)}</div></section>
    </div>:<section className="mt-4"><div className="flex gap-2 items-center mb-1"><ShoppingBag size={17} className="text-emerald-300"/><h3 className="font-semibold text-sm">Popular items</h3></div>
     {profile.products.map(p=><div key={p.name} className="flex items-center justify-between gap-2 border-b border-white/10 py-2.5 text-sm"><span>{p.name}</span><strong className="shrink-0 text-emerald-200">{p.price}</strong></div>)}
     <p className="text-[11px] text-slate-400 my-2">Published menu examples · 1 Dec 2026. Prices and availability may change. Confirm in store.</p>
     <a className={button+' justify-between w-full'} href={profile.menu} target="_blank" rel="noopener noreferrer">Browse the full official range <ChevronRight size={17}/></a>
    </section>}
    <div className="grid grid-cols-2 gap-2 mt-4"><a className={button} href={'tel:'+profile.phone}><Phone size={16}/> Call shop</a><a className={button} href={profile.contact} target="_blank" rel="noopener noreferrer">Visit information <ExternalLink size={13}/></a></div>
    <div className="border-t border-white/10 mt-4 pt-3"><div className="text-[11px] uppercase tracking-wider text-cyan-200 font-semibold">In the virtual world</div><button className={button+' w-full mt-2 '+(canBuy?'':'opacity-60')} onClick={onVirtualBuy} disabled={!canBuy}><IceCreamCone size={19}/> Try a virtual ice cream</button>{!canBuy&&<p className="text-[11px] mt-1.5 text-slate-400">Approach the shop entrance in Explore mode.</p>}<p className="text-[11px] mt-1.5 text-slate-400">Virtual activity only. No real order or payment.</p></div>
   </div>
  </article>
 </div>;
}
