import type {BuildingFeature} from '../types/game';
import type {Point} from '../game/buildingCollision';
// OSM footprint order for way 423874287. Lake/Borrans Road is west of edge 6.
export const INN_LAKE_FRONT=6,INN_LAKE_RETURN=7;
export function innLakeWing(b:BuildingFeature):Point[]{
 const ring=b.pts.map(([x,z])=>[x+b.cx,z+b.cz] as Point);
 return [ring[5],ring[6],ring[7],ring[8],[108.7,-351.1],[110,-359],[108,-365.5]];
}

type Ground=(x:number,z:number)=>number;
type Edge={x:number;z:number;yaw:number;length:number};
export function innLocalPoint(e:Edge,u:number,d:number):Point{return [e.x+u*Math.cos(e.yaw)+d*Math.sin(e.yaw),e.z-u*Math.sin(e.yaw)+d*Math.cos(e.yaw)];}
export const INN_ENTRANCE_U=4.0;
export const INN_TERRACE_DEPTH=4.15;
// Establish the threshold from the actual approach, not the highest point of the hotel plot.
export function innFrontLevel(e:Edge,ground:Ground,u=0){
 const samples=[ground(...innLocalPoint(e,u,1.75)),ground(...innLocalPoint(e,u,3.7)),ground(...innLocalPoint(e,u,4.45))].filter(Number.isFinite);
 return Math.max(.45,...samples)+.42;
}
export function innTerraceHeight(e:Edge,level:number,ground:Ground,u:number,d:number){
 return Math.max(level,ground(...innLocalPoint(e,u,d))+.075);
}
export function innStepHeight(terrace:number,approach:number,step:number){return terrace+(approach-terrace)*step/3;}
