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

export type QualityLevel='low'|'medium'|'high'|'ultra';
export type ConnectionClass='constrained'|'normal'|'fast'|'unknown';
const LEVELS:readonly QualityLevel[]=['low','medium','high','ultra'];
const profiles={
 low:{ratio:.75,budget:1200000,shadow:0,anisotropy:2,detail:2,radius:1},
 medium:{ratio:1,budget:2400000,shadow:512,anisotropy:4,detail:1,radius:1},
 high:{ratio:1.5,budget:4800000,shadow:1024,anisotropy:8,detail:0,radius:2},
 ultra:{ratio:2,budget:8294400,shadow:2048,anisotropy:16,detail:0,radius:2},
} as const;
export function qualityProfile(level:QualityLevel){return profiles[level];}
// UHD envelope, rotated for portrait. Preserve aspect ratio; never allocate >8.3 MP.
export function qualityRatio(width:number,height:number,dpr:number,tier:RenderTier,level:QualityLevel,gpuLimit=4096){
 const w=Math.max(1,width),h=Math.max(1,height),p=profiles[level];
 if(tier==='compatibility')return Math.min(pixelRatioLimit(w,h,dpr,tier),gpuLimit/Math.max(w,h));
 const desired=level==='ultra'?Math.max(2,dpr):p.ratio;
 return Math.min(desired,Math.sqrt(p.budget/(w*h)),3840/Math.max(w,h),2160/Math.min(w,h),gpuLimit/Math.max(w,h));
}
export function classifyConnection(hint:{saveData?:boolean;effectiveType?:string;downlink?:number;rtt?:number},observedMbps?:number):ConnectionClass{
 if(hint.saveData||['slow-2g','2g','3g'].includes(hint.effectiveType??'')||(hint.downlink!==undefined&&hint.downlink>0&&hint.downlink<2)||(hint.rtt!==undefined&&hint.rtt>=450)||(observedMbps!==undefined&&observedMbps<2))return 'constrained';
 const speed=observedMbps??hint.downlink;
 if(speed!==undefined&&speed>0)return speed>=15?'fast':'normal';
 return hint.effectiveType==='4g'?'normal':'unknown';
}
export function initialAutoLevel(tier:RenderTier,cores:number,memory:number|undefined,network:ConnectionClass):QualityLevel{
 if(tier==='compatibility'||(memory!==undefined&&memory<=2))return 'low';
 if(network==='constrained'||cores<=2||(memory!==undefined&&memory<4))return tier==='mobile'?'low':'medium';
 return tier==='desktop'&&cores>=6?'high':'medium';
}
export function nextAutoLevel(level:QualityLevel,fps:number,goodWindows:number,loading:boolean,network:ConnectionClass):{level:QualityLevel;goodWindows:number}{
 const i=LEVELS.indexOf(level);
 if(fps<27)return {level:LEVELS[Math.max(0,i-1)],goodWindows:0};
 if(fps<52||loading)return {level,goodWindows:0};
 const good=goodWindows+1,threshold=network==='constrained'?4:2;
 return good>=threshold?{level:LEVELS[Math.min(3,i+1)],goodWindows:0}:{level,goodWindows:good};
}
export function streamLimit(network:ConnectionClass,immediate:boolean,mobile:boolean){
 if(immediate)return mobile?3:network==='constrained'?5:25;
 return network==='constrained'?1:2;
}
