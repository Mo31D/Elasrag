const BLOCKERS:readonly (readonly [number,number,number,number])[]=[
  [3.65,4.2,-8.35,-.34],[-4.14,-3.65,-7.82,-5.39],
  [-4.13,-3.05,-2.03,-.59],[-4.16,-3.4,-5.05,-2.19],
  [-4.05,4.09,-8.5,-7.65],[-2.73,-2.01,-4.38,-2.72],
  [.62,1.08,-5.42,-4.96],
];
// The customer floor excludes the closed stockroom and every fixed display.
export function picnicWalkable(x:number,z:number){
  return x>-3.94&&x<3.94&&z>-8.3&&z<-.18&&BLOCKERS.every(([a,b,c,d])=>x<a-.19||x>b+.19||z<c-.19||z>d+.19);
}
