export type Seat={id:string;x:number;z:number;ground:number;height:number;yaw:number};
export const ICE_SECONDS=40;
export const seatFront=(s:Seat,d=.85)=>({x:s.x-Math.sin(s.yaw)*d,z:s.z-Math.cos(s.yaw)*d});
export function picnicFrame(cx:number,cz:number,pts:readonly (readonly number[])[]){
 const a=pts[0],b=pts[1],width=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/width,uz=(b[1]-a[1])/width;
 const area=pts.reduce((s,p,i)=>s+p[0]*pts[(i+1)%pts.length][1]-p[1]*pts[(i+1)%pts.length][0],0);
 const nx=-uz*Math.sign(area),nz=ux*Math.sign(area);
 const at=(u:number,d:number)=>({x:cx+a[0]+ux*u+nx*d,z:cz+a[1]+uz*u+nz*d});
 const local=(x:number,z:number)=>{const dx=x-cx-a[0],dz=z-cz-a[1];return {u:dx*ux+dz*uz,d:dx*nx+dz*nz};};
 return {width,ux,uz,at,local,yaw:Math.atan2(-nx,-nz)};
}
export const smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
// Timings are in active wall-clock seconds, independently of the physics step.
export const PURCHASE_APPROACH=.40;
export const PURCHASE_SECONDS=4.10;
export const PURCHASE_HANDOFF=2.20;
export function purchasePose(t:number){
 const entry=smooth((t-.30)/1.32),exit=smooth((t-2.55)/1.30);
 return {depth:t<1.62?-1.7+3.3*entry:t<2.55?1.6:1.6-3.3*exit,
 door:smooth(t/.30)*(1-smooth((t-3.85)/.25)),
 hasIce:t>=PURCHASE_HANDOFF,leaving:t>=2.55,turn:smooth((t-2.20)/.35),
 service:smooth((t-1.48)/.48)*(1-smooth((t-2.20)/.25)),done:t>=PURCHASE_SECONDS};
}
export const SEAT_SECONDS=1.35;
export const STAND_SECONDS=.72;
export function seatingPose(t:number){
 return {approach:smooth(t/.50),turn:smooth(t/.62),bag:smooth((t-.38)/.80),sit:smooth((t-.62)/.73),done:t>=SEAT_SECONDS};
}
export function advanceSeatClock(t:number,dt:number,standing:boolean){
 return Math.max(0,Math.min(SEAT_SECONDS,t+Math.max(0,dt)*(standing?-SEAT_SECONDS/STAND_SECONDS:1)));
}
export function leisureMovement(steer:number,advance:number){return Math.hypot(steer,advance)>.24;}
export function purchaseExitDuration(depth:number){return Math.max(.25,Math.min(1.4,.18+Math.max(0,depth+1.7)/2.7));}
export const lickAmount=(time:number)=>Math.pow(Math.max(0,Math.sin(time*1.7)),6);
// Two-link analytic IK in body space, with a stable elbow bend plane.
// The input target is clamped to the physically reachable range.
export type Vec3=readonly [number,number,number];
export function solveArm(target:Vec3,pole:Vec3,a=.205,b=.238){
 const len=Math.hypot(...target),d=Math.min(a+b-.0001,Math.max(Math.abs(a-b)+.0001,len));
 const n:Vec3=len>1e-8?[target[0]/len,target[1]/len,target[2]/len]:[0,-1,0];
 const dot=n[0]*pole[0]+n[1]*pole[1]+n[2]*pole[2];
 let v=[pole[0]-dot*n[0],pole[1]-dot*n[1],pole[2]-dot*n[2]];
 let vl=Math.hypot(...v);
 if(vl<1e-6){const axis:Vec3=Math.abs(n[0])<.8?[1,0,0]:[0,0,1],q=n[0]*axis[0]+n[1]*axis[1]+n[2]*axis[2];v=[axis[0]-q*n[0],axis[1]-q*n[1],axis[2]-q*n[2]];vl=Math.hypot(...v);}
 const along=(a*a-b*b+d*d)/(2*d),bend=Math.sqrt(Math.max(0,a*a-along*along));
 return {elbow:n.map((x,i)=>x*along+v[i]/vl*bend) as [number,number,number],hand:n.map(x=>x*d) as [number,number,number]};
}
export function nearestSeat(seats:readonly Seat[],x:number,z:number,y:number){let best:Seat|undefined,dist=2.2;for(const s of seats){const p=seatFront(s),d=Math.hypot(x-p.x,z-p.z);if(d<dist&&Math.abs(y-s.ground)<.8){best=s;dist=d;}}return best;}
export const consumeIce=(remaining:number,dt:number)=>Math.max(0,remaining-Math.max(0,dt));

// The target is the SCOOP surface at the lips, not the wrist or the cone tip.
export function iceGripTarget(mouth:Vec3,fraction:number,up:Vec3):[number,number,number]{
 const radius=.065*fraction,center=.095+.037*fraction;
 return [mouth[0]-up[0]*center,mouth[1]-up[1]*center,mouth[2]-radius-.004-up[2]*center];
}

// Bench seat and rear backrest share the dimensions of the authored models.
export function benchCollisionRuns(seat:Seat){
 const shop=seat.id.startsWith('picnic-'),half=shop?1.14:.78,depth=shop?.54:.39;
 const axis=[Math.cos(seat.yaw),-Math.sin(seat.yaw)],back=[Math.sin(seat.yaw),Math.cos(seat.yaw)];
 const line=(offset:number)=>({a:[seat.x-axis[0]*half+back[0]*offset,seat.z-axis[1]*half+back[1]*offset] as [number,number],b:[seat.x+axis[0]*half+back[0]*offset,seat.z+axis[1]*half+back[1]*offset] as [number,number]});
 return [{...line(0),width:depth,top:seat.ground+seat.height},{...line(depth/2-.055),width:.10,top:seat.ground+(shop?.94:.925)}];
}
