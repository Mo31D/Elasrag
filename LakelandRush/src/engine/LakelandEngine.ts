import * as THREE from 'three';
import {PICNIC_PROFILE} from '../data/businessProfiles';
import {createGuideView,guideFit,guideCamera,buildGuideLine,type GuideView} from './guideWorld';
import type {GuideRoute,GuidePoint} from '../geo/guideRouting';
import { cameraRelative, smoothAngle, slideMove, sweepMove, paceSpeed, EXPLORE_JUMP_VELOCITY, secondJumpVelocity, advanceExploreJump, flightHeight, type ExplorePace } from '../game/exploreControls';
import {surfaceMode,stepBoat,boatExit,boatContains,boatSeatHeight,type WaterMode} from '../game/waterNavigation';
import {driveThrottle,swimSpeed} from '../game/propulsion';
import {planFlight,createFlight,stepFlight,boatPose,passengerPose,requestReturn,phaseLabel,type Plan,type Flight} from '../game/parasailing';
import {ParasailVisual} from './parasailVisual';
import {createRowBoats,animateBoat,seatAvatar,disposeBoats,type RowBoat} from './rowBoats';
import {WaterRipples} from './waterRipples';
import {WaterheadLife} from './waterheadLife';
import {createIceCream,reachHand} from './leisure';
import {nearestSeat,seatFront,consumeIce,ICE_SECONDS,seatingPose,SEAT_SECONDS,lickAmount,iceGripTarget,advanceSeatClock,leisureMovement,type Seat} from '../game/leisure';
import {cruiseDeck,CRUISE_CAPTAIN,CRUISE_PASSENGER} from '../game/waterheadLife';
import {AnimalPlayer,sheepActor,type AnimalActor} from './animalPlayer';
import {animalCameraFollow,ANIMAL_ORBIT_HOLD,ANIMALS,turnTowards} from '../game/animalMotion';
import {fleeDirection} from '../game/crowdMotion';
import {LakesiderService,makeBus} from './lakesider';
import {raceWidth,raceTrafficPose} from '../game/raceGeometry';
import {PedestrianWorld} from './pedestrians';
import {highestSolid,blocksMove,cameraFraction,WALK_RADIUS,FLIGHT_RADIUS,CAMERA_RADIUS,ROOF_SKIN} from '../game/buildingCollision';
import { createBlackSheepInterior } from './shopInterior';
import {createLakesidePicnicInterior} from './picnicInterior';
import {PICNIC_ENTRY, picnicServicePose, picnicApproachPath} from '../game/picnicInteraction';
import {PICNIC_TREATS_ANCHOR,PICNIC_COUNTER_AISLE_Z,PICNIC_NEAR_CLIP,PICNIC_ENTRANCE_DISPLAYS} from '../game/picnicLayout';
import {DEFAULT_ICE,validIceOrder,type IceOrder} from '../data/picnicCatalogue';
import navigation from '../data/ambleside-navigation.json';
import { createAtmosphere } from './atmosphere';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import {anchoredSun,recoveryAction,qualityProfile,qualityRatio,classifyConnection,initialAutoLevel,nextAutoLevel,streamLimit,type QualityLevel,type ConnectionClass,type RenderTier} from './renderPolicy';
import {
  applyCollisionPenalty,
  awardFlowEvent,
  buildRunResult,
  createInitialScoringState,
  speedMpsToKmh,
  tickScoring,
  type ScoringState,
} from '../game/rules';
import {
  compileRoutePolyline,
  pointInRing,
  sampleCompiledRoute,
  type CompiledRoute,
} from '../geo/projection';
import { RegionManager } from '../geo/regionLoader';
import { SoundEngine } from '../audio/soundEngine';
import buildingAssets from '../data/building-assets.json';
import {usesReferenceStreetBuilding} from '../geo/blackSheepStreet';
import type {
  GameSettings,
  GameState,
  HudSnapshot,
  PhotoPreset,
  RouteDefinition,
  RouteRecord,
  RunResult,
  WeatherPreset,
} from '../types/game';
import {
  animateRunnerRig,
  createCairnTokenModel,
  createDefenderModel,
  createHerdwickSheepModel,
  createLakeSteamerModel,
  createRunnerModel,
  type RunnerRig,
} from './models';
import { createProceduralTextureSet, loadBuildingSurfaces, type ProceduralTextureSet } from './textures';
import {
  buildChunkGroup,
  buildTerrainAndWaterMeshes,
  createWorldMaterials,
  type BuiltChunkResult,
  type WorldMaterials,
} from './worldBuilder';

const WATERHEAD_CAMERAS: Record<string, { eye: [number, number, number]; target: [number, number, number]; fov: number }> = {
  waterhead: { eye: [10, 8.5, -219], target: [89, 4.5, -274], fov: 64 },
  'waterhead-close': { eye: [45, 3.4, -229], target: [74, 3.5, -239], fov: 64 },
  'waterhead-inn': { eye: [84, 3.92, -337], target: [100, 6.95, -352], fov: 56 },
  'waterhead-picnic': { eye: [76.9, 3.41, -363], target: [75.4, 4.0, -378], fov: 47 },
  'waterhead-shops': { eye: [97, 3.95, -250], target: [110, 4.95, -236], fov: 49 },
};

interface RouteObstacle {
  id: number;
  kind: 'hurdle' | 'sign_arch' | 'ramp' | 'rail' | 'finish';
  dist: number;
  laneOffset: number;
  width: number;
  height: number;
  length: number;
  yBase: number;
  mesh: THREE.Object3D;
  triggered: boolean;
}

interface RouteToken {
  id: number;
  dist: number;
  laneOffset: number;
  y: number;
  mesh: THREE.Group;
  collected: boolean;
}

interface TrafficActor {
  mesh: THREE.Group;
  dist: number;
  laneOffset: number;
  speedMps: number;
  direction: 1 | -1; // British LHT: oncoming on runner's right (+laneOffset), same-dir on left (-laneOffset)
  halfW: number;
  halfL: number;
  nearMissed: boolean;
  bus?:ReturnType<typeof makeBus>;
}

interface SteamerActor {
  mesh: THREE.Group;
  x: number;
  z: number;
  dirZ: 1 | -1;
  speed: number;
}

interface SheepActor {
  mesh: THREE.Group;
  x: number;
  z: number;
  baseX: number;
  baseZ: number;
  phase: number;
}

interface PooledParticle {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  color: THREE.Color;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onRunEnd: (result: RunResult) => void;
  onReady: () => void;
  onError: (msg: string) => void;
  onGraphicsRecovered?:()=>void;
}

