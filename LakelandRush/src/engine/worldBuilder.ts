import * as THREE from 'three';
import { stockGhyllProfile, BRIDGE_HOUSE_ID } from '../geo/stockGhyll';
import { buildStockGhyll } from './stockGhyll';
import { buildMappedWaterAreas } from './mappedWaterAreas';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {
  BuildingFeature,
  LakeData,
  TerrainGridData,
  WorldChunkData,
} from '../types/game';
import { isPointInLake, pointInRing, sampleTerrainHeight } from '../geo/projection';
import { buildWaterheadShoreDistance, shorelineDistance, WATERHEAD_WATER_BOUNDS } from './waterhead-water';
import {createPicnicShop,waterfrontSeats,type PicnicShop} from './leisure';
import {benchCollisionRuns,type Seat} from '../game/leisure';
import { buildWaterfrontDetails, groundSurface, WATERHEAD_SIDEWALKS } from './waterfront';
import { buildSignage } from './signage';
import {buildGrass} from './grass';
import {triangleGround,buildingGrades,type Ground} from '../geo/surfaceGround';
import { halfWidth as mappedRoadHalfWidth } from '../geo/signagePlan';
import {roadSurface,junctionPoints,unmarkedNearJunction,convexFootprint} from '../geo/roadPresentation';
import { inFacadeArea,planFacade,type FacadePlan } from '../geo/facadePlan';
import { buildFacadeBatch } from './facades';
import { buildCoffeeShop } from './coffeeShop';
import {buildBlackSheepStreetFacade} from './blackSheepStreet';
import {buildLibraryFacade,buildLibraryBusShelters} from './libraryBusStop';
import {LIBRARY_ID,LIBRARY_NEIGHBOURS,KELSICK_CHUNK,KELSICK_CHUNKS,isShelterFootprint,busStopPavements,busStopBay,sheltersForChunk,kelsickZ,busStopKerbs} from '../geo/libraryBusStop';
import {BLACK_SHEEP_BUILDING,LAKE_ROAD_CORNER_BUILDING,BLACK_SHEEP_STREET_CHUNK,lakeRoadPavements,lakeRoadLineSegments,lakeRoadArrow,lakeRoadKerbs,lakeRoadPavingJoints,lakeRoadDrainCentres,usesReferenceStreetBuilding,referenceStreetBuilding} from '../geo/blackSheepStreet';
import {buildPetShop} from './petShop';
import {buildPetJunction} from './petJunction';
import {buildWaterheadCorridor,buildCorridorApartments} from './waterheadCorridor';
import {buildHayesFacade} from './hayesApproach';
import {buildWaterheadInn,WATERHEAD_INN_ID} from './waterheadInn';
import {HAYES_CHUNK,HAYES_ID,HAYES_HOUSE_ID,HAYES_FRONTAGES,hayesReserved} from '../geo/hayesApproach';
import {APARTMENTS_ID,CORRIDOR_CHUNKS,corridorPlan} from '../geo/waterheadCorridor';
import {PET_JUNCTION_CHUNK,PET_JUNCTION_WALL_ID,PET_TREE_POINTS,petJunctionPavement} from '../geo/petJunction';
import {PET_SHOP_ID} from '../geo/petShopPlan';
import {roofFromGeometry,roofFromModel} from './roofCollision';
import {wallCollider,type SolidCollider} from '../game/buildingCollision';
import {isWaterheadShoreWall,shoreWallSection} from '../geo/waterheadShoreWall';
import {lakeRoadWallRuns,WALL_HEIGHT,WALL_WIDTH,waterheadCarParkPavement,waterheadCarParkKerb} from '../geo/lakeRoadWalls';
import { WATERHEAD_COFFEE_ID } from '../geo/coffeeShopPlan';
import { buildSiteDetails } from './siteDetails';
import {buildHillsStation} from './hillsStation';
import {HILLS_CANOPY_ID} from '../geo/hillsStationPlan';
import { buildRomanFort } from './romanFort';
import { ROMAN_FORT_CHUNK } from '../geo/romanFort';
import amblesideSurfaces from '../data/ambleside-surfaces.json';
import amblesideNavigation from '../data/ambleside-navigation.json';
import buildingAssetMetadata from '../data/building-assets.json';
import type { loadBuildingSurfaces, ProceduralTextureSet } from './textures';

export interface WorldMaterials {
  stoneWall: THREE.MeshStandardMaterial;
  whitewashWall: THREE.MeshStandardMaterial;
  hotelStone: THREE.MeshStandardMaterial;
  slateRoof: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  primaryRoad: THREE.MeshStandardMaterial;
  countryLane: THREE.MeshStandardMaterial;
  footpath: THREE.MeshStandardMaterial;
  gravelPath:THREE.MeshStandardMaterial;
  pierTimber: THREE.MeshStandardMaterial;
  weatheredDeck: THREE.MeshStandardMaterial;
  dryStoneWall: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  trunkMat: THREE.MeshStandardMaterial;
  foliageMat: THREE.MeshStandardMaterial;
  waterMat: THREE.MeshStandardMaterial;
  waterUniforms: { uTime: { value: number }; shoreMap: { value: THREE.DataTexture | null } };
  terrainMat: THREE.MeshStandardMaterial;
}

export interface BuiltChunkResult {
  key: string;
  group: THREE.Group;
  seats:Seat[];
  picnic:PicnicShop|null;
  colliders: SolidCollider[];
  roadDecks: Array<{ ax: number; az: number; bx: number; bz: number; ay: number; by: number; halfWidth: number }>;
  pierDecks: Array<{ outline: Array<[number, number]>; y: number }>;
  grindSegments: Array<{ ax: number; az: number; bx: number; bz: number; y: number }>;
  updateSignage: (x: number, z: number, labels: boolean, y?:number) => void;
  surfaceAt:(x:number,z:number)=>number|undefined;
  dispose: () => void;
}

