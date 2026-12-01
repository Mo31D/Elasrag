// Rendering policy is independent of gameplay and browser APIs.
export type RenderTier='desktop'|'mobile'|'compatibility';
export function pixelRatioLimit(width:number,height:number,dpr:number,tier:RenderTier){
 const pixels=Math.max(1,width*height);
 const budget=tier==='compatibility'?300000:tier==='mobile'?1800000:3000000;
 const ceiling=tier==='compatibility'?.65:tier==='mobile'?1.5:2;
 return Math.min(Math.max(.1,dpr),ceiling,Math.sqrt(budget/pixels));
}
export function anchoredSun(target:readonly [number,number,number],offset:readonly [number,number,number]):[number,number,number]{
 return [target[0]+offset[0],target[1]+offset[1],target[2]+offset[2]];
}
export function recoveryAction(ready:boolean,interruptedRoute:boolean,attempt:number,alreadySafe:boolean):'resume'|'restart-safe'|'manual'{
 if(ready&&!interruptedRoute&&attempt===1)return 'resume';
 return alreadySafe?'manual':'restart-safe';
}

// Balanced rendering preserves at least native CSS resolution when the budget allows.
// Low/compatibility are explicit escape hatches, not the normal visual target.
export function preferredRatio(tier:RenderTier,preset:string,dpr:number,cap:number){
 const requested=tier==='compatibility'?.65:preset==='low'?.8:preset==='medium'?1.25:preset==='high'?1.5:preset==='ultra'?2:tier==='mobile'?1.25:1.5;
 return Math.min(dpr,cap,requested);
}
export function adaptRatio(current:number,fps:number,cap:number){
 const floor=Math.min(1,cap);
 return Math.max(floor,Math.min(cap,current+(fps<27?-.075:fps>48?.05:0)));
}
