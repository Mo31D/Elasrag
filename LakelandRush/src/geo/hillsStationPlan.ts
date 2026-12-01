import type {Point} from '../game/buildingCollision';
export const HILLS_CANOPY_ID=658735202;
export const HILLS_SITE_ID=658735201;
export const HILLS_ROAD_ID=4587515;
// Road centreline segment alongside the OSM canopy. Local +z faces the road,
// local +x runs along the street to the south. No arbitrary 90-degree rotation.
const A:Point=[77.269,-1216.388],B:Point=[78.066,-1204.421],len=Math.hypot(B[0]-A[0],B[1]-A[1]);
const tx=(B[0]-A[0])/len,tz=(B[1]-A[1])/len;
export const hillsFrame={x:85.8,z:-1208.7,yaw:Math.atan2(-tz,tx),length:18.2,depth:7.2};
export function hillsPoint(u:number,d:number):Point{
 const {x,z,yaw}=hillsFrame;return [x+u*Math.cos(yaw)+d*Math.sin(yaw),z-u*Math.sin(yaw)+d*Math.cos(yaw)];
}
export const HILLS_CLEARANCE=3.8;
export const hillsPumps=[-5.7,0,5.7].map(u=>({u,d:.1}));
export const hillsShop={u:0,d:-8.2,width:18.0,depth:4.3};
export const hillsSign={u:12.1,d:4.65};