// Pre-allocated scratch math helpers (zero GC inside tick loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export class LakelandEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private region = new RegionManager('windermere');
  private sound = new SoundEngine();

  private atmosphere?: ReturnType<typeof createAtmosphere>;
  private readonly roofDetailMaps = new Set<THREE.Texture>();
  private buildingSurfaces: Awaited<ReturnType<typeof loadBuildingSurfaces>> = null;
  private readonly buildingAssets = new Map<number, THREE.Object3D>();
  private readonly benchmarkView = import.meta.env.DEV || import.meta.env.VITE_ENABLE_WATERHEAD_BENCHMARK === '1'
    ? new URLSearchParams(location.search).get('benchmark')
    : null;
  private readonly landmarkTest=import.meta.env.VITE_ENABLE_CRUISE_TEST==='1'?new URLSearchParams(location.search).get('landmark-test'):null;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fillLight!: THREE.AmbientLight;
  private fog!: THREE.FogExp2;

  private textures!: ProceduralTextureSet;
  private materials!: WorldMaterials;
  private runner!: RunnerRig;
  private originalRunner!:RunnerRig;
  private attendantSelected=false;
  private animal:AnimalPlayer|null=null;private animalTarget:AnimalActor|null=null;private animalSheep:AnimalActor[]=[];private sheepHomes=new Map<AnimalActor,{x:number;z:number;phase:number}>();private humanReturn:{x:number;y:number;z:number;yaw:number;water:'land'|'swimming'|'rowing'}|null=null;

  private terrainMesh: THREE.Group | null = null;
  private terrainSurface:(x:number,z:number)=>number=(x,z)=>this.region.getTerrainHeight(x,z);
  private solidTop(x:number,z:number,r:number):number{
    let top=-Infinity;for(const chunk of this.loadedChunks.values())top=Math.max(top,highestSolid(chunk.colliders,x,z,r));return top;
  }
  private walkSurface(x:number,z:number):number{
    let y=this.terrainSurface(x,z);
    for(const chunk of this.loadedChunks.values())y=Math.max(y,chunk.surfaceAt(x,z)??-Infinity);
    return y;
  }
  private waterMesh: THREE.Mesh | null = null;
  private rainMesh: THREE.Points | null = null;

  private particlePoolMesh!: THREE.InstancedMesh;
  private particles: PooledParticle[] = [];
  private particleCursor = 0;

  private loadedChunks = new Map<string, BuiltChunkResult>();
  private loadingChunkKeys = new Set<string>();
  private chunkTasks=new Map<string,Promise<void>>();
  private routeLoading=false;
  private contextLost=false;
  private initialized=false;
  private contextLosses=0;
  private interruptedRoute=false;
  private recoveryTimer=0;
  private frameSync:WebGLSync|null=null;
  private sunOffset:[number,number,number]=[160,220,120];
  private lastRenderAudit=0;
  private routeTokenModel:THREE.Group|null=null;
  private routePropsGroup = new THREE.Group();
  private ambientActorsGroup = new THREE.Group();

  private isSoftwareGl = false;
  private readonly mobileDevice = navigator.maxTouchPoints > 0 && (matchMedia('(pointer: coarse)').matches || /iPhone|iPad|Android/i.test(navigator.userAgent));
  private safeGraphics=new URLSearchParams(window.location.search).get('safe')==='1';
  private renderTier():RenderTier{return this.safeGraphics?'compatibility':this.mobileDevice?'mobile':'desktop';}
  private autoLevel:QualityLevel='medium';
  private goodQualityWindows=0;
  private gpuRenderLimit=4096;
  private connectionClass:ConnectionClass='unknown';
  private nextNetworkSample=0;
  private getConnection():ConnectionClass{
    const now=performance.now();if(now<this.nextNetworkSample)return this.connectionClass;this.nextNetworkSample=now+8000;
    const nav=navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string;downlink?:number;rtt?:number};deviceMemory?:number};
    // Safari has no Network Information API. Use passive same-origin transfers, never a speed-test download.
    const samples=(performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(r=>r.name.startsWith(location.origin+'/')&&r.transferSize>=65536&&r.duration>15&&now-r.responseEnd<120000).slice(-8).map(r=>r.transferSize*8/r.duration/1000).sort((a,b)=>a-b);
    this.connectionClass=classifyConnection(nav.connection??{},samples.length?samples[Math.floor(samples.length/2)]:undefined);return this.connectionClass;
  }
  private resetAutoLevel(){const nav=navigator as Navigator & {deviceMemory?:number};this.autoLevel=initialAutoLevel(this.isSoftwareGl?'compatibility':this.renderTier(),nav.hardwareConcurrency||4,nav.deviceMemory,this.getConnection());this.goodQualityWindows=0;}
  private effectiveQuality():QualityLevel{return this.safeGraphics||this.isSoftwareGl?'low':this.settings.graphics==='auto'?this.autoLevel:this.settings.graphics;}
  private pixelCap(){return qualityRatio(this.container.clientWidth||window.innerWidth,this.container.clientHeight||window.innerHeight,window.devicePixelRatio||1,this.isSoftwareGl?'compatibility':this.renderTier(),this.effectiveQuality(),this.gpuRenderLimit);}
  private textureAnisotropy(){return Math.min(this.renderer.capabilities.getMaxAnisotropy(),qualityProfile(this.effectiveQuality()).anisotropy);}
  private updateTextureQuality(root?:THREE.Object3D){
    if(!this.renderer)return;const level=this.textureAnisotropy(),maps=new Set<THREE.Texture>();
    const collect=(v:unknown)=>{if(v instanceof THREE.Texture&&v.generateMipmaps)maps.add(v);};
    if(!root){for(const v of Object.values(this.textures??{}))collect(v);for(const set of [this.buildingSurfaces?.wall,this.buildingSurfaces?.roof,this.buildingSurfaces?.deck])for(const v of Object.values(set??{}))collect(v);for(const t of this.roofDetailMaps)collect(t);}
    for(const obj of root?[root]:[this.scene,this.shop?.scene])obj?.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material])for(const v of Object.values(m))collect(v);});
    for(const t of maps)if(t.anisotropy!==level){t.anisotropy=level;t.needsUpdate=true;}
  }
  private autoPixelRatio=1;
  private qualityTime=0;
  private qualityFrames=0;
  private lastStreamingCheck=-Infinity;
  private lastDecorUpdate=-Infinity;
  private streamCenter: [number,number]=[0,0];
  private guide:GuideView|null=null;
  private businessPanel=false;
  private guideLine:ReturnType<typeof buildGuideLine>|null=null;
  private guideReturning=false;
  private flightBoost=1;
  private chunkRadius(){const radius=qualityProfile(this.effectiveQuality()).radius;return this.settings.graphics==='auto'&&this.getConnection()==='constrained'?1:radius;}
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private frameId = 0;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private hudThrottleTimer = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;

  // Game & Route State
  private gameState: GameState = 'title';
  private activeRoute!: RouteDefinition;
  private compiledRoute!: CompiledRoute;
  private settings: GameSettings;
  private prevRecord?: RouteRecord;

  // Player Physics State
  private exploreYaw = 0;
  private animalLookHeld=false;
  private animalLookHold=0;
  private animalInputBearing:number|null=null;
  private animalCameraDistance=3.2;
  private explorePitch = 0;
  private explorePace: ExplorePace = 'run';
  private exploreFirst = false;
  private exploreLabels = true;
  private exploreSpeed = 0;
  private touchAdvance = 0;
  private touchAccelerator=false;
  private fastSwim=false;
  private shop?: ReturnType<typeof createBlackSheepInterior>;
  private shopPosition = new THREE.Vector3(0, 1.64, 4.10);
  private inShop = false;
  private picnicRoom?: Awaited<ReturnType<typeof createLakesidePicnicInterior>>;
  private picnicLoading?: AbortController;
  private shopKind:'black-sheep'|'lakeside-picnic'|null=null;
  private picnicCameraNear?:number;
  private leaveShop(){if(this.picnicCameraNear!==undefined){this.camera.near=this.picnicCameraNear;this.camera.updateProjectionMatrix();this.picnicCameraNear=undefined;}this.picnicLoading?.abort();this.picnicLoading=undefined;this.shop?.dispose();this.shop=undefined;this.picnicRoom=undefined;this.shopKind=null;this.inShop=false;this.picnicView=null;if(import.meta.env.VITE_ENABLE_CRUISE_TEST==='1'&&this.renderer)delete this.renderer.domElement.dataset.picnicService;}

  private playerX = 0;
  private playerY = 1;
  private playerZ = 0;
  private playerVy = 0;
  private playerHeading = 0; // radians, 0 = -Z (North)
  private routeDist = 0;
  private laneOffset = 0;
  private targetLaneVelocity = 0;
  private stridePhase = 0;
  private footstepTimer = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private exploreJumpPresses=0;
  private exploreJumpCount=0;
  private exploreJumpStartY=0;
  private flying=false;
  private flightVertical=0;
  private waterMode:WaterMode='land';
  private rowBoats:RowBoat[]=[];
  private occupiedBoat:RowBoat|null=null;
  private parasail:{boat:RowBoat;plan:Plan;state:Flight;visual:ParasailVisual;shore:{x:number;y:number;z:number;yaw:number}}|null=null;
  private busService:LakesiderService|null=null;
  private pedestrians:PedestrianWorld|null=null;
  private waterEffectTimer=0;
  private waterRipples:WaterRipples|null=null;
  private waterheadLife:WaterheadLife|null=null;
  private leisureSeat:Seat|null=null;
  private seatTransition:{time:number;standing:boolean;x:number;y:number;z:number;yaw:number}|null=null;
  private purchase:{t:number;path?:{x:number;z:number}[];inside:boolean;received:boolean;modelWait?:number}|null=null;
  private iceOrder:IceOrder=DEFAULT_ICE;
  private picnicView:{yaw:number;pitch:number;first:boolean}|null=null;
  private iceRemaining=0;
  private iceContactError=Infinity;
  private iceLick=0;
  private ice:ReturnType<typeof createIceCream>|null=null;
  private cruiseRide:{mode:'passenger'|'captain';x:number;z:number;y:number;heading:number;lastYaw:number}|null=null;
  private slideTimer = 0;
  private isGrinding = false;
  private grindHeight = 0;
  private invulnTimer = 0;
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private skyDropTimer = 0;
  private squashY = 1;
  private steerTilt = 0;

  private scoring: ScoringState = createInitialScoringState();
  private runElapsedSec = 0;
  private totalDistanceM = 0;
  private actionCallout = '';
  private calloutTimer = 0;

  private obstacles: RouteObstacle[] = [];
  private tokens: RouteToken[] = [];
  private traffic: TrafficActor[] = [];
  private steamers: SteamerActor[] = [];
  private sheep: SheepActor[] = [];

  // Camera & Photo Mode
  private camPos = new THREE.Vector3(0, 14, 24);
  private camLook = new THREE.Vector3(0, 3, -20);
  private photoPreset: PhotoPreset = 'runner';
  private photoOrbitYaw = 0.55;
  private photoOrbitPitch = 0.28;
  private photoZoom = 1.0;

  // Unified Input State
  private keysHeld = new Set<string>();
  private virtualSteer = 0; // -1..1 from touch joystick

  constructor(
    container: HTMLElement,
    initialRoute: RouteDefinition,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.activeRoute = initialRoute;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    this.compiledRoute = compileRoutePolyline(initialRoute.waypoints);
  }

  public async init(): Promise<void> {
    try {
      const width = Math.max(1, this.container.clientWidth || window.innerWidth);
      const height = Math.max(1, this.container.clientHeight || window.innerHeight);

      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.safeGraphics&&(!this.mobileDevice||['high','ultra'].includes(this.settings.graphics)),
        powerPreference: this.safeGraphics||this.settings.graphics==='low'||(this.mobileDevice&&this.settings.graphics==='auto')?'default':'high-performance',
        stencil:false,
        preserveDrawingBuffer:false,
      });
      // Inspect the actual renderer, not a second temporary WebGL context.
      const gl=this.renderer.getContext();
      const ext=gl.getExtension('WEBGL_debug_renderer_info');
      this.isSoftwareGl=/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(String(gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)));
      const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
      this.gpuRenderLimit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),viewport[0],viewport[1]);
      this.resetAutoLevel();
      this.renderer.domElement.dataset.testid='world-renderer';
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.0;
      this.renderer.domElement.style.display = 'block';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.applyGraphicsPreset();
      this.renderer.setSize(width,height,false);

      this.container.appendChild(this.renderer.domElement);
      this.renderer.domElement.addEventListener('webglcontextlost',this.onContextLost);
      this.renderer.domElement.addEventListener('webglcontextrestored',this.onContextRestored);

      this.scene = new THREE.Scene();
      this.fog = new THREE.FogExp2(0x9fb8c9, 0.0011);
      this.scene.fog = this.fog;
      this.scene.background = new THREE.Color(0x9fb8c9);
      this.atmosphere = createAtmosphere();
      this.scene.add(this.atmosphere.dome);

      this.camera = new THREE.PerspectiveCamera(64, width / height, 0.4, 2400);

      // Identical analytic lighting on all devices; no expensive room-cubemap prepass.
      // Balanced Warm Sun + Cool Sky Hemisphere Fill
      this.hemiLight = new THREE.HemisphereLight(0xcbe4f9, 0x3b4932, 0.95);
      this.scene.add(this.hemiLight);
      this.fillLight=new THREE.AmbientLight(0xf1f5f8,.34);this.scene.add(this.fillLight);

      this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
      this.sunLight.position.set(160, 220, 120);
      this.sunLight.castShadow = false;
      this.sunLight.shadow.mapSize.set(512, 512);
      const d = 75;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 480;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.03;
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);

      this.applyGraphicsPreset();
      const maxAniso = this.textureAnisotropy();
      this.textures = createProceduralTextureSet(maxAniso);
      const [surfaceResult, regionResult] = await Promise.allSettled([
        loadBuildingSurfaces(maxAniso),
        this.region.initialize(),
      ]);
      const surfaces = surfaceResult.status === 'fulfilled' ? surfaceResult.value : null;
      if (regionResult.status === 'rejected') {
        surfaces?.dispose();
        throw regionResult.reason;
      }
      if (this.disposed||this.contextLost) {
        surfaces?.dispose();
        return;
      }
      this.buildingSurfaces = surfaces;
      this.materials = createWorldMaterials(this.textures, surfaces);

      const { terrainMesh, waterMesh, surfaceAt } = buildTerrainAndWaterMeshes(
        this.region.terrain,
        this.region.lake,
        this.materials,
        qualityProfile(this.effectiveQuality()).detail,
      );
      this.terrainMesh = terrainMesh;
      this.terrainSurface=surfaceAt;
      this.waterMesh = waterMesh;
      this.scene.add(terrainMesh, waterMesh);

      this.scene.add(this.routePropsGroup);
      this.scene.add(this.ambientActorsGroup);

      // Runner Actor
      this.runner = createRunnerModel(this.textures.contactShadowMap);this.originalRunner=this.runner;
      this.scene.add(this.runner.root);

      // Pooled Particle System (140 instances, zero GC)
      this.initParticlePool();
      this.initRainSystem();
      this.spawnLakeSteamers();

      this.waterRipples=new WaterRipples(this.scene);

      this.applyWeatherPreset(this.settings.weather);

      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const assetLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const roofMaps = surfaces && {
        map: surfaces.roof.map.clone(),
        normalMap: surfaces.roof.normalMap.clone(),
        roughnessMap: surfaces.roof.roughnessMap.clone(),
      };
      for (const texture of Object.values(roofMaps ?? {})) {
        texture.repeat.setScalar(.34);
        texture.needsUpdate = true;
        this.roofDetailMaps.add(texture);
      }
      const assetResults = await Promise.allSettled(buildingAssets.filter(asset=>!usesReferenceStreetBuilding(asset.buildingId)).map(async asset => {
        const { scene } = await assetLoader.loadAsync(`${import.meta.env.BASE_URL}${asset.assetUrl}`);
        scene.traverse(object => {
          if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.MeshStandardMaterial)) return;
          const material = object.material;
          if (material.name === 'Lakeland rubble slate' && surfaces) {
            Object.assign(material, surfaces.wall);
            material.color.set(0x625f5a);
            material.normalScale.setScalar(.9);
          } else if (material.name === 'Lakeland roof slate' && roofMaps) {
            Object.assign(material, roofMaps);
            material.color.set(0x777b7d);
          } else if (material.name === 'White roughcast') {
            material.color.set(0xc5c4b7);
            material.bumpMap = this.textures.roughcastBump;
            material.bumpScale = .025;
          } else if (material.name === 'Glazing') {
            material.envMapIntensity = .38;
          }
        });
        return { id: asset.buildingId, scene };
      }));
      for (const result of assetResults) {
        if (result.status === 'fulfilled') this.buildingAssets.set(result.value.id, result.value.scene);
        else console.warn('Waterhead asset could not load', result.reason);
      }
      if (this.disposed||this.contextLost) {
        this.disposeBuildingAssets();
        return;
      }

      // Stage initial Waterhead & Ambleside chunks before first paint
      this.prepareRoute(this.activeRoute, this.prevRecord);
      await this.updateChunkStreaming(this.playerX, this.playerZ, true);
      if(this.disposed||this.contextLost)return;
      const unobstructed=(x:number,z:number)=>{
        if(this.deckHeightAt(x,z)>-Infinity)return false;
        for(const chunk of this.loadedChunks.values())for(const c of chunk.colliders)if(x>=c.minX-.35&&x<=c.maxX+.35&&z>=c.minZ-.35&&z<=c.maxZ+.35&&pointInRing(x,z,c.outline))return false;
        return true;
      };
      this.rowBoats=createRowBoats(this.scene,(x,z)=>this.region.isInWater(x,z)&&unobstructed(x,z));
      this.pedestrians=new PedestrianWorld(this.scene,(x,z)=>this.walkSurface(x,z),(x,z)=>!this.region.isInWater(x,z)&&!Number.isFinite(this.solidTop(x,z,.25)),(x,z)=>this.region.isAnimalRoadFree(x,z));
      this.busService=new LakesiderService(this.scene,(x,z)=>this.walkSurface(x,z),(x,z)=>!this.region.isInWater(x,z)&&!Number.isFinite(this.solidTop(x,z,.12))&&!this.pedestrians?.near(x,z,.85)&&
        (!!this.busService?.mode||this.flying||Math.abs(this.playerY-this.walkSurface(x,z))>2||Math.hypot(x-this.playerX,z-this.playerZ)>1.0),(x,z)=>!this.region.isInWater(x,z)&&!Number.isFinite(this.solidTop(x,z,.4))&&!this.pedestrians?.near(x,z,.65),()=>[...(this.pedestrians?.vulnerablePositions()??[]),...(!this.busService?.mode&&!this.flying&&this.playerY<this.walkSurface(this.playerX,this.playerZ)+2?[{x:this.playerX,z:this.playerZ}]:[])]);
      this.waterheadLife=new WaterheadLife(this.scene,(x,z)=>this.region.isInWater(x,z),
        (x,z)=>this.region.isInWater(x,z)&&unobstructed(x,z),
        (x,z)=>!this.region.isInWater(x,z)&&unobstructed(x,z)&&this.region.isAnimalRoadFree(x,z),
        (x,z)=>this.walkSurface(x,z),(x,z,r)=>this.waterRipples?.emit(x,z,r));

      this.createExploreSheep();
      // Mobile drivers pay a large synchronous shader compilation cost here.
      // Let visible materials compile naturally instead of precompiling all nearby meshes.
      if (!this.isSoftwareGl && !this.mobileDevice) {
        this.renderer.compile(this.scene, this.camera);
      }

      this.bindEvents();
      this.initialized=true;
      this.callbacks.onReady();

      this.lastTimestamp = performance.now();
      this.scheduleNextFrame();
    } catch (err) {
      if(this.disposed||this.contextLost)return;
      const msg = err instanceof Error ? err.message : 'Failed to initialize 3D engine';
      this.callbacks.onError(msg);
    }
  }

  private initParticlePool(): void {
    const count = 140;
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particlePoolMesh = new THREE.InstancedMesh(geo, mat, count);
    this.particlePoolMesh.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0,
        y: -500,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 0,
        color: new THREE.Color(0xfbbf24),
      });
      _dummy.position.set(0, -500, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particlePoolMesh.setMatrixAt(i, _dummy.matrix);
      this.particlePoolMesh.setColorAt(i, _color.setHex(0xfbbf24));
    }
    this.particlePoolMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particlePoolMesh);
  }

  private emitParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    hexColor: number,
    speed = 5,
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      p.active = true;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.35;
      p.x = x + (Math.random() - 0.5) * 0.4;
      p.y = y + Math.random() * 0.3;
      p.z = z + (Math.random() - 0.5) * 0.4;
      p.vx = (Math.random() - 0.5) * speed;
      p.vy = 1.5 + Math.random() * speed * 0.9;
      p.vz = (Math.random() - 0.5) * speed;
      p.scale = 0.7 + Math.random() * 0.7;
      p.color.setHex(hexColor);
    }
  }

  private initRainSystem(): void {
    const count = 750;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 70;
      positions[i * 3 + 1] = Math.random() * 35;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
    });
    this.rainMesh = new THREE.Points(geo, mat);
    this.rainMesh.visible = false;
    this.scene.add(this.rainMesh);
  }

  private spawnLakeSteamers(): void {
    // Windermere Lake center-channel steamer cruises (North-South along Windermere)
    const steamerCoords: Array<[number, number, 1 | -1]> = [
      [1950, 5600, 1], // Mid-lake off Bowness / Belle Isle
      [420, 14600, -1], // Lakeside South Basin
    ];
    for (const [sx, sz, dir] of steamerCoords) {
      const mesh = createLakeSteamerModel();
      mesh.position.set(sx, 0, sz);
      if (dir === 1) mesh.rotation.y = Math.PI;
      this.ambientActorsGroup.add(mesh);
      this.steamers.push({ mesh, x: sx, z: sz, dirZ: dir, speed: 5.5 });
    }
  }

  public setSettings(next: GameSettings): void {
    const weatherChanged = next.weather !== this.settings.weather;
    const gfxChanged = next.graphics !== this.settings.graphics;
    this.settings = { ...next };

    this.sound.updateSettings(next);
    if (weatherChanged) this.applyWeatherPreset(next.weather);
    if (gfxChanged) {if(next.graphics==='auto')this.resetAutoLevel();this.applyGraphicsPreset();}
  }

  public applyWeatherPreset(weather: WeatherPreset): void {
    this.sound.setWeather(weather);
    if (!this.scene || !this.sunLight || !this.hemiLight || !this.fog) return;

    const presets: Record<
      WeatherPreset,
      {
        sky: number;
        fogDensity: number;
        sunColor: number;
        sunInt: number;
        hemiSky: number;
        hemiGround: number;
        hemiInt: number;
        sunPos: [number, number, number];
        windowGlow: number;
        rain: boolean;
      }
    > = {
      clear: {
        sky: 0x92bdd9,
        fogDensity: 0.00085,
        sunColor: 0xfff3d6,
        sunInt: 2.55,
        hemiSky: 0xd4e4ee,
        hemiGround: 0x9a9e8c,
        hemiInt: 1.55,
        sunPos: [-125, 170, 145],
        windowGlow: 0.12,
        rain: false,
      },
      cloudy: {
        sky: 0x8ea1b2,
        fogDensity: 0.0014,
        sunColor: 0xe2e8f0,
        sunInt: 1.35,
        hemiSky: 0xcbd5e1,
        hemiGround: 0x78828d,
        hemiInt: 1.4,
        sunPos: [90, 240, 80],
        windowGlow: 0.25,
        rain: false,
      },
      rain: {
        sky: 0x5c7080,
        fogDensity: 0.0022,
        sunColor: 0xbcd0e0,
        sunInt: 1.05,
        hemiSky: 0x94a3b8,
        hemiGround: 0x52636d,
        hemiInt: 1.2,
        sunPos: [60, 210, 90],
        windowGlow: 0.55,
        rain: true,
      },
      mist: {
        sky: 0xb9c7cf,
        fogDensity: 0.0035,
        sunColor: 0xf1f5f9,
        sunInt: 1.2,
        hemiSky: 0xe2e8f0,
        hemiGround: 0x87919a,
        hemiInt: 1.4,
        sunPos: [120, 170, 60],
        windowGlow: 0.35,
        rain: false,
      },
      sunset: {
        sky: 0xd98a5f,
        fogDensity: 0.0011,
        sunColor: 0xffa45b,
        sunInt: 2.5,
        hemiSky: 0xfdba74,
        hemiGround: 0x2e2438,
        hemiInt: 0.85,
        sunPos: [-240, 65, 110],
        windowGlow: 0.78,
        rain: false,
      },
      night: {
        sky: 0x0f1a2e,
        fogDensity: 0.0015,
        sunColor: 0x93c5fd,
        sunInt: 0.85,
        hemiSky: 0x334155,
        hemiGround: 0x0f172a,
        hemiInt: 0.65,
        sunPos: [-120, 180, -80],
        windowGlow: 1.45,
        rain: false,
      },
    };

    const p = presets[weather];
    this.scene.background = new THREE.Color(p.sky);
    this.fog.color.setHex(p.sky);
    this.fog.density = p.fogDensity;
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunInt;
    this.sunOffset=[...p.sunPos];
    this.updateSunAnchor();
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiInt;
    if(this.fillLight)this.fillLight.intensity=weather==='night'?.12:weather==='sunset'?.28:.38;
    const sky = this.atmosphere?.uniforms;
    if (sky) {
      sky.horizon.value.set(weather === 'clear' ? 0xbacdd3 : p.sky);
      sky.zenith.value.set(weather === 'clear' ? 0x5282a8 : p.sky).multiplyScalar(weather === 'clear' ? 1 : .53);
      sky.cloud.value.set(p.sunColor);
      sky.sunDirection.value.set(...p.sunPos).normalize();
      sky.daylight.value = weather === 'night' ? 0 : weather === 'sunset' ? .62 : 1;
      sky.cloudCover.value = weather === 'clear' ? .53 : .77;
    }
    if(this.materials)this.materials.windowGlow.emissiveIntensity = p.windowGlow;
    if (this.rainMesh) this.rainMesh.visible = p.rain;
  }

  private updateSunAnchor(){
    if(!this.sunLight)return;
    const target:[number,number,number]=this.guide?[this.guide.x,this.region.getTerrainHeight(this.guide.x,this.guide.z),this.guide.z]:[this.playerX,this.playerY,this.playerZ];
    this.sunLight.target.position.set(...target);
    this.sunLight.position.set(...anchoredSun(target,this.sunOffset));
    this.sunLight.target.updateMatrixWorld();
  }

  private applyGraphicsPreset(): void {
    if (!this.renderer) return;
    this.qualityTime=0;this.qualityFrames=0;
    const level=this.effectiveQuality(),profile=qualityProfile(level);
    this.autoPixelRatio=this.pixelCap();
    this.renderer.setPixelRatio(this.autoPixelRatio);
    const shadowSize=Math.min(profile.shadow,this.renderer.capabilities.maxTextureSize);
    this.renderer.shadowMap.enabled=shadowSize>0&&!this.safeGraphics&&!this.isSoftwareGl;
    if(this.sunLight){
      const shadow=this.sunLight.shadow,enabled=this.renderer.shadowMap.enabled;
      if(shadow.map&&(!enabled||shadow.mapSize.x!==shadowSize)){shadow.map.dispose();shadow.map=null;}
      this.sunLight.castShadow=enabled;
      if(enabled){shadow.mapSize.set(shadowSize,shadowSize);const d=level==='ultra'?55:level==='high'?65:75;
        shadow.camera.left=-d;shadow.camera.right=d;shadow.camera.top=d;shadow.camera.bottom=-d;shadow.camera.updateProjectionMatrix();shadow.needsUpdate=true;}
      this.renderer.shadowMap.needsUpdate=true;
    }
    this.updateTextureQuality();
    this.lastStreamingCheck=-Infinity;
  }

  private adaptGraphics(rawDt:number){
    if(this.isSoftwareGl||this.safeGraphics||this.settings.graphics!=='auto'||this.gameState!=='playing'||document.hidden||this.businessPanel||this.guide||this.inShop){this.qualityTime=0;this.qualityFrames=0;this.goodQualityWindows=0;return;}
    this.qualityTime+=Math.min(rawDt,.5);this.qualityFrames++;
    if(this.qualityTime<6)return;
    const fps=this.qualityFrames/this.qualityTime;this.qualityTime=0;this.qualityFrames=0;
    const choice=nextAutoLevel(this.autoLevel,fps,this.goodQualityWindows,this.loadingChunkKeys.size>0,this.getConnection());
    this.goodQualityWindows=choice.goodWindows;
    if(choice.level!==this.autoLevel){this.autoLevel=choice.level;this.applyGraphicsPreset();}
  }

  public selectRoute(route: RouteDefinition, prevRecord?: RouteRecord): void {
    this.activeRoute = route;
    this.prevRecord = prevRecord;
    this.compiledRoute = compileRoutePolyline(route.waypoints);
    // Selecting a card must not allocate a second race or stream a different town.
    this.clearRouteProps();
  }

  public async startRun(route: RouteDefinition, prevRecord?: RouteRecord): Promise<void> {
    if(this.contextLost||this.disposed)throw Error('Graphics context unavailable');
    if(this.routeLoading)return;
    this.resetLeisure();this.clearGuideLine();this.guide=null;this.businessPanel=false;this.flightBoost=1;
    this.routeLoading=true;
    try{
    this.sound.unlock();
    this.sound.playUiClick();
    this.activeRoute = route;
    this.prevRecord = prevRecord;
    this.compiledRoute = compileRoutePolyline(route.waypoints);
    this.prepareRoute(route, prevRecord);
    this.skyDropTimer = route.mode === 'sprint' ? .85 : 0;
    this.keysHeld.clear();
    if(route.mode==='freeroam'&&(this.landmarkTest==='inn'||this.landmarkTest==='hills')){
      this.playerX=this.landmarkTest==='inn'?80:75;this.playerZ=this.landmarkTest==='inn'?-348:-1208;
      this.playerHeading=this.exploreYaw=-Math.PI/2;
    }
    await this.updateChunkStreaming(this.playerX, this.playerZ, true);
    if(this.disposed||this.contextLost)throw Error('Graphics context unavailable');
    this.playerY=Math.max(.5,this.walkSurface(this.playerX,this.playerZ),this.deckHeightAt(this.playerX,this.playerZ));
    // Integration-test spawns are compiled out of production builds.
    if(import.meta.env.VITE_ENABLE_CRUISE_TEST==='1'&&route.mode==='freeroam'&&new URLSearchParams(location.search).get('leisure-test')==='1'){
      const shop=this.loadedChunks.get('0_-1')?.picnic;if(!shop)throw Error('Picnic test requires Waterhead chunk');
      const p=shop.frame.at(shop.frame.width/2,-1.8);this.playerX=p.x;this.playerZ=p.z;this.playerY=shop.base+.1;this.playerHeading=this.exploreYaw=shop.frame.yaw;this.isGrounded=true;
    }
    if(import.meta.env.VITE_ENABLE_CRUISE_TEST==='1'&&route.mode==='freeroam'&&new URLSearchParams(location.search).get('cruise-test')==='1'&&this.waterheadLife?.cruiseMotion){
      const life=this.waterheadLife;life.stopCruiser();const p=life.worldAt(1.75,7);
      this.playerX=p.x;this.playerZ=p.z;this.playerY=life.cruiseY+9.1;this.flying=true;this.isGrounded=false;this.playerVy=0;
    }
    this.runner.root.position.set(this.playerX,this.playerY,this.playerZ);
    this.gameState='playing';
    this.pushHudSnapshot();
    }finally{this.routeLoading=false;}
  }

  public setGameState(next: GameState): void {
    this.gameState = next;
    if(next==='title')this.businessPanel=false;
    if (next === 'title') {this.resetLeisure();this.endParasailing(false);this.exitAnimal(false);this.animalTarget=null;this.leaveShop();this.releaseBoat();this.cruiseRide=null;this.busService?.reset();}
    if (next !== 'playing') {
      this.keysHeld.clear();
      this.virtualSteer = 0;
      this.touchAdvance=0;this.touchAccelerator=false;
      this.exploreJumpPresses=0;this.jumpBufferTimer=0;this.flightVertical=0;
      this.sound.setGameplayState(false, 0, false);
    } else {
      this.sound.unlock();
    }
  }

  public setPhotoModePreset(preset: PhotoPreset): void {
    this.photoPreset = preset;
    if (preset === 'runner') {
      this.photoOrbitYaw = 0.55;
      this.photoOrbitPitch = 0.25;
      this.photoZoom = 0.95;
    } else if (preset === 'vista') {
      this.photoOrbitYaw = 2.4;
      this.photoOrbitPitch = 0.48;
      this.photoZoom = 2.2;
    } else {
      this.photoOrbitYaw = -1.1;
      this.photoOrbitPitch = 0.16;
      this.photoZoom = 1.4;
    }
  }

  public orbitPhotoCamera(deltaYaw: number, deltaPitch: number, deltaZoom = 0): void {
    this.photoOrbitYaw += deltaYaw;
    this.photoOrbitPitch = THREE.MathUtils.clamp(this.photoOrbitPitch + deltaPitch, 0.08, 1.15);
    this.photoZoom = THREE.MathUtils.clamp(this.photoZoom + deltaZoom, 0.65, 3.2);
  }

  public toggleFreeFlight():void {if(this.parasail||this.purchase)return;
    if(this.leisureSeat){this.standFromSeat();return;}
    if(this.animal){this.animal.toggleFlight();this.pushHudSnapshot();return;}
    if(this.gameState!=='playing'||this.activeRoute.mode!=='freeroam'||this.inShop||this.occupiedBoat||this.busService?.mode)return;
    if(this.cruiseRide){this.cruiseRide=null;this.touchAccelerator=false;}
    this.waterMode='land';this.touchAccelerator=false;this.flying=!this.flying;if(!this.flying)this.flightBoost=1;this.flightVertical=0;this.playerVy=0;this.exploreJumpPresses=0;this.exploreJumpCount=0;this.coyoteTimer=0;this.isGrounded=false;
    if(this.flying){this.exploreFirst=false;this.explorePitch=0;this.exploreYaw=this.playerHeading;this.playerY=Math.max(this.playerY+2,this.walkSurface(this.playerX,this.playerZ)+3,this.solidTop(this.playerX,this.playerZ,FLIGHT_RADIUS)+1.25);}
    this.setCallout(this.flying?'Free flight':'Landing');this.pushHudSnapshot();
  }
  public setFlightVertical(value:number):void {this.flightVertical=(this.flying||this.animal?.air||this.animal?.launch)?THREE.MathUtils.clamp(value,-1,1):0;}
  public triggerTouchJump(): void {
    if(this.animal||this.parasail||this.cruiseRide||this.purchase||this.leisureSeat)return;
    if(this.gameState!=='playing'||this.inShop||this.flying||this.waterMode!=='land'||this.busService?.mode)return;
    this.sound.unlock();
    if(this.activeRoute.mode==='freeroam'){
      // Preserve two distinct taps even when both arrive between animation frames.
      this.exploreJumpPresses=Math.min(2,this.exploreJumpPresses+1);
      return;
    }
    this.jumpBufferTimer=0.14;
  }

  public triggerTouchSlide(): void {
    this.sound.unlock();
    if (this.slideTimer <= 0 && !this.isGrinding) {
      this.slideTimer = 0.65;
      this.sound.playSlide();
      if (!this.isGrounded) {
        this.playerVy = Math.min(this.playerVy, -18);
      }
    }
  }

  public setTouchSteer(val: number): void {
    this.virtualSteer = THREE.MathUtils.clamp(val, -1, 1);
  }

  public setTouchAdvance(value: number): void {
    this.touchAdvance = THREE.MathUtils.clamp(value, -1, 1);
  }

  public setAccelerator(pressed:boolean){this.touchAccelerator=pressed&&this.gameState==='playing'&&!!(this.occupiedBoat||this.busService?.mode==='driver'||this.cruiseRide?.mode==='captain');}
  public setSwimFast(fast:boolean){this.fastSwim=fast;this.pushHudSnapshot();}
  private shiftHeld(){return this.keysHeld.has('ShiftLeft')||this.keysHeld.has('ShiftRight');}
  private accelerating(){return this.touchAccelerator||this.shiftHeld();}
  private vehicleThrottle(){return driveThrottle(this.exploreThrottle(),this.touchAccelerator);}
  public setAnimalLookHeld(held:boolean):void {
    if(!this.animal){this.animalLookHeld=false;return;}
    this.animalLookHeld=held;
    if(held)this.animalLookHold=ANIMAL_ORBIT_HOLD;
  }
  public rotateExploreView(dx: number, dy: number): void {
    if (this.activeRoute.mode !== 'freeroam' || this.gameState !== 'playing' || this.purchase) return;
    if(this.animal)this.animalLookHold=ANIMAL_ORBIT_HOLD;
    const scale = .0038 * this.settings.sensitivity;
    this.exploreYaw = Math.atan2(Math.sin(this.exploreYaw-dx*scale),Math.cos(this.exploreYaw-dx*scale));
    this.explorePitch = THREE.MathUtils.clamp(this.explorePitch - dy * scale, -.88, .88);
  }

  public toggleExplorePace(): void {
    this.setExplorePace(this.explorePace==='walk'?'run':this.explorePace==='run'?'sprint':'walk');
  }

  public setExplorePace(pace:ExplorePace):void {
    this.explorePace=pace;this.pushHudSnapshot();
  }
  public recenterExploreCamera():void {
    if(this.inShop)return;
    this.exploreYaw=this.playerHeading;this.explorePitch=0;
    if(this.animal){this.animalLookHold=0;this.animalLookHeld=false;this.animalInputBearing=null;}
  }

  public toggleExploreView(): void {
    if(this.animal)return;
    this.exploreFirst = !this.exploreFirst;
    // Preserve the direction of view when changing camera modes.
    this.pushHudSnapshot();
  }

  public toggleExploreLabels(): void {
    this.exploreLabels = !this.exploreLabels;
    // Labels no longer control game props or collectible interactions.
    this.pushHudSnapshot();
  }

  private deckHeightAt(x:number,z:number):number{
    let y=-Infinity;
    for(const chunk of this.loadedChunks.values()){
      for(const deck of chunk.pierDecks)if(pointInRing(x,z,deck.outline))y=Math.max(y,deck.y);
      for(const d of chunk.roadDecks){const dx=d.bx-d.ax,dz=d.bz-d.az,ls=dx*dx+dz*dz;if(!ls)continue;const t=((x-d.ax)*dx+(z-d.az)*dz)/ls;
       if(t>=0&&t<=1&&(x-d.ax-dx*t)**2+(z-d.az-dz*t)**2<=d.halfWidth**2)y=Math.max(y,THREE.MathUtils.lerp(d.ay,d.by,t));}
    }return y;
  }
  private boatWaterAt(x:number,z:number):boolean{
    if(!this.region.isInWater(x,z)||this.deckHeightAt(x,z)>-Infinity||this.waterheadLife?.contains(x,z))return false;
    for(const chunk of this.loadedChunks.values())for(const c of chunk.colliders)if(x>=c.minX&&x<=c.maxX&&z>=c.minZ&&z<=c.maxZ&&pointInRing(x,z,c.outline))return false;
    return !this.rowBoats.some(b=>b!==this.occupiedBoat&&b!==this.parasail?.boat&&boatContains(b,b.kind,x,z));
  }
  private nearbyBoat():RowBoat|null{
    if(this.cruiseRide||this.parasail||this.flying||this.inShop||this.occupiedBoat||this.busService?.mode||this.activeRoute.mode!=='freeroam'||this.playerY>1.8)return null;
    return this.rowBoats.filter(b=>Math.hypot(b.x-this.playerX,b.z-this.playerZ)<3.4).sort((a,b)=>Math.hypot(a.x-this.playerX,a.z-this.playerZ)-Math.hypot(b.x-this.playerX,b.z-this.playerZ))[0]??null;
  }
  private releaseBoat():void{this.touchAccelerator=false;if(this.occupiedBoat)this.occupiedBoat.speed=0;this.occupiedBoat=null;this.waterMode='land';this.waterEffectTimer=0;}
  public interactWater():boolean{if(this.purchase||this.leisureSeat||this.animal||this.parasail)return false;
    if(this.gameState!=='playing'||this.activeRoute.mode!=='freeroam'||this.inShop||this.flying)return false;
    if(this.occupiedBoat){
      const exit=boatExit(this.occupiedBoat,(x,z)=>this.boatWaterAt(x,z),this.occupiedBoat.kind);if(!exit){this.setCallout('Move away from the pier to leave the boat');return true;}
      this.releaseBoat();this.playerX=exit.x;this.playerZ=exit.z;this.playerY=-.72;this.waterMode='swimming';this.setCallout('Swimming');
    }else{
      const b=this.nearbyBoat();if(!b)return false;
      this.occupiedBoat=b;this.waterMode='rowing';this.playerX=b.x;this.playerZ=b.z;this.playerY=boatSeatHeight(b.kind)+b.root.position.y;this.playerHeading=b.yaw+(b.kind==='motorboat'?0:Math.PI);this.exploreYaw=b.yaw;this.explorePitch=0;this.exploreFirst=false;this.setCallout(b.kind==='motorboat'?'Motorboat · throttle and steer':'Rowboat · steer and row');
    }
    this.playerVy=0;this.exploreJumpCount=0;this.exploreJumpPresses=0;this.coyoteTimer=0;this.isGrounded=false;this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;this.touchAccelerator=false;this.exploreSpeed=0;this.pushHudSnapshot();return true;
  }
  private canBoardCruise():boolean{
    if(this.purchase||this.leisureSeat||this.cruiseRide||this.animal||this.parasail||this.inShop||this.occupiedBoat||this.busService?.mode||this.flying||this.gameState!=='playing'||this.activeRoute.mode!=='freeroam'||this.playerY>2.2)return false;
    const p=this.waterheadLife?.localAt(this.playerX,this.playerZ);
    return !!p&&Math.abs(p.x)<=7&&p.z>=-23&&p.z<=23;
  }
  private cruiseClear=(x:number,z:number):boolean=>{
    if(!this.region.isInWater(x,z)||this.deckHeightAt(x,z)>-Infinity)return false;
    return !this.rowBoats.some(b=>boatContains(b,b.kind,x,z))&&!Number.isFinite(this.solidTop(x,z,.1));
  };
  private attachCruise(x:number,z:number,y:number,mode:'passenger'|'captain'='passenger'){
    const ship=this.waterheadLife?.cruiseMotion;if(!ship)return;
    this.cruiseRide={x,z,y,mode,heading:mode==='captain'?0:this.playerHeading-ship.yaw,lastYaw:ship.yaw};
    this.flying=false;this.flightVertical=0;this.waterMode='land';this.isGrounded=true;this.playerVy=0;this.exploreJumpPresses=0;this.exploreJumpCount=0;
    this.exploreFirst=false;this.explorePitch=0;this.touchAccelerator=false;this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;
    if(mode==='captain')this.exploreYaw=ship.yaw;
    this.updateCruiseRide(0,0);this.setCallout(mode==='captain'?'Captain · steer and throttle':'Aboard the steamer');this.pushHudSnapshot();
  }
  public cruiseAction(action:'board'|'captain'|'passenger'|'leave'|'stop'){
    if(this.gameState!=='playing'||this.activeRoute.mode!=='freeroam')return;
    const life=this.waterheadLife,ship=life?.cruiseMotion;if(!life||!ship)return;
    if(action==='board'){if(this.canBoardCruise())this.attachCruise(CRUISE_PASSENGER.x,CRUISE_PASSENGER.z,CRUISE_PASSENGER.y);return;}
    if(!this.cruiseRide)return;
    if(action==='captain'){this.attachCruise(CRUISE_CAPTAIN.x,CRUISE_CAPTAIN.z,CRUISE_CAPTAIN.y,'captain');return;}
    if(action==='passenger'){this.attachCruise(CRUISE_PASSENGER.x,CRUISE_PASSENGER.z,CRUISE_PASSENGER.y);return;}
    if(action==='stop'){if(this.cruiseRide.mode==='captain'){life.stopCruiser();this.touchAccelerator=false;this.touchAdvance=0;this.keysHeld.clear();this.pushHudSnapshot();}return;}
    for(const side of [1,-1])for(const d of [6,8,10]){
      const p=life.worldAt(side*d,this.cruiseRide.z);
      if(!this.boatWaterAt(p.x,p.z))continue;
      this.cruiseRide=null;this.playerX=p.x;this.playerZ=p.z;this.playerY=-.72;this.playerVy=0;this.isGrounded=false;this.waterMode='swimming';this.touchAccelerator=false;this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;this.setCallout('Swimming');this.pushHudSnapshot();return;
    }
    this.setCallout('Use flight to leave the ship here');this.pushHudSnapshot();
  }
  private updateCruiseRide(dt:number,steer:number){
    const r=this.cruiseRide,life=this.waterheadLife;if(!r||!life||!life.cruiseMotion)return;
    if(r.mode==='captain'&&dt>0)life.advanceCruiser(dt,this.playerX,this.playerZ,{steer,throttle:this.vehicleThrottle()},this.cruiseClear);
    const ship=life.cruiseMotion!;
    this.exploreYaw+=Math.atan2(Math.sin(ship.yaw-r.lastYaw),Math.cos(ship.yaw-r.lastYaw));r.lastYaw=ship.yaw;
    let walkSpeed=0;
    if(r.mode==='passenger'){
      const v=cameraRelative(steer,this.exploreThrottle(),this.exploreYaw-ship.yaw);
      const next=sweepMove(r.x,r.z,v.x*2.8*dt,v.z*2.8*dt,(x,z)=>cruiseDeck(x,z)!==r.y);
      const dx=next.x-r.x,dz=next.z-r.z;walkSpeed=Math.hypot(dx,dz)/Math.max(.001,dt);
      if(walkSpeed>.05)r.heading=smoothAngle(r.heading,Math.atan2(-dx,-dz),dt);
      r.x=next.x;r.z=next.z;
    }else r.heading=0;
    const p=life.worldAt(r.x,r.z);
    this.totalDistanceM+=Math.hypot(p.x-this.playerX,p.z-this.playerZ);
    this.playerX=p.x;this.playerZ=p.z;this.playerY=r.y+life.cruiseY+.025;this.playerHeading=ship.yaw+r.heading;
    this.playerVy=0;this.isGrounded=true;this.exploreSpeed=r.mode==='captain'?Math.abs(ship.speed):walkSpeed;this.stridePhase+=walkSpeed*dt*1.45;
    this.runner.root.position.set(p.x,this.playerY,p.z);this.runner.root.rotation.set(0,this.playerHeading,0);
    animateRunnerRig(this.runner,{stridePhase:this.stridePhase,speedMps:walkSpeed,isAirborne:false,isSliding:false,isGrinding:false,steerTilt:0,squashY:1,time:this.elapsedTime,dt,waterMode:'land'});
    this.runner.contactShadow.visible=true;
    this.sound.setShoreFactor(1);this.sound.setGameplayState(true,0,false);this.updateChaseCamera(dt,this.exploreSpeed);
    void this.updateChunkStreaming(p.x,p.z,false);
    this.hudThrottleTimer+=dt;if(this.hudThrottleTimer>=.08){this.hudThrottleTimer=0;this.pushHudSnapshot();}
  }
  private updateRowing(dt:number,steer:number):void{
    const b=this.occupiedBoat;if(!b)return;const x=b.x,z=b.z,yaw=b.yaw;
    Object.assign(b,stepBoat(b,steer,this.vehicleThrottle(),dt,(px,pz)=>this.boatWaterAt(px,pz),b.kind,this.accelerating()));
    this.exploreYaw+=b.yaw-yaw;
    this.playerX=b.x;this.playerZ=b.z;this.playerY=boatSeatHeight(b.kind)+b.root.position.y;this.playerHeading=b.yaw+(b.kind==='motorboat'?0:Math.PI);this.exploreSpeed=Math.abs(b.speed);this.totalDistanceM+=Math.hypot(b.x-x,b.z-z);
    animateBoat(b,this.elapsedTime,dt,true,steer);
    animateRunnerRig(this.runner,{stridePhase:b.kind==='motorboat'?0:b.phase,speedMps:this.exploreSpeed,isAirborne:false,isSliding:false,isGrinding:false,steerTilt:steer,squashY:1,time:this.elapsedTime,dt,waterMode:'rowing'});seatAvatar(this.runner,b);this.playerY=this.runner.root.position.y;
    this.waterEffectTimer-=dt;if(Math.abs(b.speed)>.15&&this.waterEffectTimer<=0){this.waterEffectTimer=.18;const motor=b.kind==='motorboat',stern=motor?2.8:1.7;const wx=b.x+Math.sin(b.yaw)*stern,wz=b.z+Math.cos(b.yaw)*stern;this.waterRipples?.emit(wx,wz,motor?2.0:1.35,.48,b.yaw);if(motor&&this.region.isInWater(wx,wz))this.emitParticles(wx,.05,wz,2,0xe1edf0,.55);for(const oar of b.oars){const tip=oar.localToWorld(new THREE.Vector3(Math.sign(oar.position.x)*1.5,0,0));if(tip.y<.25&&this.region.isInWater(tip.x,tip.z))this.waterRipples?.emit(tip.x,tip.z,.48);}}
    this.sound.setShoreFactor(1);this.sound.setGameplayState(true,0,false);this.updateChaseCamera(dt,this.exploreSpeed);void this.updateChunkStreaming(b.x,b.z,false);this.hudThrottleTimer+=dt;if(this.hudThrottleTimer>=.08){this.hudThrottleTimer=0;this.pushHudSnapshot();}
  }
  // Live animal actors are selected by a deliberate tap, never by proximity alone.
  private allAnimals():AnimalActor[]{return [...(this.waterheadLife?.selectableAnimals()??[]),...(this.pedestrians?.selectableAnimals()??[]),...this.animalSheep];}
  private projectAnimalMarker(pos:THREE.Vector3,target:string){this.camera.updateMatrixWorld(true);if(pos.clone().applyMatrix4(this.camera.matrixWorldInverse).z>=0)return undefined;pos.project(this.camera);if(pos.z<-1||pos.z>1||Math.abs(pos.x)>.94||Math.abs(pos.y)>.92)return undefined;return {x:(pos.x+1)*50,y:(1-pos.y)*50,target};}
  public selectAnimalAt(clientX:number,clientY:number){
   if(this.purchase||this.leisureSeat||this.cruiseRide||this.parasail||this.gameState!=='playing'||this.activeRoute.mode!=='freeroam'||this.animal||this.inShop||this.flying||this.occupiedBoat||this.busService?.mode)return;
   const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),this.camera);
   const candidates=this.allAnimals().filter(a=>a.root.visible&&Math.hypot(a.root.position.x-this.playerX,a.root.position.z-this.playerZ)<=14);
   let best:AnimalActor|null=null,dist=Infinity;for(const a of candidates){a.root.updateMatrixWorld(true);const hit=ray.intersectObject(a.root,true)[0];if(hit&&hit.distance<dist){let blocked=false;for(let t=.4;t<hit.distance-.25;t+=.4){const q=ray.ray.at(t,new THREE.Vector3());if(this.solidTop(q.x,q.z,.08)>q.y){blocked=true;break;}}if(!blocked){dist=hit.distance;best=a;}}}
   this.animalTarget=best;this.pushHudSnapshot();
  }
  private grazingGround(x:number,z:number,clearance=0){
   return this.region.isGrazingGround(x,z,clearance)&&!Number.isFinite(this.solidTop(x,z,.75))&&this.deckHeightAt(x,z)===-Infinity&&!this.busService?.blocks(x,z,0);
  }
  private createExploreSheep(){
   // Small flocks only on open grass-rendered ground away from paved corridors.
   const path=compileRoutePolyline(navigation.approaches.find(a=>a.id==='west')!.points.map(q=>[q[0],q[1]]));
   for(let i=0;i<8;i++){
    const s=sampleCompiledRoute(path,Math.min(path.totalLength-10,90+i*72));
    let placed=false;
    for(const offset of [38,55,75,95,120]){
     for(const side of [1,-1]){
      const x=s.x+s.rx*side*offset,z=s.z+s.rz*side*offset;
      if(!this.grazingGround(x,z,9)||this.animalSheep.some(o=>Math.hypot(x-o.root.position.x,z-o.root.position.z)<14))continue;
      const sheep=sheepActor();sheep.root.position.set(x,Math.max(.45,this.walkSurface(x,z)),z);sheep.root.rotation.y=i*2.4;sheep.root.visible=false;this.scene.add(sheep.root);this.animalSheep.push(sheep);this.sheepHomes.set(sheep,{x,z,phase:i*2.399});placed=true;break;
     }
     if(placed)break;
    }
   }
  }
  private enterAnimal(){
   const a=this.animalTarget;if(this.purchase||this.leisureSeat||this.cruiseRide||!a||this.animal||!a.root.visible||this.gameState!=='playing'||this.activeRoute.mode!=='freeroam'||this.inShop||this.flying||this.occupiedBoat||this.busService?.mode||Math.hypot(a.root.position.x-this.playerX,a.root.position.z-this.playerZ)>14){this.animalTarget=null;return false;}
   this.humanReturn={x:this.playerX,y:this.playerY,z:this.playerZ,yaw:this.playerHeading,water:this.waterMode};
   this.animal=new AnimalPlayer(a,{wet:(x,z)=>this.region.isInWater(x,z)&&this.deckHeightAt(x,z)===-Infinity,floor:(x,z)=>Math.max(.45,this.walkSurface(x,z),this.deckHeightAt(x,z)),solid:(x,z,r)=>this.solidTop(x,z,r),blocked:(x,z,y,r)=>Number.isFinite(this.solidTop(x,z,r))&&this.solidTop(x,z,r)>y+.05||!!this.busService?.blocks(x,z,y)||!!this.waterheadLife?.contains(x,z)&&y<11,ripple:(x,z,r)=>this.waterRipples?.emit(x,z,r)});
   this.animalTarget=null;this.runner.root.visible=false;this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;this.flightVertical=0;this.exploreFirst=false;this.explorePitch=0;this.exploreYaw=this.animal.yaw;this.animalLookHeld=false;this.animalLookHold=0;this.animalInputBearing=null;this.animalCameraDistance=3.2;this.updateAnimal(0);this.setCallout('Playing as '+this.animal.p.label);this.pushHudSnapshot();return true;
  }
  public exitAnimal(notify=true){if(!this.animal)return;this.animal.release();this.animal=null;this.animalTarget=null;this.animalLookHeld=false;this.animalLookHold=0;this.animalInputBearing=null;const p=this.humanReturn;this.humanReturn=null;if(p){this.playerX=p.x;this.playerY=p.y;this.playerZ=p.z;this.playerHeading=this.exploreYaw=p.yaw;this.runner.root.position.set(p.x,p.y,p.z);this.runner.root.rotation.y=p.yaw;}
   this.runner.root.visible=true;this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;this.flightVertical=0;this.exploreSpeed=0;this.playerVy=0;this.flying=false;this.waterMode=p?.water??'land';this.isGrounded=this.waterMode==='land';this.exploreFirst=false;
   if(notify){this.setCallout('Returned to your character');this.updateChaseCamera(.04,0);this.pushHudSnapshot();}}
  public feedAnimal(){this.animal?.toggleFeed();this.pushHudSnapshot();}
  private updateAnimal(dt:number){
   if(this.calloutTimer>0){this.calloutTimer-=dt;if(this.calloutTimer<=0)this.actionCallout='';}
   const a=this.animal!;let steer=this.virtualSteer;if(this.keysHeld.has('KeyA')||this.keysHeld.has('ArrowLeft'))steer--;if(this.keysHeld.has('KeyD')||this.keysHeld.has('ArrowRight'))steer++;
   steer=THREE.MathUtils.clamp(steer,-1,1);
   const throttle=this.exploreThrottle(),strength=Math.hypot(steer,throttle);
   if(strength<.08)this.animalInputBearing=null;
   else if(this.animalInputBearing===null)this.animalInputBearing=this.exploreYaw;
   a.update(dt,steer,throttle,this.animalInputBearing??this.exploreYaw,this.explorePace!=='walk'||this.shiftHeld(),THREE.MathUtils.clamp(this.flightVertical+(this.keysHeld.has('Space')?1:0)-(this.keysHeld.has('KeyQ')?1:0),-1,1));
   this.playerX=a.x;this.playerY=a.y;this.playerZ=a.z;this.playerHeading=a.yaw;this.exploreSpeed=a.speed;this.waterMode=a.wet?'swimming':'land';this.isGrounded=!a.air;this.runner.root.visible=false;
   const view=animalCameraFollow(this.exploreYaw,this.explorePitch,a.yaw,this.animalLookHold,this.animalLookHeld,dt);
   this.exploreYaw=view.yaw;this.explorePitch=view.pitch;this.animalLookHold=view.hold;
   const targetDistance=a.air?5.6+Math.min(1.1,a.actualSpeed*.06):3.2+Math.min(.6,a.actualSpeed*.08);
   this.animalCameraDistance+=(targetDistance-this.animalCameraDistance)*(1-Math.exp(-dt*4));
   const back=this.animalCameraDistance,eye=a.p.eye,fx=-Math.sin(this.exploreYaw),fz=-Math.cos(this.exploreYaw);
   const pitch=THREE.MathUtils.clamp(this.explorePitch,-.60,.70),horizontal=back*Math.cos(pitch);
   const origin={x:a.x,y:a.y+eye,z:a.z};
   const target={x:a.x-fx*horizontal,y:origin.y+(a.air?1.0:1.05)-back*Math.sin(pitch),z:a.z-fz*horizontal};
   const safe=cameraFraction(origin,target,(x,z)=>Math.max(this.solidTop(x,z,CAMERA_RADIUS),this.region.isInWater(x,z)?-.08:this.terrainSurface(x,z)));
   this.camera.position.set(origin.x+(target.x-origin.x)*safe,Math.max(.35,origin.y+(target.y-origin.y)*safe),origin.z+(target.z-origin.z)*safe);
   this.camera.lookAt(a.x+fx*(a.air?1.5:.55),a.y+eye*.75+Math.tan(pitch)*.7,a.z+fz*(a.air?1.5:.55));
   void this.updateChunkStreaming(a.x,a.z,false);this.hudThrottleTimer+=dt;if(this.hudThrottleTimer>=.08){this.hudThrottleTimer=0;this.pushHudSnapshot();}
  }
  private canSwitchCharacter(){return !this.purchase&&!this.leisureSeat&&!this.cruiseRide&&!this.parasail&&!this.animal&&this.gameState==='playing'&&this.activeRoute.mode==='freeroam'&&!this.flying&&!this.inShop&&!this.occupiedBoat&&!this.busService?.mode&&this.waterMode==='land'&&this.isGrounded&&!!this.pedestrians?.attendant.canSwitch(this.playerX,this.playerZ,this.playerY);}
  private characterSwitchMarker(){
   if(this.animalTarget&&!this.animal){const a=this.animalTarget;if(!a.root.visible||Math.hypot(a.root.position.x-this.playerX,a.root.position.z-this.playerZ)>14){this.animalTarget=null;return undefined;}const pos=a.root.position.clone();pos.y+=ANIMALS[a.kind].eye+.35;return this.projectAnimalMarker(pos,ANIMALS[a.kind].label);}
   if(!this.canSwitchCharacter()||!this.pedestrians)return undefined;
   const npc=this.pedestrians.attendant;
   const pos=npc.root.position.clone();pos.y=Math.max(.45,this.walkSurface(pos.x,pos.z))+2.12;
   this.camera.updateMatrixWorld(true);const view=pos.clone().applyMatrix4(this.camera.matrixWorldInverse);if(view.z>=0)return undefined;
   pos.project(this.camera);if(pos.z<-1||pos.z>1||Math.abs(pos.x)>.91||Math.abs(pos.y)>.88)return undefined;
   return {x:(pos.x+1)*50,y:(1-pos.y)*50,target:this.attendantSelected?'Rowan':'Boat attendant'};
  }
  public switchCharacter():boolean{
   if(this.animalTarget)return this.enterAnimal();
   if(!this.canSwitchCharacter()||!this.pedestrians)return false;
   const npc=this.pedestrians.attendant,old=this.runner;
   const next=this.attendantSelected?this.originalRunner:npc.makePlayable(this.textures.contactShadowMap);
   if(!next.root.parent)this.scene.add(next.root);
   this.attendantSelected=!this.attendantSelected;
   npc.setReplacement(this.attendantSelected?this.originalRunner:null);
   old.root.visible=false;this.runner=next;
   next.root.position.set(this.playerX,this.playerY,this.playerZ);next.root.rotation.set(0,this.playerHeading,0);next.root.visible=true;
   next.bodyPivot.position.y=.84;next.bodyPivot.rotation.set(0,0,0);next.bodyPivot.scale.setScalar(1);
   for(const part of [next.headGroup,next.leftArm,next.rightArm,next.leftLeg,next.rightLeg])part.rotation.set(0,0,0);
   next.flightSuit.visible=false;next.contactShadow.visible=true;next.contactShadow.position.y=.02;
   this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;this.touchAccelerator=false;this.playerVy=0;this.exploreSpeed=0;
   this.exploreFirst=false;this.setCallout(this.attendantSelected?'Playing as the boat attendant':'Playing as Rowan');this.pushHudSnapshot();return true;
  }
  private canTalkAttendant(){return !this.purchase&&!this.leisureSeat&&!this.cruiseRide&&!this.parasail&&!this.animal&&this.gameState==='playing'&&this.activeRoute.mode==='freeroam'&&!this.flying&&!this.inShop&&!this.occupiedBoat&&!this.busService?.mode&&this.waterMode==='land'&&!!this.pedestrians?.attendant.canTalk(this.playerX,this.playerZ,this.playerY);}
  public talkAttendant(){if(!this.canTalkAttendant()||!this.pedestrians)return false;this.setCallout(this.pedestrians.attendant.talk());this.calloutTimer=6;this.pushHudSnapshot();return true;}
  public startParasailing():boolean{
    if(!this.canTalkAttendant()||this.attendantSelected||!this.pedestrians)return false;
    const boats=this.rowBoats.filter(b=>b.kind==='motorboat'&&Math.hypot(b.x-this.playerX,b.z-this.playerZ)<95).sort((a,b)=>Math.hypot(a.x-this.playerX,a.z-this.playerZ)-Math.hypot(b.x-this.playerX,b.z-this.playerZ));
    for(const boat of boats){
      const plan=planFlight(boat,(x,z)=>this.region.isInWater(x,z)&&this.deckHeightAt(x,z)===-Infinity&&!this.waterheadLife?.contains(x,z)&&!this.rowBoats.some(other=>other!==boat&&boatContains(other,other.kind,x,z))&&!Number.isFinite(this.solidTop(x,z,.15)));
      if(!plan)continue;
      const shore={x:this.playerX,y:this.playerY,z:this.playerZ,yaw:this.playerHeading};
      this.parasail={boat,plan,state:createFlight(plan),visual:new ParasailVisual(this.scene),shore};
      this.animalTarget=null;this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;this.touchAccelerator=false;this.exploreJumpPresses=0;this.exploreJumpCount=0;this.playerVy=0;this.flying=false;this.waterMode='land';this.exploreFirst=false;this.explorePitch=0;this.exploreYaw=plan.yaw;this.isGrounded=false;this.sound.unlock();
      this.setCallout('Parasailing · harness and tow line ready');this.updateParasailing(0,0);this.pushHudSnapshot();return true;
    }
    this.setCallout('Parasailing unavailable · no clear water corridor');this.calloutTimer=4;this.pushHudSnapshot();return false;
  }
  public returnParasailing(){if(!this.parasail)return;this.parasail.state=requestReturn(this.parasail.state);this.setCallout('Return requested · the attendant will reel you in');this.calloutTimer=3;this.pushHudSnapshot();}
  private endParasailing(complete:boolean){
    const m=this.parasail;if(!m)return;this.parasail=null;m.visual.dispose();m.boat.speed=0;
    this.pedestrians?.attendant.setBoatDriver(null);this.runner.contactShadow.visible=true;this.runner.root.rotation.set(0,m.shore.yaw,0);
    for(const part of [this.runner.leftArm,this.runner.rightArm,this.runner.leftLeg,this.runner.rightLeg])part.rotation.set(0,0,0);
    this.playerX=m.shore.x;this.playerY=m.shore.y;this.playerZ=m.shore.z;this.playerHeading=this.exploreYaw=m.shore.yaw;this.runner.root.position.set(this.playerX,this.playerY,this.playerZ);
    this.runner.root.visible=true;this.exploreFirst=false;this.explorePitch=0;this.exploreSpeed=0;this.playerVy=0;this.isGrounded=true;this.waterMode='land';this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;this.touchAccelerator=false;
    if(complete){this.setCallout(m.state.interrupted?'Parasailing ended · water corridor obstructed':'Parasailing Experience complete');this.calloutTimer=4;this.updateChaseCamera(.04,0);this.pushHudSnapshot();}
  }
  private updateParasailing(dt:number,steer:number){
    const m=this.parasail;if(!m)return;
    const old={x:m.boat.x,z:m.boat.z};
    m.state=stepFlight(m.plan,m.state,dt,steer,(x,z)=>this.boatWaterAt(x,z)&&!Number.isFinite(this.solidTop(x,z,.12)));
    Object.assign(m.boat,boatPose(m.plan,m.state));
    animateBoat(m.boat,this.elapsedTime,dt,true);
    if(m.state.phase==='completed'){this.endParasailing(true);return;}
    const pose=passengerPose(m.boat,m.state);
    this.playerX=pose.x;this.playerY=pose.y+m.boat.root.position.y*(1-m.state.extension);this.playerZ=pose.z;this.playerHeading=m.boat.yaw;this.exploreSpeed=m.boat.speed;this.totalDistanceM+=Math.hypot(old.x-m.boat.x,old.z-m.boat.z);
    this.runner.root.position.set(this.playerX,this.playerY,this.playerZ);this.runner.root.rotation.set(0,this.playerHeading,pose.roll);this.runner.root.visible=true;this.runner.contactShadow.visible=false;
    animateRunnerRig(this.runner,{stridePhase:0,speedMps:0,isAirborne:false,isSliding:false,isGrinding:false,steerTilt:0,squashY:1,time:this.elapsedTime,dt,waterMode:'land'});
    const airborneBlend=THREE.MathUtils.smoothstep(m.state.extension,.015,.20);
     this.runner.bodyPivot.position.y=THREE.MathUtils.lerp(.12,.88,airborneBlend);
     this.runner.bodyPivot.rotation.set(0,0,0);
     this.runner.leftArm.rotation.set(THREE.MathUtils.lerp(.45,-.35,airborneBlend),0,.85*airborneBlend);this.runner.rightArm.rotation.set(THREE.MathUtils.lerp(.45,-.35,airborneBlend),0,-.85*airborneBlend);
    this.runner.leftLeg.rotation.set(THREE.MathUtils.lerp(1.12,.22,airborneBlend),0,0);this.runner.rightLeg.rotation.copy(this.runner.leftLeg.rotation);
    // Hip .80m above rig origin; seat surface .46m above hull.
     const driver=m.boat.hull.localToWorld(new THREE.Vector3(.35,-.34,.20));this.pedestrians?.attendant.setBoatDriver(driver,m.boat.yaw+Math.PI);
    m.visual.update(m.boat,m.state,this.runner.root.position,pose.roll,this.exploreFirst,this.elapsedTime);
    this.isGrounded=m.state.extension<.035;
    this.waterEffectTimer-=dt;if(m.boat.speed>.3&&this.waterEffectTimer<=0){this.waterEffectTimer=.18;const sx=m.boat.x+Math.sin(m.boat.yaw)*2.8,sz=m.boat.z+Math.cos(m.boat.yaw)*2.8;if(this.region.isInWater(sx,sz)){this.waterRipples?.emit(sx,sz,2.2,.60,m.boat.yaw);this.emitParticles(sx,.055,sz,2,0xd5e8eb,.45);}}
    this.sound.setShoreFactor(1);this.sound.setGameplayState(true,m.boat.speed,false);this.updateChaseCamera(dt,this.exploreSpeed);void this.updateChunkStreaming(m.boat.x,m.boat.z,false);
    this.hudThrottleTimer+=dt;if(this.hudThrottleTimer>=.08){this.hudThrottleTimer=0;this.pushHudSnapshot();}
  }
  private canBoardBus(){return !this.cruiseRide&&!this.parasail&&!this.animal&&!this.busService?.mode&&!this.flying&&!this.inShop&&!this.occupiedBoat&&this.waterMode==='land'&&this.activeRoute.mode==='freeroam'&&!!this.busService?.nearby(this.playerX,this.playerZ,this.playerY);}
  public interactBus():boolean{if(this.purchase||this.leisureSeat||this.animal||this.parasail)return false;
    const bus=this.busService;if(!bus||this.gameState!=='playing'||this.activeRoute.mode!=='freeroam')return false;
    if(bus.mode){const q=bus.leave();if(!q){this.setCallout('Stop the bus before leaving');return true;}this.playerX=q.x;this.playerZ=q.z;this.playerY=Math.max(.45,this.walkSurface(q.x,q.z))+.04;this.setCallout('Left bus');}
    else{if(!this.canBoardBus()||!bus.board(this.playerX,this.playerZ,this.playerY))return false;this.exploreFirst=false;this.explorePitch=0;this.exploreYaw=bus.seat!.yaw;this.setCallout('599 · Upper deck passenger');}
    this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;this.touchAccelerator=false;this.playerVy=0;this.exploreSpeed=0;this.pushHudSnapshot();return true;
  }
  public takeBusWheel(){if(this.busService?.takeWheel()){this.exploreFirst=false;this.explorePitch=0;this.exploreYaw=this.busService.seat!.yaw;this.keysHeld.clear();this.virtualSteer=0;this.touchAdvance=0;this.touchAccelerator=false;this.setCallout('Driver · throttle and steer');this.pushHudSnapshot();}else this.setCallout('Take the wheel when stopped');}
  private updateBus(dt:number,steer:number){
    const bus=this.busService!;const old=bus.seat!;bus.update(dt,this.playerX,this.playerZ,this.vehicleThrottle(),steer,this.accelerating());const p=bus.seat!;
    this.exploreYaw+=Math.atan2(Math.sin(p.yaw-old.yaw),Math.cos(p.yaw-old.yaw));
    this.playerX=p.x;this.playerY=p.y;this.playerZ=p.z;this.playerHeading=p.yaw;this.exploreSpeed=Math.abs(bus.speed);this.totalDistanceM+=Math.hypot(p.x-old.x,p.z-old.z);
    this.runner.root.position.set(p.x,p.y,p.z);this.runner.root.rotation.y=p.yaw;animateRunnerRig(this.runner,{stridePhase:0,speedMps:0,isAirborne:false,isSliding:false,isGrinding:false,steerTilt:0,squashY:1,time:this.elapsedTime,dt,waterMode:'rowing'});
    this.runner.root.visible=bus.mode==='passenger';this.sound.setGameplayState(true,0,false);this.updateChaseCamera(dt,this.exploreSpeed);void this.updateChunkStreaming(p.x,p.z,false);
    this.hudThrottleTimer+=dt;if(this.hudThrottleTimer>=.08){this.hudThrottleTimer=0;this.pushHudSnapshot();}
  }
  private nearPicnicEntrance(){
    if(!this.leisureAvailable()||this.purchase||this.leisureSeat||this.picnicLoading)return false;
    const shop=this.loadedChunks.get('0_-1')?.picnic;if(!shop)return false;
    const q=shop.frame.local(this.playerX,this.playerZ);
    return Math.abs(q.u-shop.frame.width/2)<1.35&&q.d> -3.9&&q.d<.25&&Math.abs(this.playerY-shop.base)<1;
  }
  private nearShopDoor(): boolean {
    if(this.nearPicnicEntrance())return true;
    const stop = navigation.stops.find(place => place.id === 'black-sheep')!;
    return !this.cruiseRide && !this.parasail && this.activeRoute.mode === 'freeroam' && !this.flying && !this.busService?.mode && this.waterMode==='land'
      && Math.hypot(this.playerX - stop.spawn[0], this.playerZ - stop.spawn[1]) < 6;
  }

  private enterPicnic(buying:boolean) {
    const controller=new AbortController();
    this.picnicLoading=controller;
    this.picnicView={yaw:this.exploreYaw,pitch:this.explorePitch,first:this.exploreFirst};
    if(buying)this.purchase={t:0,inside:false,received:false};
    this.onWindowBlur();this.setCallout('Entering Lakeside Picnic…');this.pushHudSnapshot();
    void createLakesidePicnicInterior(this.scene.environment,this.textures.contactShadowMap,controller.signal).then(room=>{
      if(controller.signal.aborted||this.disposed||this.contextLost||this.picnicLoading!==controller||this.gameState!=='playing'){room.dispose();return;}
      this.shop=room;this.picnicRoom=room;this.shopKind='lakeside-picnic';this.inShop=true;this.picnicCameraNear=this.camera.near;this.camera.near=PICNIC_NEAR_CLIP;this.camera.updateProjectionMatrix();this.updateTextureQuality(room.scene);
      if(buying||this.iceRemaining>0)room.setIceOrder(this.iceOrder);
      this.shopPosition.set(PICNIC_ENTRY[0],1.64,PICNIC_ENTRY[1]);
      this.exploreYaw=0;this.explorePitch=0;this.exploreSpeed=0;
      this.onWindowBlur();this.camera.position.copy(this.shopPosition);this.camera.lookAt(0,1.64,-1.62);
      this.setCallout('Lakeside Picnic');
    }).catch(error=>{
      if(!controller.signal.aborted){console.warn('Lakeside Picnic interior',error);this.setCallout('Shop unavailable');}
    }).finally(()=>{
      if(this.picnicLoading!==controller)return;
      this.picnicLoading=undefined;
      if(!this.inShop){this.picnicView=null;this.purchase=null;}
      this.pushHudSnapshot();
    });
  }
  private exitPicnic(){
    const view=this.picnicView;
    this.leaveShop();this.onWindowBlur();
    if(view){this.exploreYaw=view.yaw;this.explorePitch=view.pitch;this.exploreFirst=view.first;}
    this.camera.fov=62;this.camera.updateProjectionMatrix();
    this.updateChaseCamera(.25,0);
  }
  private picnicDoorMarker(){
    if(!this.nearPicnicEntrance()||this.businessPanel||this.guide)return undefined;
    const shop=this.loadedChunks.get('0_-1')?.picnic;
    if(!shop||shop.frame.local(this.camera.position.x,this.camera.position.z).d>0)return undefined;
    const p=shop.frame.at(shop.frame.width/2,-.12);
    const pos=new THREE.Vector3(p.x,shop.base+1.94,p.z);
    this.camera.updateMatrixWorld(true);
    if(pos.clone().applyMatrix4(this.camera.matrixWorldInverse).z>=0)return undefined;
    pos.project(this.camera);
    if(pos.z<-1||pos.z>1||Math.abs(pos.x)>.82||Math.abs(pos.y)>.81)return undefined;
    return {x:(pos.x+1)*50,y:(1-pos.y)*50};
  }
  private picnicShelfMarker(){
    if(this.shopKind!=='lakeside-picnic'||this.purchase||this.businessPanel||this.gameState!=='playing')return undefined;
    const anchors=[...PICNIC_ENTRANCE_DISPLAYS.map(d=>({x:(d.left+d.right)/2,y:d.height-.34,z:d.front-.04,section:d.section})),{...PICNIC_TREATS_ANCHOR,section:'mint'},{x:3.60,y:1.45,z:-1.45,section:'toys'},{x:3.55,y:1.45,z:-3.45,section:'gifts'},{x:-.45,y:1.55,z:-3.40,section:'drinks'},{x:-3.22,y:1.40,z:-2.35,section:'coffee'},{x:2.85,y:1.30,z:-3.45,section:'treats'}];
    this.camera.updateMatrixWorld(true);
    let best:{x:number;y:number;section:string;score:number}|undefined;
    for(const a of anchors){
      if(Math.hypot(this.shopPosition.x-a.x,this.shopPosition.z-a.z)>3.2)continue;
      const p=new THREE.Vector3(a.x,a.y,a.z);
      if(p.clone().applyMatrix4(this.camera.matrixWorldInverse).z>=0)continue;
      p.project(this.camera);
      if(p.z>=-1&&p.z<=1&&Math.abs(p.x)<.87&&Math.abs(p.y)<.84){const score=Math.hypot(p.x,p.y)*2+Math.hypot(this.shopPosition.x-a.x,this.shopPosition.z-a.z)*.18;if(!best||score<best.score)best={x:(p.x+1)*50,y:(1-p.y)*50,section:a.section,score};}
    }
    return best?{x:best.x,y:best.y,section:best.section}:undefined;
  }
  private canOrderInside(){return this.shopKind==='lakeside-picnic'&&!this.purchase&&!this.businessPanel&&this.iceRemaining<=0&&this.gameState==='playing'&&Math.hypot(this.shopPosition.x+1.64,this.shopPosition.z-PICNIC_COUNTER_AISLE_Z)<1.05&&!!picnicApproachPath(this.shopPosition.x,this.shopPosition.z);}
  public orderIceCream(order:IceOrder){
    if(!validIceOrder(order)||this.iceRemaining>0)return false;
    if(!this.canOrderInside()&&!this.nearbyPicnic())return false;
    this.iceOrder={flavours:[...order.flavours],vessel:order.vessel};
    this.ice??=createIceCream(this.iceOrder);this.ice.setOrder(this.iceOrder,true);
    if(this.canOrderInside()){
      this.picnicRoom?.setIceOrder(this.iceOrder);
      const path=picnicApproachPath(this.shopPosition.x,this.shopPosition.z);if(!path)return false;
      this.purchase={t:1.49,path,inside:true,received:false};
      this.onWindowBlur();this.pushHudSnapshot();
    }else this.enterPicnic(true);
    return true;
  }
  public toggleShop(): void {
    if(this.purchase||this.leisureSeat||this.animal)return;
    if(this.picnicLoading){this.leaveShop();this.actionCallout='';this.calloutTimer=0;this.pushHudSnapshot();return;}
    if (this.gameState !== 'playing' || (!this.inShop && !this.nearShopDoor())) return;
    if(this.shopKind==='lakeside-picnic'){
      this.exitPicnic();this.pushHudSnapshot();return;
    }
    if(!this.inShop&&this.nearPicnicEntrance()){
      this.enterPicnic(false);return;
    }
    if(this.inShop){
      this.leaveShop();this.playerHeading=Math.PI/2;
      this.camera.fov=62;this.camera.updateProjectionMatrix();
    }else{
      this.shop=createBlackSheepInterior(this.scene.environment);
      this.shopKind='black-sheep';this.inShop=true;
      this.shopPosition.set(0,1.64,4.10);this.playerHeading=0;
    }
    this.keysHeld.clear();
    this.exploreJumpPresses=0;this.exploreJumpCount=0;this.jumpBufferTimer=0;this.coyoteTimer=0;
    this.touchAdvance=0;this.touchAccelerator=false;this.virtualSteer=0;
    this.explorePitch=0;this.exploreYaw=this.playerHeading;this.exploreSpeed=0;
    this.pushHudSnapshot();
  }

  private exploreThrottle(): number {
    return THREE.MathUtils.clamp(this.touchAdvance
      + (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0)
      - (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0), -1, 1);
  }

  private updateShop(dt: number, steer: number): void {
    if (!this.shop) return;
    const move=cameraRelative(steer,this.exploreThrottle(),this.exploreYaw);
    const oldX=this.shopPosition.x,oldZ=this.shopPosition.z;
    const next=slideMove(oldX,oldZ,move.x*1.55*dt,move.z*1.55*dt,(x,z)=>!this.shop!.available(x,z));
    this.shopPosition.x=next.x;this.shopPosition.z=next.z;
    this.exploreSpeed=Math.hypot(next.x-oldX,next.z-oldZ)/Math.max(dt,.001);
    this.picnicRoom?.update(dt,this.elapsedTime,this.shopPosition.x,this.shopPosition.z);
    this.camera.position.copy(this.shopPosition);
    this.camera.lookAt(this.shopPosition.x-Math.sin(this.exploreYaw),this.shopPosition.y+Math.tan(this.explorePitch),this.shopPosition.z-Math.cos(this.exploreYaw));
    this.picnicRoom?.holdIce(this.camera,this.iceRemaining>0?Math.max(.04,this.iceRemaining/ICE_SECONDS)**.5:0);
    this.sound.setGameplayState(true,this.exploreSpeed,false);
    this.hudThrottleTimer+=dt;
    if(this.hudThrottleTimer>=.08){this.hudThrottleTimer=0;this.pushHudSnapshot();}
  }

  private prepareRoute(route: RouteDefinition, prevRecord?: RouteRecord): void {
    this.endParasailing(false);this.exitAnimal(false);this.animalTarget=null;
    this.prevRecord = prevRecord;
    this.releaseBoat();this.cruiseRide=null;this.busService?.reset();this.leaveShop();
    this.exploreYaw = 0;
    this.explorePitch = 0;
    this.exploreSpeed = 0;
    this.touchAdvance=0;this.touchAccelerator=false;
    this.virtualSteer = 0;
    this.routePropsGroup.visible = route.mode === 'sprint';
    this.scoring = createInitialScoringState();
    this.runElapsedSec = 0;
    this.totalDistanceM = 0;
    this.routeDist = 0;
    this.laneOffset = 0;
    this.targetLaneVelocity = 0;
    this.playerVy = 0;
    this.exploreJumpPresses=0;this.exploreJumpCount=0;this.exploreJumpStartY=0;this.flying=false;this.flightVertical=0;
    this.jumpBufferTimer=0;this.coyoteTimer=0;
    this.isGrounded = true;
    this.isGrinding = false;
    this.slideTimer = 0;
    this.invulnTimer = 0;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.actionCallout = '';
    this.calloutTimer = 0;

    this.clearRouteProps();
    this.sheep = [];

    const startSample = sampleCompiledRoute(this.compiledRoute, 0);
    const groundY = Math.max(0.5, this.region.getTerrainHeight(startSample.x, startSample.z));
    this.playerX = startSample.x;
    this.playerZ = startSample.z;
    this.playerY = groundY;
    this.playerHeading = Math.atan2(-startSample.tx, -startSample.tz);
    this.exploreYaw = this.playerHeading;
    this.runner.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.runner.root.rotation.y = this.playerHeading;

    // Anchor chase camera directly behind the runner at route start so sky-drop swoops cleanly down-road
    const fx = -Math.sin(this.playerHeading);
    const fz = -Math.cos(this.playerHeading);
    this.camPos.set(this.playerX - fx * 7.5, this.playerY + 14.0, this.playerZ - fz * 7.5);
    this.camLook.set(this.playerX + fx * 15, this.playerY + 1.8, this.playerZ + fz * 15);
    if (route.mode === 'freeroam') this.camPos.y = this.playerY + 2.7;

    if (route.mode === 'sprint') {
      this.populateSprintCourse();
    }
    this.pushHudSnapshot();
  }

  private clearRouteProps(){
    // Bus models own their geometry, materials and textures; release them first.
    for(const v of this.traffic)v.bus?.dispose();
    const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();
    const collect=(o:THREE.Object3D)=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}};
    this.routePropsGroup.traverse(collect);this.routeTokenModel?.traverse(collect);
    this.routePropsGroup.clear();this.routeTokenModel=null;
    geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
    this.obstacles=[];this.tokens=[];this.traffic=[];
  }
  private raceToken(){
    this.routeTokenModel??=createCairnTokenModel();
    return this.routeTokenModel.clone(true);
  }
  private populateSprintCourse(): void {
    const total = this.compiledRoute.totalLength;
    let oid = 1;
    let tid = 1;

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.slateStoneMap,
      roughness: 0.85,
    });
    const timberMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.timberPlankMap,
      roughness: 0.72,
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.65,
    });
    const signBannerMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.45,
    });

    // Place parkour features every 48m after an approachable 55m opening stretch
    for (let dist = 55; dist < total - 60; dist += 48) {
      const s = sampleCompiledRoute(this.compiledRoute, dist);
      const yaw = Math.atan2(-s.tx, -s.tz);
      const yBase = Math.max(0.5, this.region.getTerrainHeight(s.x, s.z));
      const width=raceWidth(this.compiledRoute,this.activeRoute.raceSegments,dist,this.activeRoute.corridorHalfWidth);
      const pattern = width<3.4?4:Math.floor(dist / 48) % 5;

      if (pattern === 0) {
        // Grindable Lakeside/Stone Parapet Rail + arc of 4 Cairn Tokens
        const railLen = 22;
        const lane = ((Math.floor(dist / 48)) % 2 === 0 ? -1 : 1) * Math.min(2.4,width-.7);
        const railGroup = new THREE.Group();
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, railLen), railMat);
        bar.position.y = 1.05;
        railGroup.add(bar);
        for (const pz of [-railLen * 0.4, 0, railLen * 0.4]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.24), stoneMat);
          post.position.set(0, 0.52, pz);
          railGroup.add(post);
        }
        const mx = s.x + s.rx * lane;
        const mz = s.z + s.rz * lane;
        railGroup.position.set(mx, yBase, mz);
        railGroup.rotation.y = yaw;
        this.routePropsGroup.add(railGroup);
        this.obstacles.push({
          id: oid++,
          kind: 'rail',
          dist,
          laneOffset: lane,
          width: 1.4,
          height: 1.15,
          length: railLen,
          yBase,
          mesh: railGroup,
          triggered: false,
        });
        for (let k = -1; k <= 2; k++) {
          const ts = sampleCompiledRoute(this.compiledRoute, dist + k * 5);
          const tok = this.raceToken();
          const ty = Math.max(0.5, this.region.getTerrainHeight(ts.x, ts.z)) + 1.2;
          tok.position.set(ts.x + ts.rx * lane, ty, ts.z + ts.rz * lane);
          this.routePropsGroup.add(tok);
          this.tokens.push({ id: tid++, dist: dist + k * 5, laneOffset: lane, y: ty, mesh: tok, collected: false });
        }
      } else if (pattern === 1) {
        // Low Hanging Lakeland Pub/Village Sign Archway -> SLIDE under!
        const lane = 0;
        const arch = new THREE.Group();
        const postL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.35), timberMat);
        postL.position.set(-2.3, 1.6, 0);
        const postR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.35), timberMat);
        postR.position.set(2.3, 1.6, 0);
        const cross = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.15, 0.45), signBannerMat);
        cross.position.set(0, 2.05, 0);
        arch.add(postL, postR, cross);
        arch.position.set(s.x + s.rx * lane, yBase, s.z + s.rz * lane);
        arch.rotation.y = yaw;
        this.routePropsGroup.add(arch);
        this.obstacles.push({
          id: oid++,
          kind: 'sign_arch',
          dist,
          laneOffset: lane,
          width: 4.4,
          height: 1.5, // Clearance bottom height -> must slide!
          length: 1.4,
          yBase,
          mesh: arch,
          triggered: false,
        });
        const tok = this.raceToken();
        tok.position.set(s.x + s.rx * lane, yBase + 0.1, s.z + s.rz * lane);
        this.routePropsGroup.add(tok);
        this.tokens.push({ id: tid++, dist, laneOffset: lane, y: yBase + 0.1, mesh: tok, collected: false });
      } else if (pattern === 2) {
        // Dry-Stone Wall Hurdle -> JUMP / VAULT over!
        const lane = 0;
        const hurdle = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.05, 0.65), stoneMat);
        hurdle.position.set(s.x + s.rx * lane, yBase + 0.52, s.z + s.rz * lane);
        hurdle.rotation.y = yaw;
        hurdle.castShadow = true;
        this.routePropsGroup.add(hurdle);
        this.obstacles.push({
          id: oid++,
          kind: 'hurdle',
          dist,
          laneOffset: lane,
          width: 4.4,
          height: 1.05,
          length: 1.0,
          yBase,
          mesh: hurdle,
          triggered: false,
        });
        const tok = this.raceToken();
        tok.position.set(s.x + s.rx * lane, yBase + 1.55, s.z + s.rz * lane);
        this.routePropsGroup.add(tok);
        this.tokens.push({ id: tid++, dist, laneOffset: lane, y: yBase + 1.55, mesh: tok, collected: false });
      } else if (pattern === 3) {
        // Timber Launch Ramp -> High Vault Arc!
        const lane = 0;
        const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 5.2), timberMat);
        ramp.position.set(s.x, yBase + 0.65, s.z);
        ramp.rotation.y = yaw;
        ramp.rotateX(0.26);
        this.routePropsGroup.add(ramp);
        this.obstacles.push({
          id: oid++,
          kind: 'ramp',
          dist,
          laneOffset: lane,
          width: 3.4,
          height: 1.4,
          length: 5.0,
          yBase,
          mesh: ramp,
          triggered: false,
        });
        for (let k = 1; k <= 3; k++) {
          const ts = sampleCompiledRoute(this.compiledRoute, dist + k * 4.5);
          const ty = Math.max(0.5, this.region.getTerrainHeight(ts.x, ts.z)) + 1.8 + (k === 2 ? 1.0 : 0.4);
          const tok = this.raceToken();
          tok.position.set(ts.x, ty, ts.z);
          this.routePropsGroup.add(tok);
          this.tokens.push({ id: tid++, dist: dist + k * 4.5, laneOffset: lane, y: ty, mesh: tok, collected: false });
        }
      } else {
        // Slalom line of 3 Tokens
        for (let k = 0; k < 3; k++) {
          const td = dist + k * 6;
          const ts = sampleCompiledRoute(this.compiledRoute, td);
          const lane = (k - 1) * Math.min(2.4,raceWidth(this.compiledRoute,this.activeRoute.raceSegments,td,this.activeRoute.corridorHalfWidth)*.75);
          const ty = Math.max(0.5, this.region.getTerrainHeight(ts.x, ts.z)) + 0.3;
          const tok = this.raceToken();
          tok.position.set(ts.x + ts.rx * lane, ty, ts.z + ts.rz * lane);
          this.routePropsGroup.add(tok);
          this.tokens.push({ id: tid++, dist: td, laneOffset: lane, y: ty, mesh: tok, collected: false });
        }
      }
    }

    // Finish Banner Archway at route end
    const fin = sampleCompiledRoute(this.compiledRoute, total);
    const finY = Math.max(0.5, this.region.getTerrainHeight(fin.x, fin.z));

    const finArch = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.4 });
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.2, 10), pMat);
    pL.position.set(-5.5, 3.1, 0);
    const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.2, 10), pMat);
    pR.position.set(5.5, 3.1, 0);
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 1.4, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, emissive: 0x0d9488, emissiveIntensity: 0.4 }),
    );
    banner.position.set(0, 5.6, 0);
    finArch.add(pL, pR, banner);
    finArch.position.set(fin.x, finY, fin.z);
    finArch.rotation.y = Math.atan2(-fin.tx, -fin.tz);
    this.routePropsGroup.add(finArch);

    // British Left-Hand Traffic (Stagecoach Buses & Defenders)
    const numVehicles = Math.min(this.mobileDevice?10:24,Math.max(6, Math.floor(total / 210)));
    for (let i = 0; i < numVehicles; i++) {
      const isBus = i % 3 === 0;
      const dir: 1 | -1 = i % 2 === 0 ? -1 : 1; // -1 oncoming on right side (UK LHT), +1 same direction on left
      const lane = 0;
      const dist = 130 + (i / numVehicles) * (total - 200);
      const bus=isBus?makeBus():undefined;
      const mesh=bus?.root??createDefenderModel(i % 2 === 0 ? 0x3f6212 : 0x334155);mesh.visible=false;
      this.routePropsGroup.add(mesh);
      this.traffic.push({
        mesh,
        dist,
        laneOffset: lane,
        speedMps: isBus ? 9.5 : 12.5,
        direction: dir,
        halfW: isBus ? 1.25 : 1.0,
        halfL: isBus ? 5.1 : 2.1,
        nearMissed: false,bus,
      });
    }

    // No automatic livestock alongside sprint carriageways.

  }

  private populateExplorerTokens(): void {
    // Place Cairn Tokens at major Windermere settlements so explorers have discovery targets
    const settlements = this.region.manifest?.settlements ?? [];
    let tid = 1;
    for (const s of settlements) {
      const ty = Math.max(0.6, this.region.getTerrainHeight(s.x, s.z)) + 0.5;
      const tok = this.raceToken();
      tok.position.set(s.x, ty, s.z);
      tok.scale.setScalar(1.4);
      this.routePropsGroup.add(tok);
      this.tokens.push({ id: tid++, dist: 0, laneOffset: 0, y: ty, mesh: tok, collected: false });
    }
  }

  private async updateChunkStreaming(x: number, z: number, immediate = false): Promise<void> {
    const [cx, cz] = this.region.getChunkKeyForWorld(x, z);
    const now=performance.now();
    const changed=cx!==this.streamCenter[0]||cz!==this.streamCenter[1];
    if(!immediate&&!changed&&now-this.lastStreamingCheck<200)return;
    this.lastStreamingCheck=now;this.streamCenter=[cx,cz];
    const radius=this.chunkRadius();
    const tasks: Array<Promise<void>> = [];
    const retention=this.mobileDevice?radius:radius+1;
    const networkLimit=streamLimit(this.getConnection(),immediate,this.mobileDevice);
    // Evict before allocating a new region, not afterwards.
    for(const [key,built] of this.loadedChunks){const [bx,bz]=key.split('_').map(Number);if(Math.abs(bx-cx)>retention||Math.abs(bz-cz)>retention){this.scene.remove(built.group);built.dispose();this.loadedChunks.delete(key);}}
    this.region.evictDistantChunks(cx,cz,retention+1);

    const offsets:Array<[number,number]>=[];
    for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++)offsets.push([dx,dz]);
    offsets.sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1]);
    for(const [dx,dz] of offsets){
        if(!immediate&&this.loadingChunkKeys.size>=networkLimit)break;
        if(immediate&&tasks.length>=networkLimit)break;
        const kx = cx + dx;
        const kz = cz + dz;
        const key = `${kx}_${kz}`;
        if(this.loadedChunks.has(key))continue;
        const existing=this.chunkTasks.get(key);if(existing){if(immediate)tasks.push(existing);continue;}
        if(immediate&&tasks.length>=networkLimit)break;

        this.loadingChunkKeys.add(key);
        const task = this.region
          .ensureChunk(kx, kz)
          .then((chunkData) => {
            if (this.disposed||this.contextLost||Math.abs(kx-this.streamCenter[0])>this.chunkRadius()+(this.mobileDevice?0:1)||Math.abs(kz-this.streamCenter[1])>this.chunkRadius()+(this.mobileDevice?0:1)) return;
            const built = buildChunkGroup(
              chunkData,
              this.region.terrain,
              this.region.lake,
              this.materials,
              this.buildingAssets,
              this.terrainSurface,
              qualityProfile(this.effectiveQuality()).detail,
            );
            this.updateTextureQuality(built.group);
            this.loadedChunks.set(key, built);
            this.scene.add(built.group);
          })
          .finally(() => {
            this.loadingChunkKeys.delete(key);this.chunkTasks.delete(key);
          });
        this.chunkTasks.set(key,task);
        tasks.push(task);
    }

    // Evict distant chunks to keep memory bounded
    for (const [key, built] of this.loadedChunks.entries()) {
      const [bx, bz] = key.split('_').map(Number);
      if (Math.abs(bx - cx) > radius + 1 || Math.abs(bz - cz) > radius + 1) {
        this.scene.remove(built.group);
        built.dispose();
        this.loadedChunks.delete(key);
      }
    }
    this.region.evictDistantChunks(cx, cz, radius + 2);

    if (immediate && tasks.length > 0) {
      await Promise.all(tasks);
    }else if(tasks.length){void Promise.allSettled(tasks);}
  }

  private cancelFrame(){
    cancelAnimationFrame(this.frameId);clearTimeout(this.frameId);this.frameId=0;
    if(this.frameSync&&this.renderer&&!this.renderer.getContext().isContextLost())(this.renderer.getContext() as WebGL2RenderingContext).deleteSync(this.frameSync);
    this.frameSync=null;
  }
  private scheduleNextFrame(): void {
    if(this.disposed||this.contextLost||document.hidden||this.frameId)return;
    const frame=()=>{this.frameId=0;this.tick();};
    if(!this.isSoftwareGl){this.frameId=requestAnimationFrame(frame);return;}
    const gl=this.renderer.getContext() as WebGL2RenderingContext;
    if(gl.isContextLost())return;
    this.frameSync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
    const poll=()=>{
      this.frameId=0;
      if(this.disposed||this.contextLost||document.hidden||gl.isContextLost()){this.cancelFrame();return;}
      if(this.frameSync&&gl.getSyncParameter(this.frameSync,gl.SYNC_STATUS)===gl.UNSIGNALED){this.frameId=window.setTimeout(poll,5);return;}
      if(this.frameSync)gl.deleteSync(this.frameSync);this.frameSync=null;
      this.frameId=window.setTimeout(frame,32);
    };
    this.frameId=window.setTimeout(poll,5);
  }
  private onVisibility=()=>{
    if(document.hidden){this.cancelFrame();this.onWindowBlur();this.sound.setGameplayState(false,0,false);}
    else if(this.initialized&&!this.contextLost&&!this.disposed){this.lastTimestamp=performance.now();this.scheduleNextFrame();}
  };

  private tick(): void {
    if (this.disposed||this.contextLost) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTimestamp) / 1000);
    this.lastTimestamp = now;
    if(this.routeLoading||document.hidden){this.scheduleNextFrame();return;}
    const maxStep = this.isSoftwareGl ? 0.18 : 0.05;
    const dt = Math.min(rawDt, maxStep);

    this.fpsAccum += rawDt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    this.adaptGraphics(rawDt);
    if(this.guide){this.renderGuideFrame(Math.min(rawDt,.12));this.scheduleNextFrame();return;}
    if(this.businessPanel){this.renderer.render(this.shop?.scene??this.scene,this.camera);this.scheduleNextFrame();return;}
    if(this.guideReturning){this.scheduleNextFrame();return;}
    this.elapsedTime += dt;
    this.materials.waterUniforms.uTime.value = this.elapsedTime;
    if(!this.inShop&&this.cruiseRide?.mode!=='captain')this.waterheadLife?.advanceCruiser(dt,this.playerX,this.playerZ,undefined,this.cruiseClear);

    if (this.gameState === 'title') {
      this.updateTitleFlyover(dt);
      void this.updateChunkStreaming(this.playerX,this.playerZ,false);
    } else if (this.gameState === 'playing') {
      // Sub-step physics at <= 0.04s so collisions never tunnel even on software WebGL
      const subSteps = Math.max(1, Math.ceil(dt / 0.04));
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        if (this.hitstopTimer > 0) {
          this.hitstopTimer = Math.max(0, this.hitstopTimer - subDt);
        } else {
          this.updatePlaying(subDt,Math.min(rawDt,.20)/subSteps);
        }
      }
    } else if (this.gameState === 'paused' && !this.inShop) {
      this.updatePhotoCamera(dt);
    }

    if(this.inShop&&this.shop){
      if(!this.renderer.getContext().isContextLost()){this.renderer.render(this.shop.scene,this.camera);this.picnicRoom?.renderHeld(this.renderer,this.camera);}
      if(now-this.lastRenderAudit>=1000){this.lastRenderAudit=now;const {render,memory}=this.renderer.info;this.renderer.domElement.dataset.renderStats=JSON.stringify({calls:render.calls,triangles:render.triangles,textures:memory.textures,geometries:memory.geometries,chunks:this.loadedChunks.size,interior:this.shopKind});}
      this.scheduleNextFrame();return;
    }
    for(const b of this.rowBoats)if(b!==this.occupiedBoat&&b!==this.parasail?.boat)animateBoat(b,this.elapsedTime,dt,false);
    this.updateAmbientActors(dt);
    const animalThreats=[...(this.pedestrians?.threats()??[]),...(!this.animal&&!this.flying&&!this.busService?.mode&&this.playerY<4?[{x:this.playerX,z:this.playerZ,radius:3.5}]:[])];
    for(const a of this.animalSheep){
      if(a.root.userData.animalControlled)continue;const pos=a.root.position,home=this.sheepHomes.get(a)!;
      a.root.visible=this.activeRoute.mode==='freeroam'&&Math.hypot(pos.x-this.playerX,pos.z-this.playerZ)<150;if(!a.root.visible)continue;
      const valid=(x:number,z:number)=>Math.hypot(x-home.x,z-home.z)<=9&&this.grazingGround(x,z,1);
      if(!valid(pos.x,pos.z)){if(valid(home.x,home.z)){pos.set(home.x,Math.max(.45,this.walkSurface(home.x,home.z)),home.z);}else{a.root.visible=false;continue;}}
      const alarm=fleeDirection(pos.x,pos.z,animalThreats),distance=Math.hypot(pos.x-home.x,pos.z-home.z),graze=!alarm&&distance<7&&Math.sin(this.elapsedTime*.16+home.phase)<.55;
      const yaw=alarm?alarm.yaw:distance>7?Math.atan2(pos.x-home.x,pos.z-home.z):home.phase+Math.sin(this.elapsedTime*.12+home.phase)*1.7;
      a.root.rotation.y=turnTowards(a.root.rotation.y,yaw,alarm?3:1.1,dt);
      const speed=alarm?1.1+alarm.alarm*1.8:graze?0:.52,nx=pos.x-Math.sin(a.root.rotation.y)*speed*dt,nz=pos.z-Math.cos(a.root.rotation.y)*speed*dt;
      const moved=speed>0&&valid(nx,nz)&&!this.animalSheep.some(o=>o!==a&&o.root.visible&&Math.hypot(nx-o.root.position.x,nz-o.root.position.z)<.8);
      if(moved){pos.x=nx;pos.z=nz;}else if(speed>0){a.root.rotation.y=turnTowards(a.root.rotation.y,Math.atan2(pos.x-home.x,pos.z-home.z),3,dt);}pos.y=Math.max(.45,this.walkSurface(pos.x,pos.z));a.pose(this.elapsedTime,moved?speed:0,false,false,graze);
    }
    if(this.activeRoute.mode==='freeroam'){
      if(!this.busService?.mode)this.busService?.update(dt,this.playerX,this.playerZ);
      this.pedestrians?.update(dt,this.playerX,this.playerZ,this.playerY,(x,z)=>!!this.busService?.blocks(x,z,0),this.busService?.forecasts()??[],this.animal?.actor.kind==='dog'?{root:this.animal.actor.root,speed:this.gameState==='playing'?this.animal.actualSpeed:0}:undefined);
    }else{this.busService?.hide();this.pedestrians?.hide();}
    this.waterheadLife?.update(dt,this.playerX,this.playerZ,[...(this.pedestrians?.threats()??[]),...(!this.animal&&!this.flying&&!this.occupiedBoat&&!this.busService?.mode&&this.playerY<4?[{x:this.playerX,z:this.playerZ,radius:4.5}]:[])]);
    if(this.animal){this.runner.root.visible=false;this.animal.actor.root.visible=true;}
    this.waterRipples?.update(dt);
    this.updateParticles(dt);
    this.updateRain(dt);

    // Keep shadow frustum anchored near the active view
    this.updateSunAnchor();

    const view = this.benchmarkView && Object.hasOwn(WATERHEAD_CAMERAS, this.benchmarkView)
      ? WATERHEAD_CAMERAS[this.benchmarkView]
      : null;
    if (view) {
      this.camera.fov = view.fov;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(...view.eye);
      this.camera.lookAt(...view.target);
      this.runner.root.visible = false;
      this.routePropsGroup.visible = false;
      this.materials.waterUniforms.uTime.value = 14;
    }
    if(this.gameState==='playing'&&this.landmarkTest==='inn'||this.gameState==='playing'&&this.landmarkTest==='hills'){
      const inn=this.landmarkTest==='inn',chunk=this.loadedChunks.get(inn?'0_-1':'0_-3');
      const name=inn?'The Waterhead Inn - Lake Road and lakeside photo frontages':'Hills BP – reference forecourt';
      const model=chunk?.group.getObjectByName(name);
      if(model){
        const x=inn?70:66,z=inn?-349:-1210,tx=inn?98:87,tz=inn?-346:-1208;
        this.camera.position.set(x,Math.max(.45,this.walkSurface(x,z))+2.0,z);
        this.camera.lookAt(tx,Math.max(.45,this.walkSurface(tx,tz))+(inn?3.25:2.15),tz);
        this.camera.fov=inn?74:72;this.camera.updateProjectionMatrix();this.runner.root.visible=false;
        this.renderer.domElement.dataset.landmarkReady=this.landmarkTest!;
      }
    }
    this.atmosphere?.dome.position.copy(this.camera.position);
    if(view||now-this.lastDecorUpdate>=125){
      this.lastDecorUpdate=now;
      for (const chunk of this.loadedChunks.values()) {
        chunk.updateSignage(this.camera.position.x, this.camera.position.z,
          !view && this.gameState === 'playing' && this.activeRoute?.mode === 'freeroam' && this.exploreLabels,this.camera.position.y);
      }
    }
    if(this.renderer.getContext().isContextLost())return;
    this.renderer.render(this.inShop && this.shop ? this.shop.scene : this.scene, this.camera);
    if(now-this.lastRenderAudit>=1000){
      this.lastRenderAudit=now;const {render,memory}=this.renderer.info;
      this.renderer.domElement.dataset.renderStats=JSON.stringify({calls:render.calls,triangles:render.triangles,textures:memory.textures,geometries:memory.geometries,chunks:this.loadedChunks.size,weather:this.settings.weather,sunOffset:this.sunOffset,sunVector:this.sunLight.position.clone().sub(this.sunLight.target.position).toArray(),tier:this.renderTier(),quality:this.effectiveQuality(),connection:this.getConnection(),ratio:this.renderer.getPixelRatio(),width:this.renderer.domElement.width,height:this.renderer.domElement.height,shadow:this.sunLight.castShadow?this.sunLight.shadow.mapSize.x:0});
    }
    if (view) {
      const { render, memory } = this.renderer.info;
      this.renderer.domElement.dataset.benchmark = JSON.stringify({
        calls: render.calls, triangles: render.triangles, textures: memory.textures,
        geometries: memory.geometries, fps: this.currentFps,
      });
    }
    this.scheduleNextFrame();
  }

  public setBusinessPanel(open:boolean){this.businessPanel=open;this.onWindowBlur();if(open){if(this.guide)this.guide.playing=false;this.sound.setGameplayState(false,0,false);}}
  public pickBusiness(clientX:number,clientY:number):string|null{
    if(this.businessPanel||this.gameState!=='playing'||this.activeRoute.mode!=='freeroam'||this.inShop||this.purchase||this.parasail||this.cruiseRide||this.occupiedBoat||this.busService?.mode||this.animal)return null;
    const shop=this.loadedChunks.get('0_-1')?.picnic;if(!shop)return null;
    const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();this.camera.updateMatrixWorld(true);ray.setFromCamera(new THREE.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),this.camera);
    shop.model.updateMatrixWorld(true);shop.group.updateMatrixWorld(true);
    const hit=ray.intersectObjects([shop.model,shop.group],true).find(h=>h.object.visible&&h.distance<950);if(!hit)return null;
    const q=new THREE.Vector3();for(let d=1;d<hit.distance-1.2;d+=Math.max(.6,hit.distance/160)){ray.ray.at(d,q);const local=shop.frame.local(q.x,q.z);if(local.u>=-.3&&local.u<=shop.frame.width+.3&&local.d>=-.3&&local.d<=10)continue;if(this.solidTop(q.x,q.z,.08)>q.y||this.region.getTerrainHeight(q.x,q.z)>q.y+.15)return null;}
    return PICNIC_PROFILE.id;
  }
  public openGuide():boolean{
    if(this.disposed||this.contextLost||this.guideReturning||this.gameState!=='playing'||this.activeRoute.mode!=='freeroam'||this.inShop||this.purchase||this.parasail||this.cruiseRide||this.occupiedBoat||this.busService?.mode||this.animal)return false;
    this.onWindowBlur();this.guide=createGuideView(this.playerX,this.playerZ);this.sound.setGameplayState(false,0,false);
    if(this.guideLine)this.guide.route=this.guideLine.compiled;
    return true;
  }
  public async closeGuide(keepRoute=false){
    if(!this.guide)return;this.guideReturning=true;this.guide=null;if(!keepRoute)this.clearGuideLine();
    this.camera.up.set(0,1,0);delete this.renderer.domElement.dataset.guideActive;this.onWindowBlur();
    try{await this.updateChunkStreaming(this.playerX,this.playerZ,true);this.updateChaseCamera(.1,0);}
    finally{this.guideReturning=false;}
  }
  public clearGuideLine(){this.guideLine?.dispose();this.guideLine=null;if(this.guide){this.guide.route=null;this.guide.playing=false;this.guide.distance=0;}}
  public setGuideRoute(route:GuideRoute){if(!this.guide)return;this.clearGuideLine();this.guideLine=buildGuideLine(route,(x,z)=>this.region.getTerrainHeight(x,z));this.scene.add(this.guideLine.group);this.guide.route=this.guideLine.compiled;guideFit(this.guide,route.points,this.camera.aspect);}
  public guideZoom(factor:number){if(this.guide)this.guide.height=THREE.MathUtils.clamp(this.guide.height*factor,22,900);}
  public guidePan(dx:number,dy:number){const v=this.guide;if(!v)return;v.playing=false;const scale=v.height*1.05/Math.max(240,this.container.clientHeight),c=Math.cos(v.yaw),s=Math.sin(v.yaw);v.x=THREE.MathUtils.clamp(v.x+(-dx*c-dy*s)*scale,-3200,4800);v.z=THREE.MathUtils.clamp(v.z+(dx*s-dy*c)*scale,-2500,17200);}
  public guideRotate(delta:number){if(this.guide)this.guide.yaw+=delta;}
  public guideTop(top:boolean){if(this.guide)this.guide.top=top;}
  public guideCenter(){if(this.guide){this.guide.playing=false;this.guide.x=this.playerX;this.guide.z=this.playerZ;this.guide.height=115;this.guide.yaw=0;}}
  public guideFocus(point:GuidePoint){if(this.guide){this.guide.playing=false;[this.guide.x,this.guide.z]=point;this.guide.height=110;}}
  public guideFitRoute(){if(this.guide?.route)guideFit(this.guide,this.guide.route.points,this.camera.aspect);}
  public guidePreview(play:boolean){const v=this.guide;if(!v?.route)return;if(play){if(v.distance>=v.route.totalLength)v.distance=0;v.height=60;v.top=false;}v.playing=play;}
  public guideSeek(fraction:number){const v=this.guide;if(!v?.route)return;v.distance=THREE.MathUtils.clamp(fraction,0,1)*v.route.totalLength;const p=sampleCompiledRoute(v.route,v.distance);v.x=p.x;v.z=p.z;}
  public guideSpeed(speed:number){if(this.guide)this.guide.speed=THREE.MathUtils.clamp(speed,8,80);}
  public guideStatus(){const v=this.guide;return v?{height:Math.round(v.height),playing:v.playing,progress:v.route?v.distance/Math.max(1,v.route.totalLength):0,top:v.top}:null;}
  public guidePick(clientX:number,clientY:number):GuidePoint|null{
    if(!this.guide)return null;const rect=this.renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),this.camera);
    if(ray.ray.direction.y>-.02)return null;let y=this.region.getTerrainHeight(this.guide.x,this.guide.z),p=new THREE.Vector3();
    for(let i=0;i<5;i++){const t=(y-ray.ray.origin.y)/ray.ray.direction.y;if(t<0||t>2500)return null;ray.ray.at(t,p);y=this.region.getTerrainHeight(p.x,p.z);}
    return Number.isFinite(p.x)&&Number.isFinite(p.z)?[p.x,p.z]:null;
  }
  public setFlightBoost(mult:number){this.flightBoost=[1,2,4].includes(mult)?mult:1;this.pushHudSnapshot();}
  private renderGuideFrame(dt:number){
    const v=this.guide;if(!v||this.renderer.getContext().isContextLost())return;
    guideCamera(this.camera,v,(x,z)=>this.region.getTerrainHeight(x,z),dt);
    this.updateSunAnchor();this.atmosphere?.dome.position.copy(this.camera.position);
    void this.updateChunkStreaming(v.x,v.z,false);
    for(const chunk of this.loadedChunks.values())chunk.updateSignage(this.camera.position.x,this.camera.position.z,false,this.camera.position.y);
    this.renderer.domElement.dataset.guideActive='true';this.renderer.render(this.scene,this.camera);
  }
  private updateTitleFlyover(dt: number): void {
    const start = sampleCompiledRoute(this.compiledRoute, 140);
    const angle = this.elapsedTime * 0.14;
    const radius = 58;
    const cx = start.x + Math.cos(angle) * radius;
    const cz = start.z + Math.sin(angle) * radius;
    const groundY = Math.max(1, this.region.getTerrainHeight(cx, cz));

    this.camera.position.set(cx, groundY + 26 + Math.sin(this.elapsedTime * 0.3) * 4, cz);
    this.camera.lookAt(start.x, Math.max(1, this.region.getTerrainHeight(start.x, start.z)) + 4, start.z);
    this.runner.root.visible = false;
    void dt;
  }

  private leisureAvailable(){return !this.picnicLoading&&this.gameState==='playing'&&this.activeRoute.mode==='freeroam'&&!this.attendantSelected&&!this.animal&&!this.parasail&&!this.cruiseRide&&!this.busService?.mode&&!this.occupiedBoat&&!this.inShop&&!this.flying&&this.waterMode==='land'&&this.isGrounded;}
  private nearbyPicnic(){if(!this.leisureAvailable()||this.purchase||this.leisureSeat||this.iceRemaining>0)return null;const shop=this.loadedChunks.get('0_-1')?.picnic;if(!shop)return null;const p=shop.frame.local(this.playerX,this.playerZ);return Math.abs(p.u-shop.frame.width/2)<1.25&&p.d<-.35&&p.d>-3.9&&Math.abs(this.playerY-shop.base)<1?shop:null;}
  private nearbySeat(){if(!this.leisureAvailable()||this.purchase||this.leisureSeat)return undefined;return nearestSeat([...this.loadedChunks.values()].flatMap(c=>c.seats),this.playerX,this.playerZ,this.playerY);}
  public leisureAction(action:'buy'|'sit'|'stand'|'cancel'){
   if(action==='cancel'){this.cancelPurchase();return;}
   if(action==='stand'){this.standFromSeat();return;}
   if(action==='buy'){this.orderIceCream(DEFAULT_ICE);return;}
   else{const seat=this.nearbySeat();if(!seat)return;this.leisureSeat=seat;this.seatTransition={time:0,standing:false,x:this.playerX,y:this.playerY,z:this.playerZ,yaw:this.playerHeading};this.exploreFirst=false;this.explorePitch=0;this.exploreYaw=seat.yaw+Math.PI*.72;}
   this.onWindowBlur();this.playerVy=0;this.exploreSpeed=0;this.pushHudSnapshot();
  }
  private restoreBackpack(){if(!this.runner)return;this.runner.bodyPivot.add(this.runner.backpack);this.runner.backpack.position.set(0,0,0);this.runner.backpack.rotation.set(0,0,0);this.runner.backpackHarness.scale.set(1,1,1);this.runner.backpackHarness.position.set(0,0,0);this.runner.scarfTail.visible=!this.attendantSelected;for(const k of this.runner.knees){k.rotation.set(0,0,0);k.scale.setScalar(1);}for(const elbow of this.runner.elbows)elbow.rotation.set(0,0,0);}
  private standFromSeat(){
   const seat=this.leisureSeat;if(!seat||this.seatTransition?.standing)return;
   const front=seatFront(seat);
   if(this.seatTransition)this.seatTransition.standing=true;
   else this.seatTransition={time:SEAT_SECONDS,standing:true,x:front.x,y:Math.max(.45,this.walkSurface(front.x,front.z))+.025,z:front.z,yaw:seat.yaw};
   // Preserve held keyboard/joystick input: locomotion resumes as soon as the pose clears the seat.
   this.pushHudSnapshot();
  }
  private movementIntent(){const left=this.keysHeld.has('KeyA')||this.keysHeld.has('ArrowLeft'),right=this.keysHeld.has('KeyD')||this.keysHeld.has('ArrowRight');return leisureMovement(THREE.MathUtils.clamp(this.virtualSteer+Number(right)-Number(left),-1,1),this.exploreThrottle());}
  private finishPurchase(){
    const p=this.purchase;if(!p)return;
    this.purchase=null;this.onWindowBlur();
    if(!p.received){this.ice?.dispose();this.ice=null;this.picnicRoom?.clearIceOrder();}
    if(this.shopKind==='lakeside-picnic'){
      this.exploreYaw=Math.PI/2;this.explorePitch=0;
      this.picnicRoom?.update(0,this.elapsedTime,this.shopPosition.x,this.shopPosition.z);
      this.setCallout(p.received?'Ice cream':'Lakeside Picnic');
    }else if(this.picnicLoading){this.leaveShop();this.actionCallout='';this.calloutTimer=0;}
    this.isGrounded=true;this.playerVy=0;this.pushHudSnapshot();
  }
  private cancelPurchase(){this.finishPurchase();}
  private resetLeisure(){this.purchase=null;this.leisureSeat=null;this.seatTransition=null;this.iceRemaining=0;this.ice?.dispose();this.ice=null;this.restoreBackpack();}
  private updatePicnicPurchase(dt:number) {
    const p=this.purchase,room=this.picnicRoom;
    if(!p||!room)return;
    if(p.path?.length){
      const target=p.path[0],dx=target.x-this.shopPosition.x,dz=target.z-this.shopPosition.z,d=Math.hypot(dx,dz),step=Math.min(d,1.55*dt);
      if(d<.015)p.path.shift();else{const x=this.shopPosition.x+dx/d*step,z=this.shopPosition.z+dz/d*step;if(!room.available(x,z)){this.cancelPurchase();return;}this.shopPosition.set(x,1.64,z);}
      this.camera.position.copy(this.shopPosition);this.camera.lookAt(this.shopPosition.x-1.4,1.41,this.shopPosition.z);room.update(dt,this.elapsedTime,this.shopPosition.x,this.shopPosition.z);return;
    }
    if(p.t>=1.53&&!room.authoredFlavours&&(p.modelWait??0)<6){p.modelWait=(p.modelWait??0)+dt;return;}
    p.t+=dt;
    const pose=picnicServicePose(p.t);
    if(import.meta.env.VITE_ENABLE_CRUISE_TEST==='1'){this.renderer.domElement.dataset.picnicService=p.t.toFixed(3);this.renderer.domElement.dataset.picnicAuthored=room.authoredFlavours;}
    if(pose.handoff&&!p.received){p.received=true;this.iceRemaining=ICE_SECONDS;}
    this.shopPosition.set(pose.x,1.64,pose.z);
    this.camera.position.copy(this.shopPosition);
    this.camera.lookAt(pose.lookX,pose.lookY,pose.lookZ);
    room.update(dt,this.elapsedTime,pose.x,pose.z,pose.serve,pose.transfer);
    room.holdIce(this.camera,p.received?1:0);
    this.hudThrottleTimer+=dt;if(this.hudThrottleTimer>=.08){this.hudThrottleTimer=0;this.pushHudSnapshot();}
    if(pose.done)this.finishPurchase();
  }
  private icePose(allow=false,serving=false){
   const visible=this.iceRemaining>0&&(allow||this.leisureAvailable())&&!this.attendantSelected;
   if(!visible){if(this.ice)this.ice.root.visible=false;return;}
   const r=this.runner;if(!this.ice){this.ice=createIceCream(this.iceOrder);this.ice.setOrder(this.iceOrder,true);}const elbow=r.elbows[1];
   if(this.ice.root.parent!==elbow)elbow.add(this.ice.root);
   const lick=serving?0:lickAmount(this.elapsedTime);this.iceLick=lick;
   this.ice.root.visible=true;this.ice.root.position.set(0,-.238,0);
   const fraction=Math.max(.04,this.iceRemaining/ICE_SECONDS)**.5;
   this.ice.setMelt(fraction);
   // Set head pose before computing the actual lip position.
   r.headGroup.rotation.x=lick*.10;
   const mouth=new THREE.Vector3(0,-.075,-.102).applyQuaternion(r.headGroup.quaternion).add(r.headGroup.position);
   const up=new THREE.Vector3(0,1,0).applyQuaternion(r.bodyPivot.quaternion.clone().invert());
   const rest=new THREE.Vector3(.20,.22,serving?-.36:-.29);
   const bite=new THREE.Vector3(...iceGripTarget([mouth.x,mouth.y,mouth.z],fraction,[up.x,up.y,up.z])).addScaledVector(up,-(this.ice.scoop.position.y-(.095+.037*fraction)));bite.z+=(.065-this.ice.radius)*fraction;
   const hand=reachHand(r,1,rest.lerp(bite,lick));
   this.ice.root.quaternion.copy(r.bodyPivot.quaternion).multiply(r.rightArm.quaternion).multiply(elbow.quaternion).invert();
   this.iceContactError=Math.abs(hand.addScaledVector(up,this.ice.scoop.position.y).distanceTo(mouth)-this.ice.radius*fraction);
  }
  private applySeatPose(dt:number){
   const seat=this.leisureSeat!,r=this.runner,tr=this.seatTransition;
   if(tr)tr.time=advanceSeatClock(tr.time,dt,tr.standing);
   const pose=seatingPose(tr?.time??SEAT_SECONDS),front=seatFront(seat);
   const from=tr??{x:front.x,y:Math.max(.45,this.walkSurface(front.x,front.z))+.025,z:front.z,yaw:seat.yaw};
   const lerp=THREE.MathUtils.lerp;
   const turn=Math.atan2(Math.sin(seat.yaw-from.yaw),Math.cos(seat.yaw-from.yaw));
   const a=pose.approach;
   this.playerX=lerp(lerp(from.x,front.x,a),seat.x,pose.sit);this.playerZ=lerp(lerp(from.z,front.z,a),seat.z,pose.sit);
   this.playerY=lerp(from.y,seat.ground,Math.max(pose.approach,pose.sit));
   this.playerHeading=from.yaw+turn*pose.turn;
   r.root.position.set(this.playerX,this.playerY,this.playerZ);r.root.rotation.set(0,this.playerHeading,0);
   const walking=tr&&tr.time<.50&&!tr.standing;
   if(walking){this.stridePhase+=dt*6;animateRunnerRig(r,{stridePhase:this.stridePhase,speedMps:1.2,isAirborne:false,isSliding:false,isGrinding:false,steerTilt:0,squashY:1,time:this.elapsedTime,dt,waterMode:'land'});}
   else{
    r.bodyPivot.position.y=lerp(.84,seat.height+.17,pose.sit);r.bodyPivot.rotation.set(Math.sin(pose.sit*Math.PI)*.22,0,0);r.bodyPivot.scale.setScalar(1);r.flightSuit.visible=false;r.headGroup.rotation.set(0,0,0);
    for(const leg of [r.leftLeg,r.rightLeg])leg.rotation.set(1.18*pose.sit,0,0);
    const foot=seatFront(seat,.39),footGround=Math.max(.45,this.walkSurface(foot.x,foot.z));
    const shin=Math.max(1,Math.min(1.4,(seat.ground+seat.height+.17-.08-.30*Math.cos(1.18)-footGround)/.396));
    for(const k of r.knees){k.rotation.set(-1.18*pose.sit,0,0);k.scale.y=lerp(1,shin,pose.sit);}
    r.leftArm.rotation.set(.45*pose.sit,0,-.09);r.rightArm.rotation.set(.45*pose.sit,0,.09);for(const elbow of r.elbows)elbow.rotation.set(-.55*pose.sit,0,0);
   }
   if(pose.bag>0){
    if(r.backpack.parent!==r.root)r.root.add(r.backpack);
    // Sweep the pack around the left shoulder; once placed, it stays at a fixed world position.
    const k=pose.bag,drop=seatFront(seat,1.15),dropY=Math.max(.45,this.walkSurface(drop.x,drop.z));
    r.backpack.position.set(-.47*Math.sin(Math.PI*k)+.26*k,lerp(.84,dropY-this.playerY+.11,k)+.14*Math.sin(Math.PI*k),lerp(0,-.30,k)-.85*pose.sit);
    r.backpack.rotation.set(0,Math.PI*k,0);r.backpackHarness.scale.z=lerp(1,.32,k);r.backpackHarness.position.z=.17*k;r.scarfTail.visible=false;
    if(k<.999){const local=r.backpack.position.clone().add(new THREE.Vector3(-.04,.43,.12));local.sub(r.bodyPivot.position);reachHand(r,0,local);}
   }else if(r.backpack.parent!==r.bodyPivot)this.restoreBackpack();
   this.icePose(true);
   if(tr&&tr.standing&&tr.time<=.001){this.leisureSeat=null;this.seatTransition=null;this.playerY=Math.max(.45,this.walkSurface(this.playerX,this.playerZ))+.025;this.isGrounded=true;this.playerVy=0;this.restoreBackpack();this.pushHudSnapshot();}
   else if(tr&&!tr.standing&&pose.done)this.seatTransition=null;
  }
  private updateLeisure(dt:number){
   if(this.leisureSeat)this.applySeatPose(dt);
   this.exploreSpeed=0;this.runner.root.visible=true;
   if(import.meta.env.VITE_ENABLE_CRUISE_TEST==='1')this.renderer.domElement.dataset.leisure=JSON.stringify({seated:!!this.leisureSeat&&!this.seatTransition,bagOnGround:!!this.leisureSeat&&!this.seatTransition&&this.runner.backpack.parent===this.runner.root,ice:this.iceRemaining,doorActive:!!this.purchase,transition:!!this.seatTransition,moveIntent:this.movementIntent(),iceContactError:this.iceContactError,iceLick:this.iceLick,authoredFlavours:this.ice?.root.userData.authoredFlavours??''});
   this.sound.setGameplayState(true,0,false);this.updateChaseCamera(dt,0);this.hudThrottleTimer+=dt;if(this.hudThrottleTimer>=.08){this.hudThrottleTimer=0;this.pushHudSnapshot();}
  }
  private updatePlaying(dt: number,interactionDt=dt): void {
    if(this.picnicLoading)return;
    if(this.purchase){if(this.movementIntent())this.cancelPurchase();else this.updatePicnicPurchase(interactionDt);return;}
    if(this.iceRemaining>0&&!this.purchase&&!this.inShop)this.iceRemaining=consumeIce(this.iceRemaining,interactionDt);
    if(this.iceRemaining===0&&this.ice){this.ice.dispose();this.ice=null;}
    if(this.movementIntent()&&this.leisureSeat)this.standFromSeat();
    if(this.leisureSeat){this.updateLeisure(interactionDt);return;}
    if(this.ice)this.ice.root.visible=false;
    if(this.animal){this.updateAnimal(dt);return;}
    this.runner.root.visible = true;
    this.runElapsedSec += dt;

    if (this.calloutTimer > 0) {
      this.calloutTimer -= dt;
      if (this.calloutTimer <= 0) this.actionCallout = '';
    }
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      this.runner.root.visible = Math.floor(this.invulnTimer * 16) % 2 === 0;
    } else {
      this.runner.root.visible = true;
    }

    // Sky-Drop Intro camera transition (first 0.85s)
    if (this.skyDropTimer > 0) {
      this.skyDropTimer = Math.max(0, this.skyDropTimer - dt);
    }

    // Process input steer (-1 left, +1 right)
    let steer = this.virtualSteer;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) steer -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) steer += 1;
    steer = THREE.MathUtils.clamp(steer, -1, 1);
    if (this.inShop) {
      this.updateShop(dt, steer);
      return;
    }

    if(this.cruiseRide){this.updateCruiseRide(dt,steer);return;}
    if(this.parasail){this.updateParasailing(dt,steer);return;}
    if(this.occupiedBoat){this.updateRowing(dt,steer);return;}
    if(this.busService?.mode){this.updateBus(dt,steer);return;}

    // Optional Auto-Pilot assist
    if (this.settings.autoPilot && this.activeRoute.mode === 'sprint') {
      let desiredLane = 0;
      for (const obs of this.obstacles) {
        const dz = obs.dist - this.routeDist;
        if (dz > 0 && dz < 26) {
          if (obs.kind === 'hurdle' && Math.abs(obs.laneOffset - this.laneOffset) < 2.2) {
            this.jumpBufferTimer = 0.1;
          } else if (obs.kind === 'sign_arch' && Math.abs(obs.laneOffset - this.laneOffset) < 2.2) {
            this.triggerTouchSlide();
          }
        }
      }
      for (const v of this.traffic) {
        const dz = v.dist - this.routeDist;
        if (dz > 0 && dz < 34 && Math.abs(v.laneOffset - this.laneOffset) < 2.1) {
          desiredLane = v.laneOffset > 0 ? -3.0 : 3.0;
        }
      }
      steer = THREE.MathUtils.clamp((desiredLane - this.laneOffset) * 0.45, -1, 1);
    }

    this.steerTilt = steer;

    // Tick scoring & speed
    const roaming = this.activeRoute.mode === 'freeroam';
    if (!roaming) this.scoring = tickScoring(this.scoring, dt, this.isGrinding);
    const throttle = roaming ? this.exploreThrottle() : 0;
    const maxExploreSpeed=paceSpeed(this.explorePace,this.keysHeld.has('ShiftLeft')||this.keysHeld.has('ShiftRight'))*(this.flying?this.flightBoost:1);
    let speed = roaming ? maxExploreSpeed * Math.min(1,Math.hypot(steer,throttle)) : this.scoring.speedMps;
    if(roaming)this.steerTilt=0;

    // Jump buffering & Coyote time
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (this.isGrounded || this.isGrinding) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    if(roaming&&!this.flying&&this.waterMode==='land'){
      const presses=this.exploreJumpPresses;this.exploreJumpPresses=0;
      for(let i=0;i<presses;i++){
        if(this.exploreJumpCount===0&&(this.isGrounded||this.coyoteTimer>0)){
          this.exploreJumpStartY=this.playerY;
          this.exploreJumpCount=1;this.playerVy=EXPLORE_JUMP_VELOCITY;
        }else if(this.exploreJumpCount===1&&!this.isGrounded){
          this.exploreJumpCount=2;
          this.playerVy=secondJumpVelocity(this.exploreJumpStartY,this.playerY);
          this.setCallout('Double jump');
        }else continue;
        this.isGrounded=false;this.isGrinding=false;this.coyoteTimer=0;
        this.slideTimer=0;this.squashY=1.24;this.sound.playJump();
        this.emitParticles(this.playerX,this.playerY,this.playerZ,6,0xe2e8f0,3.2);
      }
    }else if (!roaming && this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.playerVy = 11.4;
      this.isGrounded = false;
      this.isGrinding = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.slideTimer = 0;
      this.squashY = 1.24;
      this.sound.playJump();
      this.emitParticles(this.playerX, this.playerY, this.playerZ, 6, 0xe2e8f0, 3.2);
    }

    // Shared building envelope: horizontal sweeps in both movement modes.
    const radius=this.flying?FLIGHT_RADIUS:WALK_RADIUS;
    const currentTop=this.solidTop(this.playerX,this.playerZ,radius);
    const blockedBuilding=(x:number,z:number)=>blocksMove(this.solidTop(x,z,radius),this.playerY,currentTop,this.isGrounded&&!this.flying);
    // Advance position (Guided Sprint vs 360° Explorer)
    if (this.activeRoute.mode === 'sprint') {
      const oldDist=this.routeDist,oldLane=this.laneOffset,oldX=this.playerX,oldZ=this.playerZ;
      this.routeDist += speed * dt;
      this.totalDistanceM = this.routeDist;

      const latSpeed = 12.5 * this.settings.sensitivity;
      this.targetLaneVelocity = THREE.MathUtils.lerp(
        this.targetLaneVelocity,
        steer * latSpeed,
        1 - Math.exp(-14 * dt),
      );
      const width=raceWidth(this.compiledRoute,this.activeRoute.raceSegments,this.routeDist,this.activeRoute.corridorHalfWidth);
      this.laneOffset=THREE.MathUtils.clamp(this.laneOffset+this.targetLaneVelocity*dt,-width,width);

      const sample = sampleCompiledRoute(this.compiledRoute, this.routeDist);
      const targetX=sample.x+sample.rx*this.laneOffset,targetZ=sample.z+sample.rz*this.laneOffset;
      const next=sweepMove(oldX,oldZ,targetX-oldX,targetZ-oldZ,blockedBuilding);
      if(Math.hypot(next.x-targetX,next.z-targetZ)>.001){this.routeDist=oldDist;this.totalDistanceM=oldDist;this.laneOffset=oldLane;speed=0;
        // Preserve progress while permitting a safe lateral escape from a blocked lane.
        const back=sampleCompiledRoute(this.compiledRoute,oldDist),oldWidth=raceWidth(this.compiledRoute,this.activeRoute.raceSegments,oldDist,this.activeRoute.corridorHalfWidth),lane=THREE.MathUtils.clamp(oldLane+this.targetLaneVelocity*dt,-oldWidth,oldWidth);
        const lx=back.x+back.rx*lane,lz=back.z+back.rz*lane,side=sweepMove(oldX,oldZ,lx-oldX,lz-oldZ,blockedBuilding);
        if(Math.hypot(side.x-lx,side.z-lz)<.001){this.laneOffset=lane;this.playerX=side.x;this.playerZ=side.z;}
      }else{this.playerX=next.x;this.playerZ=next.z;}
      this.playerHeading = Math.atan2(-sample.tx, -sample.tz) - steer * 0.16;

      if (this.routeDist >= this.compiledRoute.totalLength) {
        this.finishRun(true, 'Route Completed!');
        return;
      }
    } else {
      // Full two-axis, camera-relative movement. Camera yaw stays independent of body yaw.
      const move=cameraRelative(steer,throttle,this.exploreYaw);
      const maxSpeed=this.waterMode==='swimming'?swimSpeed(this.fastSwim||this.shiftHeld()):maxExploreSpeed;
      const oldX=this.playerX,oldZ=this.playerZ,oldCrowdDistance=this.pedestrians?.distanceToNearest(oldX,oldZ)??Infinity;
      const blocked=(x:number,z:number)=>{
        if(this.waterMode==='swimming'&&this.region.isInWater(x,z)&&this.deckHeightAt(x,z)>-Infinity)return true;
        const shipTop=this.waterheadLife?.topAt(x,z);
        if(shipTop!==undefined&&this.playerY<shipTop-.15&&!this.waterheadLife?.contains(oldX,oldZ))return true;
        const crowdDistance=this.pedestrians?.distanceToNearest(x,z)??Infinity;
        return blockedBuilding(x,z)||!!this.busService?.blocks(x,z,this.playerY)||(!this.flying&&this.waterMode==='land'&&crowdDistance<.60&&crowdDistance<oldCrowdDistance-.001);
      };
      const next=sweepMove(oldX,oldZ,move.x*maxSpeed*dt,move.z*maxSpeed*dt,blocked);
      this.playerX=next.x;this.playerZ=next.z;
      const dx=next.x-oldX,dz=next.z-oldZ;
      speed=Math.hypot(dx,dz)/Math.max(dt,.001);
      if(speed>.04)this.playerHeading=smoothAngle(this.playerHeading,Math.atan2(-dx,-dz),dt);
      this.totalDistanceM+=Math.hypot(dx,dz);
      this.exploreSpeed=speed;
    }

    // Vertical physics & rooftop / terrain / grind rail grounding
    let floorY = this.walkSurface(this.playerX,this.playerZ);
    const overLake = this.region.isInWater(this.playerX, this.playerZ);
    const deckY=this.deckHeightAt(this.playerX,this.playerZ);
    const inWater=overLake&&deckY===-Infinity;
    const prev=this.waterMode;
    if(roaming)this.waterMode=surfaceMode(prev,overLake,deckY>-Infinity,this.playerY,this.flying);
    if(prev!==this.waterMode){this.playerVy=0;this.exploreJumpCount=0;this.exploreJumpPresses=0;
      if(this.waterMode==='swimming'){this.setCallout('Swimming');this.waterRipples?.emit(this.playerX,this.playerZ,1.3);this.emitParticles(this.playerX,.04,this.playerZ,6,0xa7dce5,1.2);this.sound.playFootstep('water');}
      else if(prev==='swimming')this.playerY=Math.max(.45,floorY)+.025;
    }
    floorY=Math.max(overLake?-.6:Math.max(.45,floorY)+.025,deckY);
    const shipTop=roaming?this.waterheadLife?.topAt(this.playerX,this.playerZ):undefined;
    const shipDeck=roaming?this.waterheadLife?.deckAt(this.playerX,this.playerZ):undefined;
    if(shipTop!==undefined&&(this.flying||this.playerY>=shipTop-.1))floorY=Math.max(floorY,shipTop+.025);
    // The surface envelope is identical for wall clearance and rooftop landing.
    // Includes tall buildings and the actual pitch of each rendered roof.
    const roofY=this.solidTop(this.playerX,this.playerZ,radius);
    if(Number.isFinite(roofY))floorY=Math.max(floorY,roofY+ROOF_SKIN);

    // Check grind rails
    this.isGrinding = false;
    if (this.activeRoute.mode === 'sprint') {
      for (const obs of this.obstacles) {
        if (obs.kind !== 'rail') continue;
        if (
          Math.abs(this.routeDist - obs.dist) <= obs.length * 0.52 &&
          Math.abs(this.laneOffset - obs.laneOffset) <= 1.25 &&
          this.playerY >= obs.yBase + 0.55 &&
          this.playerY <= obs.yBase + 1.85 &&
          this.playerVy <= 2.5
        ) {
          this.isGrinding = true;
          this.grindHeight = obs.yBase + 1.15;
          floorY = this.grindHeight;
          if (!obs.triggered) {
            obs.triggered = true;
            const award = awardFlowEvent(this.scoring, 160, 2.5);
            this.scoring = award.state;
            this.setCallout(`RAIL GRIND +${award.pointsAdded}`);
          }
          if (Math.random() < 0.45) {
            this.emitParticles(this.playerX, this.playerY, this.playerZ, 2, 0xfbbf24, 4.5);
          }
          break;
        }
      }
    }

    const beforeVerticalY=this.playerY;
    if(roaming&&this.waterMode==='swimming'){
      this.playerY=-.72+Math.sin(this.elapsedTime*3.6)*.035;this.playerVy=0;this.isGrounded=false;
      this.waterEffectTimer-=dt;if(speed>.1&&this.waterEffectTimer<=0){this.waterEffectTimer=(this.fastSwim||this.shiftHeld())?.15:.24;this.waterRipples?.emit(this.playerX,this.playerZ,(this.fastSwim||this.shiftHeld())?.90:.65,.78,this.playerHeading);this.sound.playFootstep('water');}
    }else if(this.flying&&roaming){
      const vertical=this.flightVertical+(this.keysHeld.has('Space')?1:0)-(this.keysHeld.has('KeyQ')?1:0);
      this.playerY=flightHeight(this.playerY,vertical,dt,Math.max(floorY,overLake?0:-Infinity));this.playerVy=0;this.isGrounded=false;
      if(vertical<0&&shipDeck!==undefined&&shipTop!==undefined&&Math.abs(shipDeck-shipTop)<.08&&this.playerY<=shipDeck+1.35){const q=this.waterheadLife?.localAt(this.playerX,this.playerZ);if(q){this.attachCruise(q.x,q.z,cruiseDeck(q.x,q.z)!);return;}}
    }else if(roaming){const step=advanceExploreJump(this.playerY,this.playerVy,dt);this.playerY=step.y;this.playerVy=step.vy;}
    else {this.playerVy -= 28.0 * dt;this.playerY += this.playerVy * dt;}

    if (!this.flying && this.waterMode!=='swimming' && this.playerY <= floorY) {
      if (!this.isGrounded && this.playerVy < -6) {
        this.squashY = 0.76;
        this.sound.playFootstep(inWater ? 'water' : 'road');
      }
      if(shipDeck!==undefined&&shipTop!==undefined&&Math.abs(shipDeck-shipTop)<.08&&beforeVerticalY>=shipDeck-.05&&this.playerVy<=0){const q=this.waterheadLife?.localAt(this.playerX,this.playerZ);if(q){this.attachCruise(q.x,q.z,cruiseDeck(q.x,q.z)!);return;}}
      this.playerY = floorY;
      this.playerVy = 0;
      this.exploreJumpCount=0;
      this.isGrounded = true;

    } else {
      this.isGrounded = false;
    }

    // Sprint Obstacles, Tokens & Traffic Interactions
    if (!roaming) this.resolveTokensAndObstacles(dt);

    // Distance-synced stride & footsteps
    this.stridePhase += speed * dt * 1.45;
    if (speed > .05 && this.isGrounded && !this.isSliding() && !this.isGrinding) {
      this.footstepTimer -= dt * (speed / 10);
      if (this.footstepTimer <= 0) {
        this.footstepTimer = 0.28;
        this.sound.playFootstep(this.activeRoute.mode === 'sprint' ? 'road' : 'grass');
      }
    }

    this.squashY = THREE.MathUtils.lerp(this.squashY, 1, 1 - Math.exp(-12 * dt));
    this.runner.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.runner.root.rotation.y = this.playerHeading;
    this.runner.contactShadow.position.y = Math.max(0.02, floorY - this.playerY + 0.02);

    animateRunnerRig(this.runner, {
      stridePhase: this.stridePhase,
      flying:roaming&&this.flying,
      waterMode:roaming?this.waterMode:'land',
      flightVertical:this.flightVertical+(this.keysHeld.has('Space')?1:0)-(this.keysHeld.has('KeyQ')?1:0),
      speedMps: speed,
      isAirborne: !this.isGrounded && !this.isGrinding,
      isSliding: this.isSliding(),
      isGrinding: this.isGrinding,
      steerTilt: this.steerTilt,
      squashY: this.squashY,
      time: this.elapsedTime,
      dt,
    });

    if(roaming&&this.isGrounded&&!inWater){
      this.runner.root.updateMatrixWorld(true);
      let lift=0;
      for(const shoe of this.runner.footAnchors){
        for(const x of [-.07,.07])for(const z of [-.125,.125]){
          const p=shoe.localToWorld(new THREE.Vector3(x,-.69,z));
          lift=Math.max(lift,this.walkSurface(p.x,p.z)+.025-p.y);
        }
      }
      this.runner.bodyPivot.position.y+=lift;
    }
    this.icePose();
    let shore=0;
    for(const r of [8,20,40])if([[r,0],[-r,0],[0,r],[0,-r]].some(([x,z])=>this.region.isInWater(this.playerX+x,this.playerZ+z))){shore=1-r/55;break;}
    this.sound.setShoreFactor(shore);
    this.sound.setGameplayState(true, speed, this.isGrinding);
    this.updateChaseCamera(dt, speed);
    void this.updateChunkStreaming(this.playerX, this.playerZ, false);

    // Throttled HUD updates (~12Hz)
    this.hudThrottleTimer += dt;
    if (this.hudThrottleTimer >= 0.08) {
      this.hudThrottleTimer = 0;
      this.pushHudSnapshot();
    }
  }

  private resolveTokensAndObstacles(dt: number): void {
    // 1. Cairn Tokens
    for (const tok of this.tokens) {
      if (tok.collected) continue;
      tok.mesh.visible=Math.abs(tok.dist-this.routeDist)<220;
      if(!tok.mesh.visible)continue;
      tok.mesh.rotation.y += dt * 2.4;
      const dx = tok.mesh.position.x - this.playerX;
      const dz = tok.mesh.position.z - this.playerZ;
      const dy = tok.mesh.position.y + 0.85 - (this.playerY + 0.9);
      if (dx * dx + dz * dz < 3.4 && Math.abs(dy) < 1.8) {
        tok.collected = true;
        tok.mesh.visible = false;
        const award = awardFlowEvent(this.scoring, 120, 1.4, true);
        this.scoring = award.state;
        this.sound.playPickup(this.scoring.combo);
        this.emitParticles(tok.mesh.position.x, tok.mesh.position.y + 0.8, tok.mesh.position.z, 10, 0xfbbf24, 6);
        this.setCallout(`CAIRN +${award.pointsAdded}`);
      }
    }

    if (this.activeRoute.mode !== 'sprint') return;
    for(const obs of this.obstacles)obs.mesh.visible=Math.abs(obs.dist-this.routeDist)<260;

    // 2. Parkour Hurdles, Sign Arches & Launch Ramps
    for (const obs of this.obstacles) {
      const dz = Math.abs(this.routeDist - obs.dist);
      const dx = Math.abs(this.laneOffset - obs.laneOffset);
      if (dz > obs.length * 0.65 || dx > obs.width * 0.55) continue;

      if (obs.kind === 'ramp' && !obs.triggered) {
        obs.triggered = true;
        this.playerVy = 15.2;
        this.isGrounded = false;
        this.squashY = 1.28;
        this.sound.playVault();
        const award = awardFlowEvent(this.scoring, 180, 3.0);
        this.scoring = award.state;
        this.setCallout(`RAMP LAUNCH +${award.pointsAdded}`);
      } else if (obs.kind === 'hurdle') {
        const clearance = this.playerY - obs.yBase;
        if (clearance >= 0.72) {
          if (!obs.triggered) {
            obs.triggered = true;
            this.sound.playVault();
            const award = awardFlowEvent(this.scoring, 150, 1.6);
            this.scoring = award.state;
            this.setCallout(`CLEAN VAULT +${award.pointsAdded}`);
          }
        } else if (!obs.triggered) {
          obs.triggered = true;
          this.handleHazardHit('Clipped dry-stone wall!', false);
        }
      } else if (obs.kind === 'sign_arch') {
        if (this.isSliding()) {
          if (!obs.triggered) {
            obs.triggered = true;
            const award = awardFlowEvent(this.scoring, 150, 1.6);
            this.scoring = award.state;
            this.setCallout(`SLIDE FLOW +${award.pointsAdded}`);
          }
        } else if (this.playerY - obs.yBase < 2.2 && !obs.triggered) {
          obs.triggered = true;
          this.handleHazardHit('Hit overhead sign!', false);
        }
      }
    }

    // 3. Moving British Left-Hand Traffic
    const total = this.compiledRoute.totalLength;
    for (const v of this.traffic) {
      v.dist += v.direction * v.speedMps * dt;
      if (v.dist < 40) v.dist = total - 50;
      if (v.dist > total - 40) v.dist = 50;

      const p=raceTrafficPose(this.compiledRoute,this.activeRoute.raceSegments,v.dist,v.direction,v.halfW,v.halfL);
      if(!p||Math.hypot(p.x-this.playerX,p.z-this.playerZ)>220||this.region.isInWater(p.x,p.z)||Number.isFinite(this.solidTop(p.x,p.z,v.halfW))){v.mesh.visible=false;continue;}
      v.mesh.visible=true;v.laneOffset=p.lane;
      const vx=p.x,vz=p.z,vy=Math.max(.45,this.walkSurface(vx,vz),this.deckHeightAt(vx,vz));
      v.mesh.position.set(vx,vy+.12,vz);v.mesh.rotation.y=p.yaw;for(const w of v.bus?.wheels??[])w.rotation.x-=v.speedMps*dt/.51;
      const dx=this.playerX-vx,dz=this.playerZ-vz;
      const dAlong=Math.abs(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)),dLat=Math.abs(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw));
      if (dAlong < v.halfL + 0.5 && dLat < v.halfW + 0.45 && this.playerY - vy < 2.2) {
        this.handleHazardHit('Traffic collision!', false);
      } else if (!v.nearMissed && dAlong < v.halfL + 1.5 && dLat < v.halfW + 1.6) {
        v.nearMissed = true;
        const award = awardFlowEvent(this.scoring, 200, 2.2);
        this.scoring = award.state;
        this.setCallout(`NEAR MISS +${award.pointsAdded}`);
        this.sound.playPickup(this.scoring.combo);
      } else if (dAlong > 25) {
        v.nearMissed = false;
      }
    }
  }

  private handleHazardHit(reason: string, isWater: boolean): void {
    if (this.invulnTimer > 0) return;
    this.scoring = applyCollisionPenalty(this.scoring);
    this.invulnTimer = 1.4;
    this.hitstopTimer = 0.055;
    this.cameraTrauma = 0.85;
    this.sound.playCollision(isWater);
    this.emitParticles(this.playerX, this.playerY + 0.8, this.playerZ, 18, isWater ? 0x38bdf8 : 0xef4444, 8);
    this.setCallout('STUMBLE! MOMENTUM LOST');

    if (this.scoring.hearts <= 0) {
      this.finishRun(false, reason);
    }
  }

  private finishRun(victory: boolean, reason: string): void {
    this.gameState = 'gameover';
    this.sound.setGameplayState(false, 0, false);
    this.sound.playFinishFanfare(victory);
    this.pushHudSnapshot();

    const result = buildRunResult(
      this.activeRoute,
      victory,
      reason,
      this.scoring,
      this.runElapsedSec,
      this.totalDistanceM,
      this.tokens.length,
      this.prevRecord,
    );
    this.callbacks.onRunEnd(result);
  }

  private updateChaseCamera(dt: number, speedMps: number): void {
    const roaming = this.activeRoute.mode === 'freeroam';
    const lookHeading = roaming ? this.exploreYaw : this.playerHeading;
    const waterEye=this.waterMode==='swimming'?.97:this.waterMode==='rowing'?1.15:1.65;
    if (roaming && this.exploreFirst) {
      this.runner.root.visible = false;
      this.camera.position.set(this.playerX, this.playerY + waterEye, this.playerZ);
      this.camera.lookAt(this.playerX - Math.sin(lookHeading), this.playerY + waterEye + Math.tan(this.explorePitch),
        this.playerZ - Math.cos(lookHeading));
      return;
    }
    const backDist = roaming ? (this.leisureSeat?3.7:this.cruiseRide?.mode==='captain'?24:this.cruiseRide?7:this.busService?.mode?10:this.parasail?13:this.occupiedBoat?6.8:this.flying?7.2:5.4) : 5.2 + (speedMps / 32) * 1.4;
    const dropFactor = this.skyDropTimer > 0 ? this.skyDropTimer / 0.85 : 0;
    const height = 2.45 + dropFactor * dropFactor * 14.0;

    const fx = -Math.sin(lookHeading);
    const fz = -Math.cos(lookHeading);

    let desiredX = this.playerX - fx * backDist;
    let desiredZ = this.playerZ - fz * backDist;
    let desiredY = this.playerY + height;
    if(roaming){
      const pitch=THREE.MathUtils.clamp(this.explorePitch,-.65,.65);
      desiredX=this.playerX-fx*backDist*Math.cos(pitch);
      desiredZ=this.playerZ-fz*backDist*Math.cos(pitch);
      desiredY=this.playerY+(this.leisureSeat?1.8:this.cruiseRide?.mode==='captain'?12:this.cruiseRide?2.5:this.busService?.mode?5.0:this.parasail?4.5:this.occupiedBoat?2.8:this.flying?3.1:2.0)-backDist*Math.sin(pitch);
      // Use the same real roof envelope for camera clearance. The sweep samples
      // every 12cm instead of skipping large portions of the camera boom.
      const origin={x:this.playerX,y:this.playerY+1.5,z:this.playerZ};
      const safe=cameraFraction(origin,{x:desiredX,y:desiredY,z:desiredZ},(x,z)=>this.solidTop(x,z,CAMERA_RADIUS));
      desiredX=origin.x+(desiredX-origin.x)*safe;desiredY=origin.y+(desiredY-origin.y)*safe;desiredZ=origin.z+(desiredZ-origin.z)*safe;
    }
    // Avoid a giant close-up of the avatar when a wall forces the camera inward.
    if(roaming&&!this.leisureSeat&&Math.hypot(desiredX-this.playerX,desiredZ-this.playerZ)<1.9){this.runner.root.visible=false;}
    const terrainAtCam=this.region.isInWater(desiredX,desiredZ)?0:Math.max(.5,this.walkSurface(desiredX,desiredZ));
    desiredY=Math.max(terrainAtCam+(roaming?.65:1.4),desiredY);

    const damp = 1 - Math.exp(-9.5 * dt);
    // In exploration the orbit and movement use exactly the same yaw, without rotational lag.
    if(roaming)this.camPos.set(desiredX,desiredY,desiredZ);
    else this.camPos.lerp(_v1.set(desiredX, desiredY, desiredZ), damp);
    this.camLook.lerp(
      _v2.set(this.playerX + fx * (this.leisureSeat?0:roaming ? 2.8 : 15), this.playerY + (this.leisureSeat?1.05:this.waterMode==='swimming'?.95:this.occupiedBoat ? .8 : 1.6) + (roaming ? Math.tan(this.explorePitch)*2.8 : 0), this.playerZ + fz * (this.leisureSeat?0:roaming ? 2.8 : 15)),
      roaming ? 1 : 1 - Math.exp(-12 * dt),
    );

    // Trauma shake
    this.cameraTrauma = Math.max(0, this.cameraTrauma - 2.1 * dt);
    const shake = this.cameraTrauma * this.cameraTrauma * 0.45;
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);

    const targetFov = roaming ? 70 : 62 + Math.max(0, speedMps - 10) * 0.65;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-5 * dt));
      this.camera.updateProjectionMatrix();
    }
  }

  private updatePhotoCamera(dt: number): void {
    const dist = 8.5 * this.photoZoom;
    const horiz = Math.cos(this.photoOrbitPitch) * dist;
    const py = this.playerY + 1.4 + Math.sin(this.photoOrbitPitch) * dist;
    const px = this.playerX + Math.sin(this.photoOrbitYaw) * horiz;
    const pz = this.playerZ + Math.cos(this.photoOrbitYaw) * horiz;
    const damp = 1 - Math.exp(-10 * dt);
    this.camera.position.lerp(_v1.set(px, py, pz), damp);
    this.camera.lookAt(this.playerX, this.playerY + 1.1, this.playerZ);
  }

  private updateAmbientActors(dt: number): void {
    for (const s of this.steamers) {
      s.z += s.dirZ * s.speed * dt;
      if (s.z < 120) s.dirZ = 1;
      if (s.z > 15200) s.dirZ = -1;
      s.mesh.position.set(s.x, Math.sin(this.elapsedTime * 1.6 + s.x) * 0.12, s.z);
      s.mesh.rotation.y = s.dirZ === 1 ? Math.PI : 0;
    }

    for (const sh of this.sheep) {
      sh.phase += dt * 0.8;
      sh.mesh.position.x = sh.baseX + Math.sin(sh.phase) * 1.2;
      sh.mesh.position.z = sh.baseZ + Math.cos(sh.phase * 0.7) * 1.2;
    }
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _dummy.position.set(0, -500, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particlePoolMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(p.scale * t);
      _dummy.updateMatrix();
      this.particlePoolMesh.setMatrixAt(i, _dummy.matrix);
      this.particlePoolMesh.setColorAt(i, p.color);
    }
    if (anyChanged) {
      this.particlePoolMesh.instanceMatrix.needsUpdate = true;
      if (this.particlePoolMesh.instanceColor) {
        this.particlePoolMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private updateRain(dt: number): void {
    if (!this.rainMesh || !this.rainMesh.visible) return;
    this.rainMesh.position.set(this.playerX, this.playerY, this.playerZ);
    const pos = this.rainMesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - 26 * dt;
      if (y < -2) y = 32;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }

  private isSliding(): boolean {
    return this.slideTimer > 0;
  }

  private setCallout(text: string): void {
    this.actionCallout = text;
    this.calloutTimer = 1.4;
  }

  private pushHudSnapshot(): void {
    const progress =
      this.activeRoute.mode === 'sprint' && this.compiledRoute.totalLength > 0
        ? Math.min(1, this.routeDist / this.compiledRoute.totalLength)
        : 0;
    this.callbacks.onHudUpdate({
      score: Math.round(this.scoring.score),
      combo: this.scoring.combo,
      comboTimer: Math.max(0, Math.min(1, this.scoring.comboTimer / 4.2)),
      speedKmh: speedMpsToKmh(this.activeRoute.mode === 'freeroam' ? this.exploreSpeed : this.scoring.speedMps),
      cameraViewMode: this.exploreFirst || this.inShop ? 'first_person' : 'third_person',
      exploreWalkPace: this.explorePace==='walk',
      explorePace: this.explorePace,
      flying:this.animal?this.animal.air:this.flying,
      animal:this.animal?{kind:this.animal.actor.kind,label:this.animal.p.label,energy:this.animal.p.energy?this.animal.energy/this.animal.p.energy:0,canFly:!!this.animal.p.fly,launch:this.animal.launch,landing:this.animal.landing,feeding:this.animal.feeding,wet:this.animal.wet}:undefined,
      flightBoost:this.flightBoost,
      nearbyBusiness:!this.inShop&&!this.purchase&&!this.parasail&&!this.cruiseRide&&!this.occupiedBoat&&!this.busService?.mode&&!this.animal&&this.loadedChunks.get('0_-1')?.picnic&&Math.hypot(this.playerX-PICNIC_PROFILE.target.x,this.playerZ-PICNIC_PROFILE.target.z)<30?PICNIC_PROFILE.id:undefined,
      leisureMode:this.purchase?'buying':this.leisureSeat?'seated':undefined,canBuyIce:!!this.nearbyPicnic()||this.canOrderInside(),canSit:!!this.nearbySeat(),iceRemaining:this.iceRemaining,
      cruiseMode:this.cruiseRide?.mode,canBoardCruise:this.canBoardCruise(),cruiseSpeedKmh:Math.abs(this.waterheadLife?.cruiseMotion?.speed??0)*3.6,
      waterMode:this.waterMode,fastSwim:this.fastSwim,accelerating:!!(this.occupiedBoat||this.busService?.mode==='driver'||this.cruiseRide?.mode==='captain')&&this.accelerating(),canBoardBoat:!!this.nearbyBoat(),boatKind:(this.occupiedBoat??this.nearbyBoat())?.kind,busMode:this.busService?.mode??undefined,canBoardBus:this.canBoardBus(),canDriveBus:this.busService?.canDrive,
      cleanExploreMode: !this.exploreLabels,
      insideShop: this.inShop,
      canEnterShop: this.nearShopDoor(),
      picnicDoor: this.picnicDoorMarker(),
      picnicShelf: this.picnicShelfMarker(),
      picnicIndoor: this.shopKind==='lakeside-picnic',
      nearPicnicDoor: this.nearPicnicEntrance(),
      canTalkAttendant:this.canTalkAttendant(),
      canStartParasail:this.canTalkAttendant()&&!this.attendantSelected,
      parasailing:this.parasail?{phase:phaseLabel[this.parasail.state.phase],altitude:Math.max(0,this.playerY),canReturn:['preparing','takeoff','airborne'].includes(this.parasail.state.phase)}:undefined,
      characterSwitch:this.characterSwitchMarker(),
      nearLandmark: navigation.stops.find(stop => Math.hypot(stop.point[0] - this.playerX, stop.point[1] - this.playerZ) < 20)?.name,
      hearts: this.scoring.hearts,
      maxHearts: 3,
      progress,
      distanceMeters: Math.round(this.totalDistanceM),
      elapsedSec: Math.round(this.runElapsedSec),
      tokensCollected: this.scoring.tokensCollected,
      totalTokens: this.tokens.length,
      actionCallout: this.actionCallout,
      nearSettlement: this.shopKind==='lakeside-picnic'?'Lakeside Picnic':this.shopKind==='black-sheep'?'The Black Sheep Shop':this.region.getNearestSettlement(this.playerX, this.playerZ),
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerHeading: this.playerHeading,
      fps: this.currentFps,
      isGrinding: this.isGrinding,
      isSliding: this.isSliding(),
      isAirborne: !this.isGrounded && !this.isGrinding,
    });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.gameState !== 'playing'||this.guide||this.guideReturning||this.businessPanel) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    const firstPress = !this.keysHeld.has(e.code);
    this.keysHeld.add(e.code);
    this.sound.unlock();

    if (this.activeRoute.mode === 'freeroam') {
      if(this.purchase){if(firstPress&&['KeyE','Escape'].includes(e.code))this.cancelPurchase();return;}
      if(this.leisureSeat){if(firstPress&&['KeyE','Space','KeyF'].includes(e.code))this.standFromSeat();return;}
      if(this.picnicLoading){if(firstPress&&['KeyE','Escape'].includes(e.code))this.toggleShop();return;}
      if(firstPress&&e.code==='KeyE'&&this.inShop){this.toggleShop();return;}
      if(firstPress&&e.code==='KeyE'&&this.nearPicnicEntrance()){this.toggleShop();return;}
      if(firstPress&&e.code==='KeyE'&&this.nearbySeat()){this.leisureAction('sit');return;}
      if(this.parasail){if(firstPress&&(e.code==='KeyT'||e.code==='KeyE'))this.returnParasailing();if(firstPress&&e.code==='KeyV')this.toggleExploreView();if(firstPress&&e.code==='KeyC')this.recenterExploreCamera();return;}
      if(this.cruiseRide){if(firstPress&&e.code==='KeyF')this.toggleFreeFlight();if(firstPress&&e.code==='KeyE')this.cruiseAction('leave');if(firstPress&&e.code==='KeyG')this.cruiseAction(this.cruiseRide.mode==='captain'?'passenger':'captain');if(firstPress&&e.code==='KeyV')this.toggleExploreView();return;}
      if(firstPress&&e.code==='KeyT'){this.startParasailing();return;}
      if(firstPress&&e.code==='Digit1')this.setExplorePace('walk');
      if(firstPress&&e.code==='Digit2')this.setExplorePace('run');
      if(firstPress&&e.code==='Digit3')this.setExplorePace('sprint');
      if(firstPress&&e.code==='KeyC')this.recenterExploreCamera();
      if(firstPress&&e.code==='KeyF')this.toggleFreeFlight();
      if(firstPress && e.code==='KeyC'){if(this.animal)this.exitAnimal();else this.switchCharacter();}
      if(this.animal){if(firstPress&&e.code==='KeyE')this.feedAnimal();return;}
      if(firstPress&&e.code==='KeyE'&&this.canBoardCruise()){this.cruiseAction('board');return;}
      if (firstPress && e.code === 'KeyE' && !this.interactBus() && !this.interactWater() && !this.talkAttendant()) this.toggleShop();
      if(firstPress&&e.code==='KeyG')this.takeBusWheel();
      if (firstPress && e.code === 'KeyV') this.toggleExploreView();
      if (firstPress && e.code === 'Space' && !this.inShop && !this.flying) this.triggerTouchJump();
      return;
    }

    if (firstPress && (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp')) {
      this.jumpBufferTimer = 0.14;
    }
    if (firstPress && (e.code === 'KeyS' || e.code === 'ArrowDown')) {
      this.triggerTouchSlide();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
    // Variable jump height cut
    if (
      this.activeRoute.mode==='sprint' && (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') &&
      this.playerVy > 4
    ) {
      this.playerVy *= 0.52;
    }
  };

  private onWindowBlur = () => {
    this.flightVertical=0;
    this.exploreJumpPresses=0;this.jumpBufferTimer=0;
    this.keysHeld.clear();
    this.virtualSteer = 0;
    this.touchAdvance=0;this.touchAccelerator=false;
  };

  private restartSafe(){
    const url=new URL(window.location.href);
    if(url.searchParams.get('safe')==='1')return;
    url.searchParams.set('safe','1');url.searchParams.delete('autostart');window.location.replace(url.toString());
  }
  private onContextLost=(event:Event)=>{
    event.preventDefault();if(this.disposed||this.contextLost)return;
    this.contextLost=true;this.contextLosses++;this.interruptedRoute=this.routeLoading;
    this.cancelFrame();this.onWindowBlur();this.sound.setGameplayState(false,0,false);
    this.callbacks.onError('Restoring 3D graphics. Your session will resume if the browser restores the context.');
    clearTimeout(this.recoveryTimer);
    // Real losses are browser-controlled. Never spin up a second renderer.
    this.recoveryTimer=window.setTimeout(()=>{if(this.contextLost&&!this.disposed)this.restartSafe();},10000);
  };
  private onContextRestored=()=>{
    if(this.disposed||!this.contextLost)return;
    clearTimeout(this.recoveryTimer);this.recoveryTimer=0;
    const action=recoveryAction(this.initialized,this.interruptedRoute,this.contextLosses,new URLSearchParams(location.search).get('safe')==='1');
    if(action==='restart-safe'){this.restartSafe();return;}
    if(action==='manual'){this.callbacks.onError('Graphics recovery requires a fresh session. Restart in compatibility mode.');return;}
    this.safeGraphics=true;this.contextLost=false;
    this.applyGraphicsPreset();this.onResize();this.updateSunAnchor();
    this.lastTimestamp=performance.now();this.callbacks.onGraphicsRecovered?.();this.scheduleNextFrame();
  };

  private onResize = () => {
    if (!this.renderer || !this.camera) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const cap=this.pixelCap();
    if(Math.abs(this.renderer.getPixelRatio()-cap)>.001)this.renderer.setPixelRatio(cap);
    this.autoPixelRatio=this.renderer.getPixelRatio();
    this.renderer.setSize(width,height,false);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange',this.onVisibility);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
  }

  public getRegionManifest() {
    return this.region.manifest;
  }

  public getLakeData() {
    return this.region.lake;
  }

  private disposeBuildingAssets(): void {
    for (const asset of this.buildingAssets.values()) {
      const materials = new Set<THREE.Material>();
      asset.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const slots = Array.isArray(object.material) ? object.material : [object.material];
        slots.forEach(material => materials.add(material));
      });
      materials.forEach(material => material.dispose());
    }
    this.buildingAssets.clear();
  }

  public dispose(): void {
    if(this.disposed)return;
    this.clearGuideLine();this.guide=null;this.resetLeisure();this.ice?.dispose();this.ice=null;
    this.disposed = true;
    this.cancelFrame();clearTimeout(this.recoveryTimer);
    this.region.dispose();
    document.removeEventListener('visibilitychange',this.onVisibility);
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('resize', this.onResize);

    for (const chunk of this.loadedChunks.values()) {
      this.scene.remove(chunk.group);
      chunk.dispose();
    }
    this.loadedChunks.clear();
    this.clearRouteProps();
    this.renderer?.domElement.removeEventListener('webglcontextlost',this.onContextLost);
    this.renderer?.domElement.removeEventListener('webglcontextrestored',this.onContextRestored);
    this.disposeBuildingAssets();
    this.buildingSurfaces?.dispose();
    for (const texture of this.roofDetailMaps) texture.dispose();
    this.roofDetailMaps.clear();
    this.atmosphere?.dome.geometry.dispose();
    this.atmosphere?.dome.material.dispose();

    this.terrainMesh?.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
    this.waterMesh?.geometry.dispose();
    this.materials?.waterUniforms.shoreMap.value?.dispose();
    if(this.materials)for(const m of Object.values(this.materials))if(m instanceof THREE.Material)m.dispose();
    this.exitAnimal(false);for(const a of this.animalSheep){a.root.removeFromParent();const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();a.root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
    this.endParasailing(false);this.pedestrians?.dispose();this.busService?.dispose();this.waterheadLife?.dispose();this.waterRipples?.dispose();disposeBoats(this.rowBoats);this.leaveShop();
    this.textures?.dispose();
    this.sound.dispose();
    this.sunLight?.shadow.dispose();
    this.renderer?.dispose();this.renderer?.forceContextLoss();
    if (this.renderer?.domElement?.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
