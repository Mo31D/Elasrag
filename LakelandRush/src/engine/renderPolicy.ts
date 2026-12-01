// Rendering policy is independent of gameplay and browser APIs.
export type RenderTier='desktop'|'mobile'|'compatibility';
export function pixelRatioLimit(width:number,height:number,dpr:number,tier:RenderTier){
 const pixels=Math.max(1,width*height);
 const budget=tier==='compatibility'?300000:tier==='mobile'?500000:2200000;
 const ceiling=tier==='compatibility'?.65:tier==='mobile'?.85:2;
 return Math.min(Math.max(.1,dpr),ceiling,Math.sqrt(budget/pixels));
}
export function anchoredSun(target:readonly [number,number,number],offset:readonly [number,number,number]):[number,number,number]{
 return [target[0]+offset[0],target[1]+offset[1],target[2]+offset[2]];
}
export function recoveryAction(ready:boolean,interruptedRoute:boolean,attempt:number,alreadySafe:boolean):'resume'|'restart-safe'|'manual'{
 if(ready&&!interruptedRoute&&attempt===1)return 'resume';
 return alreadySafe?'manual':'restart-safe';
}
