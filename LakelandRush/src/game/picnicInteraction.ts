import {smooth} from './leisure';
import {PICNIC_COUNTER_AISLE_Z,picnicWalkable} from './picnicLayout';

export const PICNIC_ENTRY = [0, -.62] as const;
const AISLE_Z = PICNIC_COUNTER_AISLE_Z;
const COUNTER_X = -1.64;
export const PICNIC_TRANSFER_START = 2.18;
export const PICNIC_HANDOFF = 2.61;
export const PICNIC_SERVICE_SECONDS = 2.82;

export function picnicServicePose(t: number) {
  // Two legs in the public aisle, well clear of the freezer, shelves and stockroom.
  const approach = smooth(t / .92);
  const turn = smooth((t - .50) / .83);
  const across = smooth((t - .92) / .57);
  const returnAcross = 0;
  const returnDown = 0;
  const faceDoor = 0;
  const z = PICNIC_ENTRY[1] + (AISLE_Z - PICNIC_ENTRY[1]) * (approach - returnDown);
  const x = PICNIC_ENTRY[0] + COUNTER_X * (across - returnAcross);
  const angle = Math.PI * .5 * (turn + faceDoor);
  const service = smooth((t - 1.53) / .51);
  const transfer = smooth((t - PICNIC_TRANSFER_START) / .43);
  return {
    x, z,
    lookX: x - 1.4 * Math.sin(angle),
    lookY: 1.64 - .23 * turn * (1 - faceDoor),
    lookZ: z - 1.4 * Math.cos(angle),
    serve: service * (1 - smooth((t - 2.62) / .31)),
    transfer, handoff: t >= PICNIC_HANDOFF,
    done: t >= PICNIC_SERVICE_SECONDS,
  };
}

// Indoor orders follow a collision-checked public aisle path, never teleport.
export function picnicApproachPath(x:number,z:number){
 const start={x,z},end={x:COUNTER_X,z:AISLE_Z};
 const clear=(a:{x:number;z:number},b:{x:number;z:number})=>{const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.035));for(let i=0;i<=n;i++)if(!picnicWalkable(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true;};
 for(const path of [[end],[{x:start.x,z:end.z},end],[{x:end.x,z:start.z},end],[{x:0,z:start.z},{x:0,z:end.z},end]]){let previous=start;if(path.every(p=>{const ok=clear(previous,p);previous=p;return ok;}))return path;}
 return null;
}