export function createWorldMaterials(
  textures: ProceduralTextureSet,
  surfaces: Awaited<ReturnType<typeof loadBuildingSurfaces>>,
): WorldMaterials {
  const stoneWall = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.slateStoneMap,
    bumpMap: textures.slateStoneBump,
    bumpScale: 0.08,
    roughness: 0.85,
    metalness: 0.05,
    ...(surfaces && { ...surfaces.wall, bumpMap: null, normalScale: new THREE.Vector2(0.75, 0.75) }),
  });

  const whitewashWall = new THREE.MeshStandardMaterial({
    color: 0xf3efe6,
    bumpMap: textures.slateStoneBump,
    bumpScale: 0.03,
    roughness: 0.82,
    metalness: 0.02,
  });

  const hotelStone = new THREE.MeshStandardMaterial({
    color: 0xd6cfc2,
    map: textures.slateStoneMap,
    bumpMap: textures.slateStoneBump,
    bumpScale: 0.05,
    roughness: 0.78,
    metalness: 0.06,
    ...(surfaces && { ...surfaces.wall, bumpMap: null, normalScale: new THREE.Vector2(0.75, 0.75) }),
  });

  const slateRoof = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.slateRoofMap,
    roughness: 0.52,
    metalness: 0.16,
    ...(surfaces && { ...surfaces.roof, roughness: 0.93, metalness: 0 }),
  });

  const windowGlow = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.025,
    roughness: 0.43,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });

  const primaryRoad = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.roadTarmacMap,
    roughness: 0.74,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const countryLane = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map:textures.plainAsphaltMap,
    roughness: 0.88,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const footpath = new THREE.MeshStandardMaterial({
    color: 0xa6a39b,
    map:textures.pavingPathMap,
    roughness: 0.94,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const gravelPath=footpath.clone();gravelPath.map=textures.gravelPathMap;gravelPath.color.set(0x827967);
  const pierTimber = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.timberPlankMap,
    roughness: 0.78,
    metalness: 0.04,
  });
  const weatheredDeck = pierTimber.clone();
  if (surfaces) {
    Object.assign(weatheredDeck, surfaces.deck);
    weatheredDeck.color.set(0xa09a8e);
    weatheredDeck.normalScale.setScalar(.7);
  }

  const dryStoneWall = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    map: textures.slateStoneMap,
    bumpMap: textures.slateStoneBump,
    bumpScale: 0.1,
    roughness: 0.9,
    metalness: 0.02,
  });

  const railSteel = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.85,
  });

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4028,
    roughness: 0.92,
  });

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.02,
  });

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.grassTerrainMap,
    bumpMap:textures.grassTerrainBump,bumpScale:.055,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02,
  });

  // Animated Lake Windermere Water Material using MeshStandardMaterial + onBeforeCompile
  const waterUniforms: WorldMaterials['waterUniforms'] = { uTime: { value: 0 }, shoreMap: { value: null } };
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x315a65,
    roughness: 0.39,
    metalness: 0.02,
    envMapIntensity: .28,
    transparent: false,
    opacity: 1,
  });
  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.uniforms.shoreMap = waterUniforms.shoreMap;
    shader.uniforms.shoreBounds = { value: new THREE.Vector4(...WATERHEAD_WATER_BOUNDS) };
    shader.vertexShader =
      `uniform float uTime;\nvarying vec3 vWorldPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `,
      );
    shader.fragmentShader =
      `uniform float uTime;\nuniform sampler2D shoreMap;\nuniform vec4 shoreBounds;\nvarying vec3 vWorldPos;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float shimmer = sin(vWorldPos.x * 0.14 + vWorldPos.z * 0.09 + uTime * 1.6) *
                        cos(vWorldPos.x * 0.07 - vWorldPos.z * 0.18 - uTime * 1.3);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float grazing = pow(1.0 - clamp(viewDir.y, 0.0, 1.0), 4.0);
        vec3 reflectedSky = mix(vec3(.065,.125,.15),vec3(.19,.29,.34),.5+.5*shimmer);
        vec2 shoreUv = (vWorldPos.xz-shoreBounds.xy)/shoreBounds.zw;
        float inBounds = step(0.0,shoreUv.x)*step(shoreUv.x,1.0)*step(0.0,shoreUv.y)*step(shoreUv.y,1.0);
        float proximity = texture2D(shoreMap,shoreUv).r;
        float shallows = inBounds*(1.0-smoothstep(.0,.50,proximity));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.095,.14,.10),shallows*.50);
        diffuseColor.rgb = mix(diffuseColor.rgb, reflectedSky, grazing * .53);
        diffuseColor.rgb += vec3(0.003, 0.008, 0.010) * shimmer;
        `,
      ).replace(
        '#include <normal_fragment_maps>',
        `
        #include <normal_fragment_maps>
        vec2 wave = vec2(
          cos(vWorldPos.x * 1.24 + vWorldPos.z * 0.67 + uTime * 1.55),
          sin(vWorldPos.z * 1.65 - vWorldPos.x * 1.01 - uTime * 1.1)
        );
        wave += vec2(sin(vWorldPos.z*2.97+uTime*1.96),cos(vWorldPos.x*3.83-uTime*1.6))*.37;
        float waveDetail=1.0-smoothstep(.08,.55,max(length(dFdx(vWorldPos.xz)),length(dFdy(vWorldPos.xz))));
        normal = normalize(normal + mat3(viewMatrix) * vec3(wave.x, 0.0, wave.y) * mix(.014,.048,waveDetail));
        `,
      );
  };

  return {
    stoneWall,
    whitewashWall,
    hotelStone,
    slateRoof,
    windowGlow,
    primaryRoad,
    countryLane,
    footpath,gravelPath,
    pierTimber,
    weatheredDeck,
    dryStoneWall,
    railSteel,
    trunkMat,
    foliageMat,
    waterMat,
    waterUniforms,
    terrainMat,
  };
}

function coordinateAxis(min: number, max: number, segments: number): number[] {
  return Array.from({ length: segments + 1 }, (_, i) => min + (max - min) * i / segments);
}

function insertDetail(coarse: number[], fine: number[]): number[] {
  return [
    ...coarse.filter(value => value < fine[0]),
    ...fine,
    ...coarse.filter(value => value > fine[fine.length - 1]),
  ];
}

function terrainGeometry(terrain: TerrainGridData | null, stream:ReturnType<typeof stockGhyllProfile>,quality=0): THREE.BufferGeometry {
  const coarseX = coordinateAxis(terrain?.minX ?? -3500, terrain?.maxX ?? 5000, quality?100:150);
  const coarseZ = coordinateAxis(terrain?.minZ ?? -3000, terrain?.maxZ ?? 17500, quality?180:260);
  const detail = terrain?.detail;
  const wide=terrain?.wideDetail;
  const wideX=wide?insertDetail(coarseX,coordinateAxis(wide.minX,wide.maxX,Math.ceil((wide.cols-1)/(quality?2:1)))):coarseX;
  const wideZ=wide?insertDetail(coarseZ,coordinateAxis(wide.minZ,wide.maxZ,Math.ceil((wide.rows-1)/(quality?2:1)))):coarseZ;
  const fineX = detail
    ? insertDetail(wideX, coordinateAxis(detail.minX, detail.maxX, Math.ceil((detail.cols - 1)/(quality===2?2:1))))
    : wideX;
  const originalRows = detail
    ? insertDetail(wideZ, coordinateAxis(detail.minZ, detail.maxZ, Math.ceil((detail.rows - 1)/(quality===2?2:1))))
    : wideZ;
  // Keep 4 m DTM rows across the town; refine only the short reach beside Bridge House.
  // The earlier whole-reach 1 m row insertion multiplied the entire terrain width.
  const rows=[...new Set([...originalRows,...stream.rows.filter(z=>Math.abs(z+1744.5)<35&&z%2===0)])].sort((a,b)=>a-b);
  const positions: number[] = [];
  const indices: number[] = [];
  const uv: number[] = [];
  let previousX: number[] = [];
  let previousStart = 0;
  for (const z of rows) {
    const start = positions.length / 3;
    const originalAxis = detail && z >= detail.minZ && z <= detail.maxZ ? fineX : wide && z>=wide.minZ && z<=wide.maxZ ? wideX : coarseX;
    const extra=stream.columns(z).filter(x=>x%2===0);
    const axis=extra.length?[...new Set([...originalAxis,...extra])].sort((a,b)=>a-b):originalAxis;
    for (const x of axis) {
      positions.push(x, 0, z);
      uv.push(x/3,z/3);
    }
    // Stitch adjacent rows by advancing whichever side has the next vertex.
    // The detail boundary shares vertices with the coarse mesh, avoiding cracks.
    let a = 0;
    let b = 0;
    while (previousX.length && (a + 1 < previousX.length || b + 1 < axis.length)) {
      if ((previousX[a + 1] ?? Infinity) <= (axis[b + 1] ?? Infinity)) {
        indices.push(previousStart + a, start + b, previousStart + ++a);
      } else {
        indices.push(previousStart + a, start + b, start + ++b);
      }
    }
    previousX = axis;
    previousStart = start;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

function lakeGeometry(lake: LakeData | null): THREE.ShapeGeometry {
  const shapes = (lake?.outerRings ?? []).map(ring => {
    const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    for (const island of lake?.innerRings ?? []) {
      if (island.length < 3 || !pointInRing(island[0][0], island[0][1], ring)) continue;
      shape.holes.push(new THREE.Path(island.map(([x, z]) => new THREE.Vector2(x, -z))));
    }
    return shape;
  });
  const geometry = new THREE.ShapeGeometry(shapes);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

export function buildTerrainAndWaterMeshes(
  terrain: TerrainGridData | null,
  lake: LakeData | null,
  materials: WorldMaterials,
  quality=0,
): { terrainMesh: THREE.Group; waterMesh: THREE.Mesh; surfaceAt:Ground } {
  const stream=stockGhyllProfile(lake,terrain);
  const geo = terrainGeometry(terrain,stream,quality);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cShore = new THREE.Color(0xb9ae93);
  const cValley = new THREE.Color(0xb8bc96);
  const cHeather = new THREE.Color(0x6e5f3e);
  const cCrag = new THREE.Color(0x666e75);
  const cBed = new THREE.Color(0x1f3640);
  const tmpColor = new THREE.Color();
  const shoreBounds = new THREE.Box2();
  for (const ring of lake?.outerRings ?? []) {
    for (const [x, z] of ring) shoreBounds.expandByPoint(new THREE.Vector2(x, z));
  }

  const shoreNear=shorelineDistance(lake,12);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let h = sampleTerrainHeight(terrain, x, z);
    const inLake = x >= shoreBounds.min.x && x <= shoreBounds.max.x
      && z >= shoreBounds.min.y && z <= shoreBounds.max.y && isPointInLake(lake, x, z);

    if (inLake) {
      // Carve natural lakebed below 0m water surface
      const near=shoreNear(x,z);
      h = near<12 ? THREE.MathUtils.lerp(-.08,-2.8,THREE.MathUtils.smoothstep(near,0,12)) : Math.min(-2.8,h-4);
      tmpColor.copy(cBed);
    } else {
      // Keep dry land subtly above water datum so shoreline is crisp
      h = Math.max(0.45, stream.carved(x,z,h));
      if (h < 3.2) {
        tmpColor.copy(cShore).lerp(cValley, (h - 0.35) / 2.85);
      } else if (h < 75) {
        tmpColor.copy(cValley).lerp(cHeather, Math.max(0, (h - 25) / 50));
      } else if (h < 185) {
        tmpColor.copy(cHeather).lerp(cCrag, (h - 75) / 110);
      } else {
        tmpColor.copy(cCrag);
      }
    }
    if(!inLake){const variation=1+.055*Math.sin(x*.024+z*.009)*Math.cos(z*.019-x*.013)+.025*Math.sin(x*.095+z*.072);tmpColor.multiplyScalar(variation);}
    pos.setY(i, h);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  // Keep the shared vertex attributes and give each index tile a tight culling sphere.
  const terrainMesh = new THREE.Group();
  const tiles = new Map<string, { indices: number[]; box: THREE.Box3 }>();
  const index = geo.index!;
  const corner = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const x = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
    const z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const key = `${Math.floor(x / 960)}:${Math.floor(z / 960)}`;
    const tile = tiles.get(key) ?? { indices: [], box: new THREE.Box3() };
    tile.indices.push(a, b, c);
    for (const vertex of [a, b, c]) {
      tile.box.expandByPoint(corner.fromBufferAttribute(pos, vertex));
    }
    tiles.set(key, tile);
  }
  for (const tile of tiles.values()) {
    const patch = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(geo.attributes)) patch.setAttribute(name, attribute);
    patch.setIndex(tile.indices);
    patch.boundingBox = tile.box;
    patch.boundingSphere = tile.box.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(patch, materials.terrainMat);
    mesh.receiveShadow = true;
    terrainMesh.add(mesh);
  }
  terrainMesh.add(buildStockGhyll(stream));
  const sample=triangleGround(pos,index,8);
  geo.dispose();
  terrainMesh.add(buildMappedWaterAreas(lake,(x,z)=>sample(x,z)??sampleTerrainHeight(terrain,x,z),terrain?.wideDetail));

  materials.waterUniforms.shoreMap.value = buildWaterheadShoreDistance(lake);
  const waterMesh = new THREE.Mesh(lakeGeometry(lake), materials.waterMat);
  waterMesh.receiveShadow = true;

  return { terrainMesh, waterMesh, surfaceAt:(x,z)=>sample(x,z)??sampleTerrainHeight(terrain,x,z) };
}

function resampleRoad(
  points: Array<[number, number]>,
  detail: TerrainGridData['detail'],
  margin: number,
): Array<[number, number]> {
  if (!detail) return points;
  const result: Array<[number, number]> = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const [bx, bz] = points[i];
    const overlaps = Math.min(ax, bx) <= detail.maxX + margin && Math.max(ax, bx) >= detail.minX - margin
      && Math.min(az, bz) <= detail.maxZ + margin && Math.max(az, bz) >= detail.minZ - margin;
    const steps = overlaps ? Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 4)) : 1;
    for (let j = 1; j < steps; j++) {
      result.push([ax + (bx - ax) * j / steps, az + (bz - az) * j / steps]);
    }
    result.push(points[i]);
  }
  return result;
}

