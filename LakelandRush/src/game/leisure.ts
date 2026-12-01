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
export function purchasePose(t:number){
 const smooth=(v:number)=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
 return {depth:t<2?-1.7+3.3*smooth((t-.35)/1.65):t<4.4?1.6:1.6-3.3*smooth((t-4.4)/2.8),door:smooth(t/.5)*(1-smooth((t-7.2)/.8)),hasIce:t>=3.8,leaving:t>=4.4,done:t>=8};
}
export function nearestSeat(seats:readonly Seat[],x:number,z:number,y:number){let best:Seat|undefined,dist=2.2;for(const s of seats){const p=seatFront(s),d=Math.hypot(x-p.x,z-p.z);if(d<dist&&Math.abs(y-s.ground)<.8){best=s;dist=d;}}return best;}
export const consumeIce=(remaining:number,dt:number)=>Math.max(0,remaining-Math.max(0,dt));
