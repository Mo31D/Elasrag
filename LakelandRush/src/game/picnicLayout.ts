// The frontage remains the existing game exterior (~9 m). These dimensions
// are the owner's approximate customer-room depth, not a fit-out survey.
export const PICNIC_FRONT_Z=-.10;
export const PICNIC_DEPTH=4;
export const PICNIC_REAR_Z=PICNIC_FRONT_Z-PICNIC_DEPTH;

// Inside face of the unchanged exterior: masonry on both sides of the one
// central double door. Measure the opening, not the visible glass widths.
export const PICNIC_FRONT_WALL_WIDTH=8.38;
export const PICNIC_FRONT_WALL_HEIGHT=3.62;
export const PICNIC_DOOR_WIDTH=1.64;
export const PICNIC_DOOR_HEIGHT=2.72;

export const PICNIC_NEAR_CLIP=.07;
export const PICNIC_WALK_FRONT_Z=-.55;
export const PICNIC_ENTRANCE_DISPLAYS=[
 {id:'front-wall-maps',left:-2.79,right:-1.05,front:-.51,height:1.34,label:'Maps & Lake District Gifts',section:'gifts',rows:[{kind:'souvenir_packaged',count:7},{kind:'books_maps',count:8},{kind:'postcards',count:8}]},
 {id:'front-wall-gifts',left:1.06,right:3.43,front:-.51,height:1.69,label:'Toys, Gifts & Tea Towels',section:'toys',rows:[{kind:'games_and_textiles',count:10},{kind:'souvenir_packaged',count:11},{kind:'soft_toys',count:10},{kind:'postcards',count:11}]},
] as const;

export function picnicFrontWall(){
 const pierWidth=(PICNIC_FRONT_WALL_WIDTH-PICNIC_DOOR_WIDTH)/2;
 const headHeight=PICNIC_FRONT_WALL_HEIGHT-PICNIC_DOOR_HEIGHT;
 return [
  {x:-(PICNIC_DOOR_WIDTH+pierWidth)/2,y:PICNIC_DOOR_HEIGHT/2,width:pierWidth,height:PICNIC_DOOR_HEIGHT},
  {x:(PICNIC_DOOR_WIDTH+pierWidth)/2,y:PICNIC_DOOR_HEIGHT/2,width:pierWidth,height:PICNIC_DOOR_HEIGHT},
  {x:0,y:PICNIC_DOOR_HEIGHT+headHeight/2,width:PICNIC_FRONT_WALL_WIDTH,height:headHeight},
 ];
}


type Span=readonly [number,number];
export type PicnicPlan={sx?:number;tx?:number;sz?:number;tz?:number};
const map=(a:Span,b:Span):Span=>{const scale=(b[1]-b[0])/(a[1]-a[0]);return [scale,b[0]-scale*a[0]];};
const mapZ=(a:Span,b:Span):PicnicPlan=>{const [sz,tz]=map(a,b);return {sz,tz};};
const mapX=(a:Span,b:Span):PicnicPlan=>{const [sx,tx]=map(a,b);return {sx,tx};};
const shell=mapZ([-8.50,PICNIC_FRONT_Z],[PICNIC_REAR_Z,PICNIC_FRONT_Z]);
const rearShift=4.40;
const coffee=mapZ([-5.05,-2.19],[-3.92,-1.72]);
const serviceShift=1.15;

// All depth compression is confined to the shell and linear shelving/worktops.
// Cases, coolers, and coffee appliances keep their original metre scale.
export const PICNIC_PLACEMENTS:Readonly<Record<string,PicnicPlan|null>>={
 'continuous-grey-floor':shell,
 'closed-stock-boundary':shell,
 'inside-side-wall':shell,
 'inside-skirting':shell,
 'wooden-v-ceiling':shell,
 'right-near-entrance':mapZ([-4.38,-.34],[-2.27,-.34]),
 'right-corner-tall-a':{tz:2.08},
 'right-corner-tall-b':null,
 'right-corner-white-slatwall':mapZ([-6.56,-5.42],[-3.93,-3.36]),
 'fridge-double-silver-red':{tz:rearShift},
 'fridge-single-black':{tz:rearShift},
 'rear-treats-and-guides':{...mapX([1.15,4.09],[1.15,3.48]),tz:rearShift},
 'rear-left-accessories':{...mapX([-4.05,-1.32],[-3.23,-1.32]),tz:rearShift},
 'left-rear-section':null,
 'cashier-straight':{tz:.31},
 'left-coffee-worktop':coffee,
 'espresso-stainless-red':{tz:.73},
 'stack-of-paper-cups':{tz:.73},
 'black-grinder':{tz:.72},
 'left-coffee-white-wall-racks':coffee,
 'black-magnet-sunglasses-tower':{tx:2.02,tz:2.99},
 'j9-case':{tz:serviceShift},
};
export const PICNIC_VENDOR={x:-3.09,z:-3.32+serviceShift};
export const PICNIC_COUNTER_AISLE_Z=-3.30+serviceShift;
export const PICNIC_TREATS_ANCHOR={x:2.16,y:1.60,z:-3.43};

type Footprint=readonly [number,number,number,number];
const AUTHORING_FIXED:Readonly<Record<string,Footprint>>={
 'right-near-entrance':[3.65,4.13,-4.38,-.34],
 'right-corner-tall-a':[3.65,4.13,-5.40,-4.40],
 'right-corner-white-slatwall':[3.95,4.13,-6.56,-5.42],
 'fridge-double-silver-red':[-1.20,.14,-8.38,-7.65],
 'fridge-single-black':[.12,1.11,-8.39,-7.65],
 'rear-treats-and-guides':[1.15,4.09,-8.36,-7.83],
 'rear-left-accessories':[-4.05,-1.32,-8.34,-7.86],
 'cashier-straight':[-4.13,-3.05,-2.03,-.59],
 'left-coffee-worktop':[-4.16,-3.40,-5.05,-2.19],
 'black-magnet-sunglasses-tower':[.62,1.08,-5.42,-4.96],
 'j9-case':[-2.73,-2.01,-4.38,-2.72],
};
export function picnicPosition(x:number,z:number,plan:PicnicPlan):readonly [number,number]{
 return [x*(plan.sx??1)+(plan.tx??0),z*(plan.sz??1)+(plan.tz??0)];
}
export const PICNIC_BLOCKERS=Object.fromEntries(Object.entries(AUTHORING_FIXED).map(([key,[a,b,c,d]])=>{
 const plan=PICNIC_PLACEMENTS[key]!;
 const [ax,cz]=picnicPosition(a,c,plan),[bx,dz]=picnicPosition(b,d,plan);
 return [key,[ax,bx,cz,dz] as const];
}));
const blockers:Footprint[]=[...Object.values(PICNIC_BLOCKERS),...PICNIC_ENTRANCE_DISPLAYS.map(d=>[d.left,d.right,d.front,-.18] as const)];
export function picnicWalkable(x:number,z:number){
 return x>-3.94&&x<3.94&&z>PICNIC_REAR_Z+.19&&z<PICNIC_WALK_FRONT_Z&&blockers.every(([a,b,c,d])=>x<a-.19||x>b+.19||z<c-.19||z>d+.19);
}
