import * as THREE from 'three';

// Sections run from bill to tail in local Z. Each gives Z, centre Y, half-width
// and half-height. Adjacent rings share vertices for a continuous lit surface.
export type BodySection = readonly [number, number, number, number];
export function sectionSurface(
  sections: readonly BodySection[],
  sides: number,
  shade?: (z: number, up: number, angle: number) => THREE.Color,
  relief?: (z: number, angle: number) => number,
) {
  const positions: number[] = [], colours: number[] = [], indices: number[] = [], uv: number[] = [];
  sections.forEach(([z, y, width, height], row) => {
    for (let col = 0; col < sides; col++) {
      const angle = 2 * Math.PI * col / sides;
      const up = Math.sin(angle);
      const scale = relief?.(z, angle) ?? 1;
      positions.push(Math.cos(angle) * width * scale, y + up * height * scale, z);
      uv.push(col / sides, row / (sections.length - 1));
      if (shade) shade(z, up, angle).toArray(colours, colours.length);
      if (row === sections.length - 1) continue;
      const a = row * sides + col, b = row * sides + (col + 1) % sides;
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (shade) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
