import {smooth} from './leisure';
import {PICNIC_COUNTER_AISLE_Z} from './picnicLayout';

export const PICNIC_ENTRY = [0, -.62] as const;
const AISLE_Z = PICNIC_COUNTER_AISLE_Z;
const COUNTER_X = -1.64;
export const PICNIC_HANDOFF = 2.18;
export const PICNIC_SERVICE_SECONDS = 4.35;

export function picnicServicePose(t: number) {
  // Two legs in the public aisle, well clear of the freezer, shelves and stockroom.
  const approach = smooth(t / .92);
  const turn = smooth((t - .50) / .83);
  const across = smooth((t - .92) / .57);
  const returnAcross = smooth((t - 2.85) / .56);
  const returnDown = smooth((t - 3.42) / .84);
  const faceDoor = smooth((t - 2.76) / .92);
  const z = PICNIC_ENTRY[1] + (AISLE_Z - PICNIC_ENTRY[1]) * (approach - returnDown);
  const x = PICNIC_ENTRY[0] + COUNTER_X * (across - returnAcross);
  const angle = Math.PI * .5 * (turn + faceDoor);
  const service = smooth((t - 1.53) / .51);
  const transfer = smooth((t - PICNIC_HANDOFF) / .43);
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
