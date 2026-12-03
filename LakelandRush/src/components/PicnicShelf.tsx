import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,ShoppingBag,X} from 'lucide-react';

const ORIGIN='https://www.lakesidepicnic.co.uk';
const PRODUCTS=[
 {id:'romney-s-kendal-mint-cake-85g-bar',name:'White Kendal Mint Cake',size:'85 g',image:'/product-images/google-menu/romney-s-kendal-mint-cake-85g-bar.webp'},
 {id:'brown-kendal-mint-cake-85g',name:'Brown Kendal Mint Cake',size:'85 g',image:'/optimized/Mintcake/mintcake_brown.webp'},
 {id:'chocolate-covered-kendal-mint-cake-113g',name:'Chocolate-covered Kendal Mint Cake',size:'113 g',image:'/product-images/google-menu/chocolate-covered-kendal-mint-cake-113g.webp'},
] as const;
type ProductId=typeof PRODUCTS[number]['id'];
const STORE='lakeland:picnic-demo-basket:v1';
let basketFallback:ProductId[]=[];
function readBasket():ProductId[]{
 try{const raw=sessionStorage.getItem(STORE);if(raw===null)return basketFallback;const parsed:unknown=JSON.parse(raw);if(Array.isArray(parsed))return PRODUCTS.map(p=>p.id).filter(id=>parsed.includes(id));}catch{/* Optional storage */}
 return basketFallback;
}

export function PicnicShelf({onClose}:{onClose:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const [selected,setSelected]=useState<ProductId>(PRODUCTS[0].id);
 const [basket,setBasket]=useState(readBasket);
 const [imageFailed,setImageFailed]=useState<Partial<Record<ProductId,boolean>>>({});
 const product=PRODUCTS.find(p=>p.id===selected)??PRODUCTS[0];
 const collected=basket.includes(product.id);
 useEffect(()=>{const modal=ref.current;if(!modal)return;modal.showModal();return()=>{if(modal.open)modal.close();};},[]);
 function toggle(){
   const next=collected?basket.filter(id=>id!==product.id):[...basket,product.id];
   basketFallback=next;setBasket(next);
   try{sessionStorage.setItem(STORE,JSON.stringify(next));}catch{/* Demo still works without storage */}
 }
 return <dialog ref={ref} data-testid="picnic-shelf-dialog" aria-labelledby="picnic-shelf-title" aria-describedby="picnic-shelf-note" onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>e.stopPropagation()} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_1.5rem)] max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-white/20 bg-slate-950 p-4 text-white shadow-2xl backdrop:bg-slate-950/65 sm:p-6">
  <header className="flex items-start justify-between gap-3">
   <div><p className="text-xs text-teal-200">Lakeside Picnic · Explore a shelf</p><h2 className="my-1 text-xl font-semibold" id="picnic-shelf-title">Romney’s Kendal Mint Cake</h2></div>
   <button autoFocus type="button" aria-label="Close shelf" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 focus-visible:ring-2 focus-visible:ring-teal-300"><X size={21} aria-hidden="true"/></button>
  </header>
  <p id="picnic-shelf-note" className="mb-3 text-sm text-slate-300">Explore products from the shop catalogue. The virtual basket does not place an order or take payment.</p>
  <div role="group" aria-label="Choose a product" className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
   {PRODUCTS.map(item=><button key={item.id} type="button" aria-pressed={selected===item.id} onClick={()=>setSelected(item.id)} className={'min-h-11 rounded-xl border px-3 py-2 text-left text-xs focus-visible:ring-2 focus-visible:ring-teal-300 '+(selected===item.id?'border-teal-200 bg-teal-300/15':'border-white/15 bg-white/5')}>
    <span className="block font-semibold">{item.name}</span><span className="text-slate-300">{item.size}</span>
   </button>)}
  </div>
  <div className="flex gap-3 rounded-xl border border-white/15 bg-white/5 p-3">
   {imageFailed[product.id]
    ? <div data-testid="picnic-pack-fallback" aria-hidden="true" className="grid h-20 w-20 shrink-0 place-items-center rounded-md bg-slate-800 px-2 sm:h-24 sm:w-24">
       <div className={'w-full rounded-sm border border-amber-300/65 px-1 py-1.5 text-center text-[8px] font-semibold leading-tight '+(product.id===PRODUCTS[0].id?'bg-amber-50 text-stone-800':product.id===PRODUCTS[1].id?'bg-amber-900 text-amber-100':'bg-rose-950 text-amber-100')}>
        <span className="block tracking-wide">KENDAL</span><span className="block">MINT CAKE</span>
       </div>
      </div>
    : <img key={product.id} src={ORIGIN+product.image} alt="" loading="lazy" referrerPolicy="no-referrer" width="96" height="96" className="h-20 w-20 shrink-0 rounded-md bg-white object-contain sm:h-24 sm:w-24" onError={()=>setImageFailed(old=>({...old,[product.id]:true}))}/>}
   <div className="min-w-0"><p className="font-semibold">{product.name} · {product.size}</p><a href={ORIGIN+'/products/'+product.id+'/index.html'} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-teal-200 underline decoration-teal-200/50 underline-offset-4 focus-visible:ring-2 focus-visible:ring-teal-300">View on shop site <ArrowUpRight size={14} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a></div>
  </div>
  <footer className="mt-3 flex flex-wrap items-center gap-2">
   <button type="button" onClick={toggle} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-200 px-4 py-2 text-sm font-bold text-slate-950 focus-visible:ring-2 focus-visible:ring-white"><ShoppingBag size={17} aria-hidden="true"/>{collected?'Remove from virtual basket':'Add to virtual basket'}</button>
   <span role="status" className="px-2 text-sm text-slate-300">{basket.length} virtual {basket.length===1?'item':'items'}</span>
  </footer>
 </dialog>;
}