function buildPierDeck(points: Array<[number, number]>, y: number): THREE.BufferGeometry | null {
  const first = points[0];
  const last = points.at(-1);
  if (points.length < 4 || !last || first[0] !== last[0] || first[1] !== last[1]) return null;
  const outline = points.slice(0, -1).map(([x, z]) => new THREE.Vector2(x, -z));
  const shape = new THREE.Shape(outline);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, y - 0.24, 0);
  // Use world-space metres for a consistent deck grain scale across pier outlines.
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.28, uv.getY(i) * 0.28);
  return geometry;
}

function buildRoadRibbonGeometry(
  pts: Array<[number, number]>,
  halfWidth: number,
  terrain: TerrainGridData | null,
  yOffset: number,
  followDetail = true,
  deck?: { from: number; to: number; halfWidth: number; segments: BuiltChunkResult['roadDecks'] },
  surfaceGround:Ground=(x,z)=>sampleTerrainHeight(terrain,x,z),
): THREE.BufferGeometry | null {
  if (pts.length < 2) return null;
  if (followDetail) pts = resampleRoad(pts, terrain?.detail, halfWidth);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let totalLen = 0;
  const deckLength = deck ? pts.slice(1).reduce((sum, [x, z], i) =>
    sum + Math.hypot(x - pts[i][0], z - pts[i][1]), 0) : 0;
  let previousDeckY = deck?.from ?? 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    if (i > 0) {
      totalLen += Math.hypot(x - prev[0], z - prev[1]);
    }

    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len;
    const rz = dx / len;

    const lx = x - rx * halfWidth;
    const lz = z - rz * halfWidth;
    const rxp = x + rx * halfWidth;
    const rzp = z + rz * halfWidth;

    let ly = Math.max(0.42, surfaceGround(lx,lz)) + yOffset;
    let ry = Math.max(0.42, surfaceGround(rxp,rzp)) + yOffset;
    if (deck && deckLength > 0) {
      const height = THREE.MathUtils.lerp(deck.from, deck.to, totalLen / deckLength);
      if (i > 0) deck.segments.push({
        ax: prev[0], az: prev[1], bx: x, bz: z, ay: previousDeckY, by: height,
        halfWidth: deck.halfWidth,
      });
      previousDeckY = height;
      ly = ry = height;
    }

    positions.push(lx, ly, lz, rxp, ry, rzp);
    const vCoord = totalLen / (halfWidth * 2.2);
    uvs.push(0, vCoord, 1, vCoord);

    if (i < pts.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createOrientedBox(
  cx: number,
  baseY: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  yaw: number,
): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  g.rotateY(yaw);
  g.translate(cx, baseY, cz);
  return g;
}

/**
 * Generates an extruded/pitched Lakeland building geometry from real OSM footprint points,
 * complete with pitched slate roof and chimney stack.
 */
function buildLakelandBuildingGeometries(
  b: BuildingFeature,
  terrain: TerrainGridData | null,
  ground:Ground=(x,z)=>sampleTerrainHeight(terrain,x,z),
): {
  wallGeo: THREE.BufferGeometry;
  roofGeo: THREE.BufferGeometry;
  windowGeo: THREE.BufferGeometry;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; topY: number };
} | null {
  if (b.pts.length < 3) return null;

  const grades=buildingGrades(b,ground);
  const baseTerrainY = grades.high;
  // Compute oriented bounding dimensions from footprint
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [px, pz] of b.pts) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }

  // Primary edge orientation from longest footprint edge
  let bestLen = 0;
  let yaw = 0;
  for (let i = 0; i < b.pts.length; i++) {
    const a = b.pts[i];
    const next = b.pts[(i + 1) % b.pts.length];
    const dx = next[0] - a[0];
    const dz = next[1] - a[1];
    const l = Math.hypot(dx, dz);
    if (l > bestLen) {
      bestLen = l;
      yaw = Math.atan2(dx, dz);
    }
  }

  // Build shape in local XZ for accurate real-world footprint extrusion
  const shape = new THREE.Shape();
  shape.moveTo(b.pts[0][0], -b.pts[0][1]);
  for (let i = 1; i < b.pts.length; i++) {
    shape.lineTo(b.pts[i][0], -b.pts[i][1]);
  }
  shape.closePath();

  const foundationDepth = Math.max(2.2,baseTerrainY-grades.low+.6);
  const wallH = Math.max(3.4, b.h - 1.6);
  const wallGeo = new THREE.ExtrudeGeometry(shape, {
    depth: wallH + foundationDepth,
    bevelEnabled: false,
  });
  wallGeo.rotateX(-Math.PI / 2);
  wallGeo.translate(b.cx, baseTerrainY - foundationDepth, b.cz);

  // Pitched Slate Roof (4-sided hipped/pyramidal cap + chimney)
  const spanX = Math.max(3.2, Math.min(28, maxX - minX));
  const spanZ = Math.max(3.2, Math.min(28, maxZ - minZ));
  const roofH = b.kind === 'historic' ? 3.2 : 1.95;

  let roofPrism: THREE.BufferGeometry;
  if (!convexFootprint(b.pts)) {
    // Complex/concave footprints: flat cap inside the exact polygon, never span a street.
    roofPrism = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false });
    roofPrism.rotateX(-Math.PI / 2);
    roofPrism.translate(b.cx, baseTerrainY + wallH, b.cz);
  } else {
    // A footprint-bounded hip roof: every eave follows the real footprint.
    const cx=b.pts.reduce((a,p)=>a+p[0],0)/b.pts.length,cz=b.pts.reduce((a,p)=>a+p[1],0)/b.pts.length;
    const y=baseTerrainY+wallH,positions:number[]=[],uvs:number[]=[];
    for(let i=0;i<b.pts.length;i++){
      let a=b.pts[i],c=b.pts[(i+1)%b.pts.length];
      if((c[1]-a[1])*(cx-a[0])-(c[0]-a[0])*(cz-a[1])<0)[a,c]=[c,a];
      for(const [x,z,h] of [[a[0],a[1],y],[c[0],c[1],y],[cx,cz,y+roofH]]){positions.push(b.cx+x,h,b.cz+z);uvs.push(x/3,z/3);}
    }
    roofPrism=new THREE.BufferGeometry();roofPrism.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));roofPrism.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));roofPrism.computeVertexNormals();
  }

  const chimney = new THREE.BoxGeometry(0.68, 1.35, 0.68);
  chimney.translate(
    b.cx + Math.cos(yaw) * (spanX * 0.22),
    baseTerrainY + wallH + roofH * 0.65,
    b.cz - Math.sin(yaw) * (spanX * 0.22),
  );

  // Sparse generic glazing follows the footprint, without changing authored facades.
  const wp:number[]=[],wu:number[]=[];
  let area=0;for(let i=0;i<b.pts.length;i++){const a=b.pts[i],q=b.pts[(i+1)%b.pts.length];area+=a[0]*q[1]-q[0]*a[1];}
  const floors=Math.max(1,Math.min(4,Math.floor(wallH/2.8)));
  for(let i=0;i<b.pts.length&&wp.length<48*18;i++){
    const a=b.pts[i],q=b.pts[(i+1)%b.pts.length],dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz);
    if(len<2.2)continue;
    const ux=dx/len,uz=dz/len,sign=area>=0?1:-1,nx=uz*sign,nz=-ux*sign;
    const bays=Math.min(6,Math.max(1,Math.floor(len/3.1))),width=Math.min(.92,len/bays*.42);
    for(let k=0;k<bays&&wp.length<48*18;k++)for(let f=0;f<floors&&wp.length<48*18;f++){
      const d=(k+.5)*len/bays,x=b.cx+a[0]+ux*d+nx*.035,z=b.cz+a[1]+uz*d+nz*.035,y=baseTerrainY+(f+.55)*wallH/floors;
      const l=[x-ux*width/2,y-.48,z-uz*width/2],r=[x+ux*width/2,y-.48,z+uz*width/2],lt=[l[0],y+.48,l[2]],rt=[r[0],y+.48,r[2]];
      const verts=area>=0?[l,r,lt,r,rt,lt]:[r,l,rt,l,lt,rt];
      for(const v of verts)wp.push(...v);wu.push(0,0,1,0,0,1,1,0,1,1,0,1);
    }
  }
  const winBand=new THREE.BufferGeometry();
  winBand.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));
  winBand.setAttribute('uv',new THREE.Float32BufferAttribute(wu,2));winBand.computeVertexNormals();

  const roofCap = roofPrism.index ? roofPrism.toNonIndexed() : roofPrism;
  const chimneyFaces = chimney.toNonIndexed();
  const roofMerged = mergeGeometries([roofCap, chimneyFaces], false)!;
  if (roofCap !== roofPrism) roofCap.dispose();
  chimneyFaces.dispose();
  roofPrism.dispose();
  chimney.dispose();

  const toNonIdx = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);

  return {
    wallGeo: toNonIdx(wallGeo),
    roofGeo: toNonIdx(roofMerged),
    windowGeo: toNonIdx(winBand),
    bounds: {
      minX: b.cx + minX,
      maxX: b.cx + maxX,
      minZ: b.cz + minZ,
      maxZ: b.cz + maxZ,
      topY: baseTerrainY + wallH,
    },
  };
}

