import type {BuildingFeature} from '../types/game';
import type {Point} from '../game/buildingCollision';
// OSM footprint order for way 423874287. Lake/Borrans Road is west of edge 6.
export const INN_LAKE_FRONT=6,INN_LAKE_RETURN=7;
export function innLakeWing(b:BuildingFeature):Point[]{
 const ring=b.pts.map(([x,z])=>[x+b.cx,z+b.cz] as Point);
 return [ring[5],ring[6],ring[7],ring[8],[108.7,-351.1],[110,-359],[108,-365.5]];
}