/**
 * Builds a single 500m x 500m spatial chunk with batched building geometries,
 * road ribbons, dry-stone walls, piers, and instanced Lakeland trees.
 */
export function buildChunkGroup(
  chunk: WorldChunkData,
  terrain: TerrainGridData | null,
  lake: LakeData | null,
  materials: WorldMaterials,
  buildingAssets: ReadonlyMap<number, THREE.Object3D>,
  surfaceGround:Ground=(x,z)=>sampleTerrainHeight(terrain,x,z),
  quality=0,
): BuiltChunkResult {
  const group = new THREE.Group();
  const isWaterhead = chunk.key === '0_-1' && Boolean(terrain?.detail);
  const waterfront = isWaterhead ? buildWaterfrontDetails(
    (x, z) => Math.max(.45, surfaceGround(x,z)), (x, z) => isPointInLake(lake, x, z),materials.countryLane.map,
  ) : null;
  if (waterfront) group.add(waterfront.group);
  const seats=waterfront?waterfrontSeats((x,z)=>Math.max(.45,surfaceGround(x,z))):[];
  let picnic:PicnicShop|null=null;
  const localStream=chunk.key==='0_-4'||chunk.key==='-1_-4'||chunk.key==='1_-4'?stockGhyllProfile(lake,terrain):null;
  const grass=buildGrass(chunk,surfaceGround,(x,z)=>isPointInLake(lake,x,z)||(localStream?.nearest(x,z)?.distance??Infinity)<2.5);group.add(grass.group);
  const disposables: THREE.BufferGeometry[] = [];
  const colliders: BuiltChunkResult['colliders'] = [];
  const grindSegments: BuiltChunkResult['grindSegments'] = [];

  const stoneWalls: THREE.BufferGeometry[] = [];
  const whiteWalls: THREE.BufferGeometry[] = [];
  const hotelWalls: THREE.BufferGeometry[] = [];
  const roofs: THREE.BufferGeometry[] = [];
  const windows: THREE.BufferGeometry[] = [];
  const facadePlans = new Map<number,FacadePlan>();
  const customBuildings:Array<{group:THREE.Group;dispose:()=>void}>=[];
  const customIds=new Set<number>();
  const streetWalls:THREE.BufferGeometry[]=[];
  const corridorWhiteWalls:THREE.BufferGeometry[]=[];
  const authoredCorridor=CORRIDOR_CHUNKS.includes(chunk.key)?corridorPlan(chunk):null;
  const streetMaterials:THREE.Material[]=[];
  const surfaceSamplers:Array<(x:number,z:number)=>number|undefined>=[];

  for (const b of chunk.buildings) {
    if(isShelterFootprint(b.id))continue; // replaced by open glazed shelters, not solid cottages
    const street=chunk.key===BLACK_SHEEP_STREET_CHUNK&&usesReferenceStreetBuilding(b.id);
    // Reference-authored streets replace legacy GLB assets instead of layering over them.
    const library=chunk.key===KELSICK_CHUNK&&(b.id===LIBRARY_ID||LIBRARY_NEIGHBOURS.some(id=>id===b.id));
    const apartments=chunk.key==='0_-1'&&b.id===APARTMENTS_ID;
    const hayes=chunk.key===HAYES_CHUNK&&(b.id===HAYES_ID||HAYES_FRONTAGES.includes(b.id));
    const inn=chunk.key==='0_-1'&&b.id===WATERHEAD_INN_ID;
    if(chunk.key==='0_-3'&&b.id===HILLS_CANOPY_ID){const station=buildHillsStation(surfaceGround);group.add(station.group);customBuildings.push(station);customIds.add(b.id);colliders.push(...station.colliders);continue;}
    const asset = street||library||apartments||hayes||inn?undefined:buildingAssets.get(b.id);
    const visualBuilding=street?referenceStreetBuilding(b):apartments?{...b,h:Math.max(b.h,10.0),levels:3}:b;
    const built = buildLakelandBuildingGeometries(visualBuilding, terrain, asset ? ()=>sampleTerrainHeight(terrain,b.cx,b.cz) : surfaceGround);
    if (!built) continue;
    const hotel=inn?buildWaterheadInn(b,surfaceGround,materials.stoneWall,materials.slateRoof):null;
    if(hotel){group.add(hotel.group);surfaceSamplers.push(hotel.surfaceAt);customBuildings.push(hotel);customIds.add(b.id);colliders.push(...hotel.colliders);const roofAt=roofFromModel(hotel.group);colliders.push({...built.bounds,topY:new THREE.Box3().setFromObject(hotel.group).max.y,roofAt,isRoof:true,outline:b.pts.map(([x,z])=>[x+b.cx,z+b.cz])});built.wallGeo.dispose();built.roofGeo.dispose();built.windowGeo.dispose();continue;}
    const coffee=chunk.key==='0_-1'?(b.id===WATERHEAD_COFFEE_ID?buildCoffeeShop(b,surfaceGround,built.bounds.topY,materials.stoneWall,materials.slateRoof):b.id===PET_SHOP_ID?buildPetShop(b,chunk,surfaceGround,materials.stoneWall,materials.slateRoof):null):null;
    const localFrontage=street?buildBlackSheepStreetFacade(visualBuilding,surfaceGround,built.bounds.topY,materials.stoneWall,materials.slateRoof):library?buildLibraryFacade(visualBuilding,surfaceGround,built.bounds.topY,materials.slateRoof):apartments?buildCorridorApartments(visualBuilding,surfaceGround,built.bounds.topY):hayes?buildHayesFacade(visualBuilding,surfaceGround,built.bounds.topY):null;
    if(localFrontage){group.add(localFrontage.group);customBuildings.push(localFrontage);customIds.add(b.id);}
    let roofAt:SolidCollider['roofAt'];
    if(coffee){
      group.add(coffee.group);customBuildings.push(coffee);customIds.add(b.id);roofAt=roofFromModel(coffee.group);
      built.wallGeo.dispose();built.roofGeo.dispose();built.windowGeo.dispose();
    } else if (asset) {
      const model = asset.clone();
      const authoredGround = buildingAssetMetadata.find(entry => entry.buildingId === b.id)?.groundElevationM;
      const ground = authoredGround == null ? sampleTerrainHeight(terrain, b.cx, b.cz)
        : authoredGround - (terrain?.lakeDatumM ?? 39);
      model.position.set(b.cx, Math.max(.45, b.id===BRIDGE_HOUSE_ID&&localStream?.points.length?localStream.bridgeBase():ground), b.cz);
      model.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      group.add(model);
      if(b.id===256765270){picnic=createPicnicShop(model,b,model.position.y);group.add(picnic.group);seats.push(...picnic.seats);}
      roofAt=roofFromModel(model);
      built.wallGeo.dispose();
      built.roofGeo.dispose();
      built.windowGeo.dispose();
    } else if(localFrontage){
      (apartments||b.id===HAYES_ID||b.id===HAYES_HOUSE_ID?corridorWhiteWalls:streetWalls).push(built.wallGeo);
    } else if (b.kind === 'shop' || b.kind === 'hotel') {
      hotelWalls.push(built.wallGeo);
    } else if (b.zone === 'hawkshead' || b.zone === 'far_sawrey' || b.zone === 'near_sawrey') {
      whiteWalls.push(built.wallGeo);
    } else {
      stoneWalls.push(built.wallGeo);
    }
    if (!asset && !coffee) {
      roofAt=roofFromGeometry(built.roofGeo);
      if(hayes&&localFrontage&&b.id===HAYES_ID){const original=roofAt,extra=roofFromModel(localFrontage.group);roofAt=(x,z)=>{const y=Math.max(original?.(x,z)??-Infinity,extra?.(x,z)??-Infinity);return Number.isFinite(y)?y:undefined;};}
      roofs.push(built.roofGeo);
      const ground=Math.max(.45,surfaceGround(b.cx,b.cz));
      const plan=!localFrontage&&inFacadeArea(b)?planFacade(b,chunk.roads,ground,built.bounds.topY-ground,chunk.buildings,undefined,surfaceGround):null;
      if(localFrontage)built.windowGeo.dispose();
      else if(plan){facadePlans.set(b.id,plan);built.windowGeo.dispose();}
      else windows.push(built.windowGeo);
    }
    if (b.id !== 658735202 || !asset) colliders.push({ ...built.bounds, ...(b.id===BRIDGE_HOUSE_ID&&asset&&localStream?.points.length?{topY:localStream.bridgeBase()+6.26}:{}), ...(coffee&&b.id===PET_SHOP_ID?{topY:new THREE.Box3().setFromObject(coffee.group).max.y}:{}), roofAt, isRoof:true, outline: b.pts.map(([x, z]) => [x + b.cx, z + b.cz]) });
  }

  // Seats are physical furniture during free movement; the scripted sit animation
  // enters the seat deliberately without running the normal locomotion sweep.
  for(const seat of seats)for(const run of benchCollisionRuns(seat))colliders.push(wallCollider(run.a,run.b,run.width,run.top,run.top));

  if (chunk.key === '0_-4') {
    const cross = amblesideNavigation.stops.find(stop => stop.id === 'market');
    const prototype = buildingAssets.get(423190096);
    if (cross && prototype) {
      const [x, z] = cross.point;
      const model = prototype.clone();
      model.position.set(x, sampleTerrainHeight(terrain, x, z) + .12, z);
      group.add(model);
    }
  }

  const addBatch = (geos: THREE.BufferGeometry[], mat: THREE.Material, castShadow: boolean, walkable=false) => {
    if (geos.length === 0) return;
    const normalized = geos.map((orig) => {
      const g = orig.index ? orig.toNonIndexed() : orig;
      if (g !== orig) orig.dispose();
      if (!g.attributes.uv) {
        const count = g.attributes.position.count;
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      return g;
    });
    const merged = mergeGeometries(normalized, false);
    normalized.forEach((g) => g.dispose());
    if (!merged) return;
    disposables.push(merged);
    if(walkable)surfaceSamplers.push(triangleGround(merged.attributes.position,merged.index));
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  addBatch(stoneWalls, materials.stoneWall, true);
  if(streetWalls.length){const mat=materials.stoneWall.clone();mat.color.set(0x9a9183);streetMaterials.push(mat);addBatch(streetWalls,mat,true);}
  addBatch(whiteWalls, materials.whitewashWall, true);
  addBatch(corridorWhiteWalls, materials.whitewashWall, true);
  addBatch(hotelWalls, materials.hotelStone, true);
  addBatch(roofs, materials.slateRoof, true);
  addBatch(windows, materials.windowGlow, false);

  // Roads & Footpaths
  const primaryGeos: THREE.BufferGeometry[] = [];
  const laneGeos: THREE.BufferGeometry[] = [];
  const pathGeos: THREE.BufferGeometry[] = [];
  const gravelGeos:THREE.BufferGeometry[]=[];
  const railGeos: THREE.BufferGeometry[] = [];

  const roadDecks: BuiltChunkResult['roadDecks'] = [];
  for (const r of chunk.roads) {
    if (r.kind === 'ferry' || (isWaterhead && WATERHEAD_SIDEWALKS.has(r.id))) continue;
    const arterial = r.kind === 'primary' || r.kind === 'secondary';
    const lane = r.kind === 'lane';
    const rail = r.kind === 'railway';
    const halfWidth = mappedRoadHalfWidth(r);
    const offset = arterial ? .12 : lane ? .09 : rail ? .14 : r.sidewalk ? .145 : .06;
    const start = r.pts[0];
    const end = r.pts.at(-1);
    const deck = r.bridge && !rail && start && end ? {
      from: Math.max(.45, sampleTerrainHeight(terrain, ...start)) + offset,
      to: Math.max(.45, sampleTerrainHeight(terrain, ...end)) + offset,
      halfWidth,
      segments: roadDecks,
    } : undefined;
    // Densify to keep road meshes close to rendered terrain and stop paint near junctions.
    const pts:Array<[number,number]>=[];
    for(let i=0;i<r.pts.length;i++){
      const b=r.pts[i],a=r.pts[i-1];if(!a){pts.push(b);continue;}
      const count=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));
      for(let j=1;j<=count;j++)pts.push([a[0]+(b[0]-a[0])*j/count,a[1]+(b[1]-a[1])*j/count]);
    }
    const geometry=buildRoadRibbonGeometry(pts,halfWidth,terrain,offset,false,deck,surfaceGround);
    if(geometry){
      const style=roadSurface(r);
      if(style==='marked'){
        const junctions=junctionPoints(r,chunk.roads),paint:number[]=[],plain:number[]=[];
        const index=geometry.index!;
        for(let i=0;i+1<pts.length;i++){
          const target=unmarkedNearJunction(pts[i],pts[i+1],junctions,halfWidth+2.5)?plain:paint;
          for(let j=0;j<6;j++)target.push(index.getX(i*6+j));
        }
        for(const [indices,batch] of [[paint,primaryGeos],[plain,laneGeos]] as const){
          if(!indices.length)continue;
          const g=geometry.clone();g.setIndex(indices);batch.push(g);
        }
        geometry.dispose();
      }else (style==='asphalt'?laneGeos:style==='paving'?pathGeos:style==='gravel'?gravelGeos:railGeos).push(geometry);
    }
    if (rail) {
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [ax, az] = r.pts[i];
        const [bx, bz] = r.pts[i + 1];
        const y = Math.max(0.5, sampleTerrainHeight(terrain, ax, az)) + 0.35;
        grindSegments.push({ ax, az, bx, bz, y });
      }
    }
  }

  const siteSurfaces = amblesideSurfaces[chunk.key as keyof typeof amblesideSurfaces] ?? [];
  for (const site of siteSurfaces) {
    if(site.id===658735201){const concrete=new THREE.MeshStandardMaterial({color:0x99968d,roughness:.94});streetMaterials.push(concrete);addBatch([groundSurface(site.points,surfaceGround,.071,true)],concrete,false,true);}
    else laneGeos.push(groundSurface(site.points, surfaceGround, .065, true));
  }

  addBatch(primaryGeos, materials.primaryRoad, false,true);
  addBatch(laneGeos, materials.countryLane, false,true);
  addBatch(pathGeos, materials.footpath, false,true);
  if(chunk.key==='0_-1'){
    const pavement=materials.footpath.clone();pavement.color.set(0xa29e94);streetMaterials.push(pavement);
    const kerb=new THREE.MeshStandardMaterial({color:0xa9a79d,roughness:.95,side:THREE.DoubleSide});streetMaterials.push(kerb);
    addBatch(waterheadCarParkPavement().map(p=>groundSurface(p,surfaceGround,.205,true)),pavement,false,true);
    addBatch(waterheadCarParkKerb().map(p=>groundSurface(p,surfaceGround,.218,true)),kerb,false,true);
  }
  if(chunk.key===BLACK_SHEEP_STREET_CHUNK){
    const pavement=materials.footpath.clone();pavement.color.set(0x99958e);streetMaterials.push(pavement);
    const yellow=new THREE.MeshStandardMaterial({color:0xd9b94c,roughness:.88,side:THREE.DoubleSide});streetMaterials.push(yellow);
    addBatch(lakeRoadPavements().map(p=>groundSurface(p,surfaceGround,.205,true)),pavement,false,true);
    addBatch(lakeRoadLineSegments().map(p=>groundSurface(p,surfaceGround,.139,true)),yellow,false);
    const arrow=new THREE.MeshStandardMaterial({color:0xddd8c8,roughness:.93,side:THREE.DoubleSide});streetMaterials.push(arrow);
    addBatch([groundSurface(lakeRoadArrow(),surfaceGround,.142,true)],arrow,false);
    const kerb=new THREE.MeshStandardMaterial({color:0xaaa69b,roughness:.96,side:THREE.DoubleSide});
    const joint=new THREE.MeshStandardMaterial({color:0x66645f,roughness:1,side:THREE.DoubleSide});
    const drain=new THREE.MeshStandardMaterial({color:0x353737,roughness:.83,metalness:.22,side:THREE.DoubleSide});
    const grate=new THREE.MeshStandardMaterial({color:0x101415,roughness:.85,side:THREE.DoubleSide});
    streetMaterials.push(kerb,joint,drain,grate);
    const kerbs=lakeRoadKerbs();
    addBatch(kerbs.map(p=>groundSurface(p,surfaceGround,.215,true)),kerb,false,true);
    const faces:THREE.BufferGeometry[]=[];
    for(const p of kerbs){
      // Visible raised stone lip on the carriageway side.
      const a=p[0],b=p[1],q=p[2],d=p[3];
      const edge=(a:number[],b:number[])=>{const g=new THREE.BufferGeometry(),ay=Math.max(.42,surfaceGround(a[0],a[1])),by=Math.max(.42,surfaceGround(b[0],b[1]));
      g.setAttribute('position',new THREE.Float32BufferAttribute([a[0],ay+.12,a[1],b[0],by+.12,b[1],b[0],by+.215,b[1],a[0],ay+.12,a[1],b[0],by+.215,b[1],a[0],ay+.215,a[1]],3));g.computeVertexNormals();faces.push(g);};
      edge(a,b);edge(q,d);
    }
    addBatch(faces,kerb,false);
    addBatch(lakeRoadPavingJoints().map(p=>groundSurface(p,surfaceGround,.208,false)),joint,false);
    const drainFrames:THREE.BufferGeometry[]=[],drainSlots:THREE.BufferGeometry[]=[];
    for(const [x,z] of lakeRoadDrainCentres()){
      drainFrames.push(groundSurface([[x-.16,z-.26],[x+.16,z-.26],[x+.16,z+.26],[x-.16,z+.26]],surfaceGround,.151,false));
      for(let i=0;i<7;i++){const q=z-.20+i*.065;drainSlots.push(groundSurface([[x-.125,q],[x+.125,q],[x+.125,q+.028],[x-.125,q+.028]],surfaceGround,.155,false));}
    }
    addBatch(drainFrames,drain,false);addBatch(drainSlots,grate,false);
    // Green Lakeland fingerpost on the corner pavement. Board text is an
    // approximate local orientation aid; the photo lettering is illegible.
    const signX=67.6,signZ=-1390.9,signY=Math.max(.45,surfaceGround(signX,signZ))+.205;
    const signRoot=new THREE.Group();signRoot.name='Lake Road corner fingerpost';signRoot.position.set(signX,signY,signZ);group.add(signRoot);
    const green=new THREE.MeshStandardMaterial({color:0x355c49,roughness:.77,metalness:.18});streetMaterials.push(green);
    const addSign=(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,yaw=0)=>{disposables.push(geo);const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.rotation.y=yaw;mesh.castShadow=true;signRoot.add(mesh);return mesh;};
    addSign(new THREE.CylinderGeometry(.055,.075,2.85,10),green,0,1.425,0);
    addSign(new THREE.CylinderGeometry(.11,.14,.23,10),green,0,.115,0);
    addSign(new THREE.SphereGeometry(.082,10,7),green,0,2.91,0);
    for(const [i,yaw] of [0,Math.PI/2,Math.PI,-Math.PI/2].entries()){
      const arm=new THREE.Group();arm.position.y=2.15+i*.18;arm.rotation.y=yaw;signRoot.add(arm);
      const board=new THREE.Shape();board.moveTo(.05,-.075);board.lineTo(.65,-.075);board.lineTo(.80,0);board.lineTo(.65,.075);board.lineTo(.05,.075);board.closePath();
      const geo=new THREE.ExtrudeGeometry(board,{depth:.035,bevelEnabled:false});disposables.push(geo);arm.add(new THREE.Mesh(geo,green));
      const line=new THREE.BoxGeometry(.55,.009,.008);disposables.push(line);const trim=new THREE.Mesh(line,kerb);trim.position.set(.36,.045,.039);arm.add(trim);
    }
  }
  addBatch(gravelGeos,materials.gravelPath,false,true);
  addBatch(railGeos, materials.railSteel, false);

  // Dry-stone walls (also grindable!)
  const wallGeos: THREE.BufferGeometry[] = [];
  for (const w of chunk.walls) {
    if(chunk.key===PET_JUNCTION_CHUNK&&w.id===PET_JUNCTION_WALL_ID)continue;
    for (let i = 0; i < w.pts.length - 1; i++) {
      const [ax, az] = w.pts[i];
      const [bx, bz] = w.pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if(len<.04)continue;
      const count=Math.max(1,Math.ceil(len/.95)),yaw=Math.atan2(bx-ax,bz-az);
      const low=chunk.key==='0_-2'&&(w.id===1395711510||w.id===1395711512);
      const h=low?.48:.95,width=.48;
      for(let k=0;k<count;k++){
       const t=k/count,u=(k+1)/count,a:[number,number]=[ax+(bx-ax)*t,az+(bz-az)*t],b:[number,number]=[ax+(bx-ax)*u,az+(bz-az)*u];
       const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
       if(isPointInLake(lake,mx,mz))continue;
       if(chunk.key==='0_-1'&&isWaterheadShoreWall(w.id)){
        const A=shoreWallSection(a[0],a[1],surfaceGround),B=shoreWallSection(b[0],b[1],surfaceGround);
        const geo=new THREE.BoxGeometry(width,1,Math.hypot(b[0]-a[0],b[1]-a[1])+.01);
        const pos=geo.attributes.position;
        for(let v=0;v<pos.count;v++){
         const t=pos.getZ(v)>0?1:0,section=t?B:A,yy=pos.getY(v)>0?section.top:section.base;
         pos.setXYZ(v,pos.getX(v),yy,pos.getZ(v));
        }
        geo.rotateY(yaw);geo.translate(mx,0,mz);geo.computeVertexNormals();
        const expanded=geo.toNonIndexed();geo.dispose();wallGeos.push(expanded);
        colliders.push(wallCollider(a,b,width,A.top,B.top));
        // A retaining lip is not a waist-high parkour/grind rail.
       }else{
        const y=Math.max(.45,surfaceGround(mx,mz)),top=y+h;
        wallGeos.push(createOrientedBox(mx,y+(h-.18)/2,mz,width,h+.18,len/count+.01,yaw).toNonIndexed());
        colliders.push(wallCollider(a,b,width,top,top));
        grindSegments.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],y:top});
       }
      }
    }
  }
  // Low tapered Lakeland stone walls, terrain-following and solid to players.
  // Original mapped walls above are unchanged; these are user-requested infill.
  const newWallGeos:THREE.BufferGeometry[]=[];
  for(const {a,b} of lakeRoadWallRuns(chunk,(x,z)=>isPointInLake(lake,x,z))){
    const [ax,az]=a,[bx,bz]=b,len=Math.hypot(bx-ax,bz-az);if(len<.05)continue;
    const nx=-(bz-az)/len,nz=(bx-ax)/len;
    const ay=Math.max(.45,surfaceGround(ax,az)),by=Math.max(.45,surfaceGround(bx,bz));
    const top=WALL_HEIGHT;
    const outline=([ [ax+nx*WALL_WIDTH/2,az+nz*WALL_WIDTH/2],[bx+nx*WALL_WIDTH/2,bz+nz*WALL_WIDTH/2],[bx-nx*WALL_WIDTH/2,bz-nz*WALL_WIDTH/2],[ax-nx*WALL_WIDTH/2,az-nz*WALL_WIDTH/2] ] as [number,number][]);
    const positions:number[]=[],uv:number[]=[];
    const ring=(w:number,h:number)=>[[ax+nx*w/2,ay+h,az+nz*w/2],[bx+nx*w/2,by+h,bz+nz*w/2],[bx-nx*w/2,by+h,bz-nz*w/2],[ax-nx*w/2,ay+h,az-nz*w/2]];
    const quad=(a:number[],b:number[],c:number[],d:number[],u:number,v:number)=>{positions.push(...a,...b,...c,...a,...c,...d);uv.push(0,0,u,0,u,v,0,0,u,v,0,v);};
    const levels=[ring(WALL_WIDTH,-.12),ring(WALL_WIDTH*.91,.47),ring(WALL_WIDTH*.70,.87),ring(WALL_WIDTH*.80,top)];
    for(let j=1;j<levels.length;j++)for(let i=0;i<4;i++){const k=(i+1)%4;quad(levels[j-1][i],levels[j-1][k],levels[j][k],levels[j][i],(i%2===0?len:WALL_WIDTH)/1.2,.5);}
    const cap=levels[levels.length-1];quad(cap[3],cap[2],cap[1],cap[0],len/1.2,WALL_WIDTH/1.2);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();newWallGeos.push(g);
    colliders.push({minX:Math.min(...outline.map(p=>p[0])),maxX:Math.max(...outline.map(p=>p[0])),minZ:Math.min(...outline.map(p=>p[1])),maxZ:Math.max(...outline.map(p=>p[1])),topY:Math.max(ay,by)+top,isRoof:true,outline,roofAt:(x,z)=>{const t=THREE.MathUtils.clamp(((x-ax)*(bx-ax)+(z-az)*(bz-az))/(len*len),0,1);return ay+(by-ay)*t+top;}});
  }
  if(newWallGeos.length){const stone=materials.dryStoneWall.clone();stone.side=THREE.DoubleSide;streetMaterials.push(stone);addBatch(newWallGeos,stone,true);}
  addBatch(wallGeos, materials.dryStoneWall, true);
  if(chunk.key===PET_JUNCTION_CHUNK){
    const junction=buildPetJunction(surfaceGround,materials.dryStoneWall);group.add(junction.group);customBuildings.push(junction);colliders.push(...junction.colliders);
    const pavement=materials.footpath.clone();pavement.color.set(0x96958b);streetMaterials.push(pavement);
    addBatch(petJunctionPavement().map(p=>groundSurface(p,surfaceGround,.206,true)),pavement,false,true);
  }

  // Wooden Piers & Jetties (crisp 2.5m-wide jetties with timber support pilings)
  const pierGeos: THREE.BufferGeometry[] = [];
  const pierDecks: BuiltChunkResult['pierDecks'] = [];
  for (const p of chunk.piers) {
    const detail = terrain?.detail;
    const surveyed = detail && p.pts.some(([x, z]) =>
      x > detail.minX && x < detail.maxX && z > detail.minZ && z < detail.maxZ);
    // The deck elevation is a game approximation independent of unsurveyed lakebed heights.
    const deckHeight = 1.32;
    const deck = surveyed ? buildPierDeck(p.pts, deckHeight) : null;
    if (deck) pierDecks.push({ outline: p.pts, y: deckHeight });
    const geometry = deck ?? buildRoadRibbonGeometry(p.pts, 1.25, terrain, 0.55, false);
    if (geometry) pierGeos.push(geometry);
    for (let i = 0; i < p.pts.length; i++) {
      const [px, pz] = p.pts[i];
      const py = deck ? deckHeight : Math.max(0.45, sampleTerrainHeight(terrain, px, pz)) + 0.55;
      pierGeos.push(createOrientedBox(px, py - 2.0, pz, 0.22, 2.05, 0.22, 0).toNonIndexed());
      if (i < p.pts.length - 1) {
        grindSegments.push({
          ax: px,
          az: pz,
          bx: p.pts[i + 1][0],
          bz: p.pts[i + 1][1],
          y: py + 0.15,
        });
      }
    }
  }
  addBatch(pierGeos, isWaterhead ? materials.weatheredDeck : materials.pierTimber, true);

  // Fast squared-distance exclusion check so trees NEVER spawn on roads, paths, piers, or buildings
  const distSqToSeg = (
    px: number,
    pz: number,
    ax: number,
    az: number,
    bx: number,
    bz: number,
  ): number => {
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 1e-6) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
    const projX = ax + t * dx;
    const projZ = az + t * dz;
    return (px - projX) * (px - projX) + (pz - projZ) * (pz - projZ);
  };

  if(authoredCorridor){
    const details=buildWaterheadCorridor(chunk,surfaceGround,materials.dryStoneWall);group.add(details.group);customBuildings.push(details);colliders.push(...details.colliders);
    const pavement=materials.footpath.clone();pavement.color.set(0x95948a);streetMaterials.push(pavement);
    addBatch(authoredCorridor.paving.map(p=>groundSurface(p,surfaceGround,.205,true)),pavement,false,true);
  }
  const isBlockedForTree = (tx: number, tz: number): boolean => {
    if(chunk.key===HAYES_CHUNK&&hayesReserved(tx,tz)&&authoredCorridor?.shoulders.some(p=>pointInRing(tx,tz,p)))return true;
    if(authoredCorridor?.plants.some(t=>Math.hypot(tx-t.x,tz-t.z)<t.size+1.1)||authoredCorridor?.shelters.some(s=>Math.hypot(tx-s.x,tz-s.z)<3.0)||authoredCorridor?.parked.some(s=>Math.hypot(tx-s.x,tz-s.z)<3.8))return true;
    if(chunk.key===PET_JUNCTION_CHUNK&&PET_TREE_POINTS.some(t=>Math.hypot(tx-t.x,tz-t.z)<t.spread+1.8))return true;
    for (const c of colliders) {
      if (tx >= c.minX - 2.6 && tx <= c.maxX + 2.6 && tz >= c.minZ - 2.6 && tz <= c.maxZ + 2.6) {
        return true;
      }
    }
    for (const r of chunk.roads) {
      const halfW =
        r.kind === 'primary'
          ? 4.4
          : r.kind === 'secondary'
            ? 3.4
            : r.kind === 'lane'
              ? 2.6
              : 1.8;
      const clearSq = (halfW + 3.4) * (halfW + 3.4);
      for (let i = 0; i < r.pts.length - 1; i++) {
        if (distSqToSeg(tx, tz, r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1]) < clearSq) {
          return true;
        }
      }
    }
    for (const p of chunk.piers) {
      const clearSq = 18;
      for (let i = 0; i < p.pts.length - 1; i++) {
        if (distSqToSeg(tx, tz, p.pts[i][0], p.pts[i][1], p.pts[i + 1][0], p.pts[i + 1][1]) < clearSq) {
          return true;
        }
      }
    }
    return false;
  };

  // Instanced Lakeland Woodland Trees (conifers + broadleaf oaks)
  const conifers: Array<{ x: number; y: number; z: number; s: number; tint: number }> = [];
  const broadleafs: Array<{ x: number; y: number; z: number; s: number; tint: number }> = [];
  let seed = ((chunk.cx * 92821) ^ (chunk.cz * 53987)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const pushTree = (tx: number, tz: number, ty: number, s: number, tint: number) => {
    const item = { x: tx, y: ty, z: tz, s, tint };
    if (tint > 0.45) {
      conifers.push(item);
    } else {
      broadleafs.push(item);
    }
  };

  for (const wl of chunk.woodlands) {
    if(wl.pts.length<3)continue;
    const minX=Math.max(chunk.cx*500,Math.min(...wl.pts.map(p=>p[0]))),maxX=Math.min((chunk.cx+1)*500,Math.max(...wl.pts.map(p=>p[0])));
    const minZ=Math.max(chunk.cz*500,Math.min(...wl.pts.map(p=>p[1]))),maxZ=Math.min((chunk.cz+1)*500,Math.max(...wl.pts.map(p=>p[1])));
    if(maxX<=minX||maxZ<=minZ)continue;
    const count=Math.min(32,Math.max(4,Math.floor((maxX-minX)*(maxZ-minZ)/240)));
    let accepted=0;
    for(let i=0;i<count*4&&accepted<count&&conifers.length+broadleafs.length<(quality===2?24:quality?40:64);i++){
      const tx=minX+rand()*(maxX-minX),tz=minZ+rand()*(maxZ-minZ);
      if(!pointInRing(tx,tz,wl.pts)||isPointInLake(lake,tx,tz)||isBlockedForTree(tx,tz))continue;
      if(conifers.some(p=>Math.hypot(p.x-tx,p.z-tz)<3.2)||broadleafs.some(p=>Math.hypot(p.x-tx,p.z-tz)<3.2))continue;
      const ty=surfaceGround(tx,tz);if(ty<.8||ty>240)continue;
      pushTree(tx,tz,ty,.8+rand()*.65,rand()*.82);accepted++;
    }
  }

  // Scatter additional fellside copses away from roads & buildings
  const chunkMinX = chunk.cx * 500;
  const chunkMinZ = chunk.cz * 500;
  const extraNeeded = Math.max(0, (quality===2?12:quality?18:26) - conifers.length - broadleafs.length);
  for (let i = 0; i < extraNeeded * 2 && conifers.length + broadleafs.length < 28; i++) {
    const tx = chunkMinX + 25 + rand() * 450;
    const tz = chunkMinZ + 25 + rand() * 450;
    if (isPointInLake(lake, tx, tz)) continue;
    const ty = surfaceGround(tx, tz);
    if (ty < 1.2 || ty > 220) continue;
    if (isBlockedForTree(tx, tz)) continue;
    pushTree(tx, tz, ty, 0.85 + rand() * 0.5, rand());
  }

  const dummy = new THREE.Object3D();
  const treeColor = new THREE.Color();

  if (conifers.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 2.4, 6);
    trunkGeo.translate(0, 1.2, 0);
    const tier1 = new THREE.ConeGeometry(1.7, 2.8, 10,2);
    tier1.translate(0, 3.0, 0);
    const tier2 = new THREE.ConeGeometry(1.25, 2.6, 10,2);
    tier2.translate(0, 4.5, 0);
    const crownGeo = mergeGeometries([tier1, tier2], false)!;
    tier1.dispose();
    tier2.dispose();
    disposables.push(trunkGeo, crownGeo);

    const trunks = new THREE.InstancedMesh(trunkGeo, materials.trunkMat, conifers.length);
    const crowns = new THREE.InstancedMesh(crownGeo, materials.foliageMat, conifers.length);
    crowns.castShadow = true;
    crowns.receiveShadow = true;

    conifers.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y, tp.z);
      dummy.rotation.set(0, tp.tint * Math.PI * 2, 0);
      dummy.scale.setScalar(tp.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      crowns.setMatrixAt(idx, dummy.matrix);
      treeColor.setHSL(0.31 + tp.tint * 0.05, 0.44 + tp.tint * 0.12, 0.16 + tp.tint * 0.07);
      crowns.setColorAt(idx, treeColor);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    group.add(trunks, crowns);
  }

  if (broadleafs.length > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 2.2, 6);
    trunkGeo.translate(0, 1.1, 0);
    const b1 = new THREE.IcosahedronGeometry(1.45, quality===2?1:2);
    b1.scale(1.14,1.08,.88);b1.translate(0, 3.3, 0);
    const b2 = new THREE.IcosahedronGeometry(1.05, quality===2?1:2);
    b2.scale(1.15,.85,1);b2.translate(.72, 2.9, .42);
    const b3 = new THREE.IcosahedronGeometry(1.12, quality===2?1:2);
    b3.scale(.92,1.15,.94);b3.translate(-.55,3.15,-.32);
    const crownGeo = mergeGeometries([b1, b2,b3], false)!;
    b3.dispose();
    b1.dispose();
    b2.dispose();
    disposables.push(trunkGeo, crownGeo);

    const trunks = new THREE.InstancedMesh(trunkGeo, materials.trunkMat, broadleafs.length);
    const crowns = new THREE.InstancedMesh(crownGeo, materials.foliageMat, broadleafs.length);
    crowns.castShadow = true;
    crowns.receiveShadow = true;

    broadleafs.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y, tp.z);
      dummy.rotation.set(0, tp.tint * Math.PI * 2, 0);
      dummy.scale.setScalar(tp.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      crowns.setMatrixAt(idx, dummy.matrix);
      treeColor.setHSL(0.24 + tp.tint * 0.08, 0.42 + tp.tint * 0.14, 0.19 + tp.tint * 0.08);
      crowns.setColorAt(idx, treeColor);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    group.add(trunks, crowns);
  }

  if(KELSICK_CHUNKS.includes(chunk.key)){
    const shelters=buildLibraryBusShelters(surfaceGround,chunk.key);group.add(shelters.group);customBuildings.push(shelters);
    const paving=materials.footpath.clone();paving.color.set(0xa9a59b);streetMaterials.push(paving);
    const paint=new THREE.MeshStandardMaterial({color:0xc7ab58,roughness:.96,side:THREE.DoubleSide});streetMaterials.push(paint);
    addBatch(busStopPavements(chunk.key).map(p=>groundSurface(p,surfaceGround,.205,true)),paving,false,true);
    addBatch(busStopBay(chunk.key).map(p=>groundSurface(p,surfaceGround,.145,true)),paint,false);
    const kerb=new THREE.MeshStandardMaterial({color:0x918c80,roughness:.94,side:THREE.DoubleSide});streetMaterials.push(kerb);
    addBatch(busStopKerbs(chunk.key).map(p=>groundSurface(p,surfaceGround,.216,true)),kerb,false,true);
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
    const ctx=canvas.getContext('2d')!;ctx.clearRect(0,0,1024,256);ctx.fillStyle='#cbb36a';ctx.font='bold 178px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('BUS STOP',512,128,980);
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
    const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});streetMaterials.push(mat);
    for(const s of sheltersForChunk(chunk.key)){
      const x=s.x,z=kelsickZ(x)-3.12,y=Math.max(.42,surfaceGround(x,z))+.157;
      const geo=new THREE.PlaneGeometry(4.6,1.12);geo.rotateX(-Math.PI/2);disposables.push(geo);
      const marking=new THREE.Mesh(geo,mat);marking.position.set(x,y,z);marking.rotation.y=Math.atan2(kelsickZ(x-1)-kelsickZ(x+1),2);group.add(marking);
    }
    customBuildings.push({group:new THREE.Group(),dispose:()=>tex.dispose()});
  }
  const fort=chunk.key===ROMAN_FORT_CHUNK?buildRomanFort(surfaceGround,materials.dryStoneWall):null;
  if(fort){group.add(fort.mesh);colliders.push(...fort.colliders);}
  const siteDetails=buildSiteDetails(chunk,terrain,lake,surfaceGround);
  group.add(siteDetails.group);
  colliders.push(...siteDetails.colliders);
  const facades=buildFacadeBatch(facadePlans.values());
  group.add(facades.group);
  const signage = buildSignage(chunk, terrain, lake, facadePlans,customIds);
  group.add(signage.group);
  return {
    key: chunk.key,
    group,seats,picnic,
    updateSignage:(x,z,labels,y)=>{signage.update(x,z,labels);grass.update(x,z,y);},
    surfaceAt:(x,z)=>{let y=-Infinity;for(const sample of surfaceSamplers)y=Math.max(y,sample(x,z)??-Infinity);return Number.isFinite(y)?y:undefined;},
    colliders,
    roadDecks,
    pierDecks,
    grindSegments,
    dispose: () => {
      group.traverse(o=>{if(o instanceof THREE.InstancedMesh)o.dispose();});
      disposables.forEach((g) => g.dispose());
      picnic?.dispose();waterfront?.dispose();grass.dispose();
      signage.dispose();
      facades.dispose();customBuildings.forEach(b=>b.dispose());streetMaterials.forEach(m=>m.dispose());
      siteDetails.dispose();fort?.dispose();
    },
  };
}
