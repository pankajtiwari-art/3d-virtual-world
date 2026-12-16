import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getJobById } from '../../data/jobs';
import {
  CITY_LANDMARKS,
  CITY_PLOTS,
  CITY_STATION_T,
  FARMLANDS,
  HIGHWAY_END_X,
  HIGHWAY_MID_X,
  HIGHWAY_START_X,
  HIGHWAY_Z_COORDS,
  LANDMARK_MAP,
  LANE_OFFSET,
  PLOT_MAP,
  ROAD_COORDS,
  ROAD_WIDTH,
  SIDEWALK_RING_POINTS,
  VILLAGE_STATION_T,
  VILLAGE_WALK_POINTS,
  VILLAGE_X_ROADS,
  VILLAGE_Z_ROADS,
  WORLD_CENTER_X,
  WORLD_GROUND_SIZE,
  getRailwayPointAt,
  getRegionAt,
  getZoneNameAt,
} from '../cityLayout';
import { isAgriculturalJob } from '../cityStore';
import {
  AmbulancePhase,
  AmbulanceTelemetry,
  BrainDestination,
  CitizenLiveTelemetry,
  CityState,
  FollowCameraMode,
  InspectorSelection,
  LandmarkId,
  SimSpeed,
  TrainPhase,
  TrainTelemetry,
  WeatherMode,
} from '../types';
import {
  CitizenMeshBundle,
  DispatchAmbulanceBundle,
  NightAwareMaterials,
  TrafficSignalLights,
  buildBoatMesh,
  buildBusStopShelterMesh,
  buildCitizenMesh,
  buildCloudMesh,
  buildCowMesh,
  buildDispatchAmbulanceMesh,
  buildJobPropMesh,
  buildLandmarkMesh,
  buildStreetLamp,
  buildStructureMesh,
  buildTollArchMesh,
  buildTractorMesh,
  buildTrafficLightMast,
  buildTrainCarMesh,
  buildTreeMesh,
  buildVehicleMesh,
  buildWindmillMesh,
  createContactShadowTexture,
  createLampGlowTexture,
  createPlotSignTexture,
  createRoadTexture,
} from './meshFactory';

interface TrafficVehicle {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  roadCoord: number;
  dir: 1 | -1;
  pos: number;
  minPos: number;
  maxPos: number;
  baseSpeed: number;
  currentSpeed: number;
  length: number;
}

interface CitizenAgent {
  id: string;
  username: string;
  jobId: string;
  jobTitle: string;
  jobCategory: string;
  homeRegion: 'city' | 'village';
  bundle: CitizenMeshBundle;
  homeX: number;
  homeZ: number;
  workX: number;
  workZ: number;
  targetX: number;
  targetZ: number;
  state: 'walk' | 'work' | 'idle';
  stateTimer: number;
  workProgress: number; // 0..1
  workDuration: number;
  isFarming: boolean;
  workLocationLabel: string;
  trainState: 'none' | 'waiting_city' | 'waiting_village' | 'onboard_to_village' | 'onboard_to_city';
  postTrainTarget: { x: number; z: number; activity: string; isFarming?: boolean; workLabel?: string } | null;
  walkPhase: number;
  speed: number;
  mateId: string | null;
  isDead: boolean;
  activity: string;
}

interface ConfettiParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
}

interface WeatherDrop {
  x: number;
  y: number;
  z: number;
  vy: number;
  vx: number;
  vz: number;
  phase: number;
}

export interface CityEngineCallbacks {
  onSelect: (sel: InspectorSelection) => void;
  onFollowStop: () => void;
  onTelemetry: (telemetry: CitizenLiveTelemetry | null) => void;
  onAmbulanceUpdate: (telemetry: AmbulanceTelemetry) => void;
  onCremationComplete: (citizenId: string) => void;
  onTrainUpdate: (telemetry: TrainTelemetry) => void;
  onWorkShiftComplete: (citizenId: string, amount: number, summary: string, isHarvest: boolean) => void;
  onTrainTripComplete: (citizenId: string, stationName: string) => void;
}

const _tmpVec3 = new THREE.Vector3();
const _tmpMat4 = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpEuler = new THREE.Euler();

const DAY_SKY = new THREE.Color(0x93cdf5);
const RAIN_SKY = new THREE.Color(0x6b869e);
const NIGHT_SKY = new THREE.Color(0x0b1528);
const DAY_SUN = new THREE.Color(0xfff5dc);
const NIGHT_MOON = new THREE.Color(0x6e98d8);
const DAY_HEMI_SKY = new THREE.Color(0xcceaff);
const NIGHT_HEMI_SKY = new THREE.Color(0x1e3a5f);
const DAY_HEMI_GROUND = new THREE.Color(0x6b8c58);
const NIGHT_HEMI_GROUND = new THREE.Color(0x0f172a);

export class CityEngine {
  private container: HTMLElement;
  private callbacks: CityEngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private roadMaterials: THREE.MeshStandardMaterial[] = [];

  private dynamicBuildingsGroup = new THREE.Group();
  private dynamicCitizensGroup = new THREE.Group();
  private dynamicPropsGroup = new THREE.Group();
  private emptyPlotsGroup = new THREE.Group();

  private staticPickables: THREE.Object3D[] = [];
  private dynamicPickables: THREE.Object3D[] = [];

  private nightRegistry: NightAwareMaterials = {
    windowMaterials: [],
    lampBulbMaterials: [],
    lampGlowMaterials: [],
    headlightMaterials: [],
  };
  private dynamicWindowMaterials: THREE.MeshStandardMaterial[] = [];
  private initializedNight = false;

  private vehicles: TrafficVehicle[] = [];
  private trainCars: THREE.Group[] = [];
  private trainProgress = CITY_STATION_T - 0.015;
  private trainPhase: TrainPhase = 'moving_to_city';
  private trainDwellTimer = 0;
  private trainCurrentSpeed = 0.018;
  private trainLastStation: 'city' | 'village' | null = null;
  private trainOnboardIds = new Set<string>();
  private lastTrainEmitAt = 0;

  private citizenAgents: Map<string, CitizenAgent> = new Map();
  private buildingMeshes: Map<string, THREE.Group> = new Map();
  private trafficLights: TrafficSignalLights[] = [];
  private trafficPhaseTime = 0;
  private waterMesh!: THREE.Mesh;

  // Zero-GC Weather Pools (Gentle Rain & Autumn Leaves)
  private weatherMode: WeatherMode = 'clear';
  private rainMesh!: THREE.InstancedMesh;
  private rainDrops: WeatherDrop[] = [];
  private leavesMesh!: THREE.InstancedMesh;
  private leafDrops: WeatherDrop[] = [];

  // Confetti / Dramatic Effect Pool
  private confettiMesh!: THREE.InstancedMesh;
  private confettiPool: ConfettiParticle[] = [];

  private shadowTex: THREE.CanvasTexture;
  private glowTex: THREE.CanvasTexture;
  private maxAnisotropy: number;

  private simSpeed: SimSpeed = 1;
  private targetNight = 0;
  private currentNight = 0;

  private flyTargetPos: THREE.Vector3 | null = null;
  private flyCamPos: THREE.Vector3 | null = null;
  private followCitizenId: string | null = null;
  private followCameraMode: FollowCameraMode = 'iso';
  private followOrbitAngle = Math.PI / 4;
  private followTrain = false;
  private trackedCitizenId: string | null = null;
  private lastTelemetryAt = 0;

  // Dispatched 3D Emergency Ambulance -> Shanti Dham Cremation State Machine
  private ambulanceBundle!: DispatchAmbulanceBundle;
  private shantiPyreFlame: THREE.Object3D | null = null;
  private ambulancePhase: AmbulancePhase = 'idle';
  private ambulanceTargetCitizenId: string | null = null;
  private ambulanceTargetName: string | null = null;
  private ambulancePickupX = 0;
  private ambulancePickupZ = 0;
  private ambulanceTimer = 0;
  private ambulanceSirenTime = 0;
  private pendingCremations: Array<{ id: string; name: string; x: number; z: number }> = [];

  // 2000+ Live 3D World Micro-Details & Countryside Handles
  private clouds: Array<{ mesh: THREE.Group; speed: number }> = [];
  private boats: Array<{ mesh: THREE.Group; zDir: number; speed: number; baseX: number }> = [];
  private birds: Array<{ mesh: THREE.Group; angle: number; radius: number; height: number; speed: number; cx: number }> = [];
  private fountainDrops: Array<{ mesh: THREE.Mesh; phase: number; angle: number }> = [];
  private windmillRotors: THREE.Object3D[] = [];
  private tractors: Array<{ mesh: THREE.Group; z: number; x: number; dir: 1 | -1; minX: number; maxX: number; speed: number }> = [];
  private cows: Array<{ mesh: THREE.Group; baseX: number; baseZ: number; phase: number }> = [];
  private nightStars!: THREE.Points;

  private keysPressed = new Set<string>();
  private pointerDownPos = { x: 0, y: 0 };
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  private frameId = 0;
  private lastTime = performance.now();
  private disposed = false;

  constructor(container: HTMLElement, callbacks: CityEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = DAY_SKY.clone();
    this.scene.fog = new THREE.Fog(DAY_SKY.getHex(), 220, 620);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(35, width / height, 1, 980);
    this.camera.position.set(74, 60, 74);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2.15;
    this.controls.minPolarAngle = Math.PI / 8;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 285;
    this.controls.target.set(6, 0, 0);
    this.controls.addEventListener('start', () => {
      this.flyTargetPos = null;
      this.flyCamPos = null;
      this.followTrain = false;
      if (this.followCitizenId) {
        this.followCitizenId = null;
        this.callbacks.onFollowStop();
      }
    });

    this.shadowTex = createContactShadowTexture();
    this.glowTex = createLampGlowTexture();

    this.setupLighting();
    this.buildStaticWorld();
    this.buildLandmarks();
    this.buildMicroDetails();
    this.buildDispatchAmbulance();
    this.buildTraffic();
    this.buildTrain();
    this.setupWeatherPools();
    this.setupConfettiPool();

    this.scene.add(
      this.emptyPlotsGroup,
      this.dynamicBuildingsGroup,
      this.dynamicPropsGroup,
      this.dynamicCitizensGroup
    );

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(DAY_HEMI_SKY, DAY_HEMI_GROUND, 0.9);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(DAY_SUN, 1.95);
    this.keyLight.position.set(42, 68, 36);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -66;
    this.keyLight.shadow.camera.right = 66;
    this.keyLight.shadow.camera.top = 66;
    this.keyLight.shadow.camera.bottom = -66;
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 175;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    this.rimLight.position.set(-48, 32, -45);
    this.scene.add(this.rimLight);
  }

  private buildStaticWorld(): void {
    // 50x Expanded Open-World Terrain covering Live City, Countryside, Kisanpur Village & Farmlands!
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x62b458, roughness: 0.94 });
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_GROUND_SIZE, WORLD_GROUND_SIZE),
      groundMat
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(WORLD_CENTER_X, -0.08, 0);
    ground.receiveShadow = true;
    this.scene.add(ground);

    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(118, 122),
      new THREE.MeshStandardMaterial({ color: 0x76c86a, roughness: 0.88 })
    );
    turf.rotation.x = -Math.PI / 2;
    turf.position.y = -0.02;
    turf.receiveShadow = true;
    this.scene.add(turf);

    // East River Channel
    const riverBed = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 240),
      new THREE.MeshStandardMaterial({ color: 0x1e6091, roughness: 0.8 })
    );
    riverBed.rotation.x = -Math.PI / 2;
    riverBed.position.set(36.5, -0.01, 0);
    this.scene.add(riverBed);

    this.waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 240),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.18,
        metalness: 0.35,
        transparent: true,
        opacity: 0.88,
      })
    );
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(36.5, 0.03, 0);
    this.scene.add(this.waterMesh);

    const bankMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 });
    for (const bx of [31.5, 41.5]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.25, 120), bankMat);
      bank.position.set(bx, 0.1, 0);
      this.scene.add(bank);
    }

    // Sidewalks framing city blocks
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xdcd7cb, roughness: 0.82 });
    const blockCenters: [number, number, number, number][] = [
      [-14, -14, 20.6, 20.6],
      [14, -14, 20.6, 20.6],
      [-14, 14, 20.6, 20.6],
      [14, 14, 20.6, 20.6],
    ];
    for (const [bx, bz, bw, bd] of blockCenters) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.16, bd), sidewalkMat);
      slab.position.set(bx, 0.06, bz);
      slab.receiveShadow = true;
      this.scene.add(slab);

      const innerGrass = new THREE.Mesh(
        new THREE.BoxGeometry(bw - 2.6, 0.18, bd - 2.6),
        new THREE.MeshStandardMaterial({ color: 0x86cf74, roughness: 0.88 })
      );
      innerGrass.position.set(bx, 0.07, bz);
      innerGrass.receiveShadow = true;
      this.scene.add(innerGrass);
    }

    // Asphalt Roads with dashed markings
    const vRoadTex = createRoadTexture(this.maxAnisotropy, true);
    const hRoadTex = createRoadTexture(this.maxAnisotropy, false);
    const vRoadMat = new THREE.MeshStandardMaterial({ map: vRoadTex, roughness: 0.82 });
    const hRoadMat = new THREE.MeshStandardMaterial({ map: hRoadTex, roughness: 0.82 });
    const interMat = new THREE.MeshStandardMaterial({ color: 0x363d49, roughness: 0.82 });
    this.roadMaterials.push(vRoadMat, hRoadMat, interMat);

    for (const rx of ROAD_COORDS) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 92), vRoadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(rx, 0.025, 0);
      road.receiveShadow = true;
      this.scene.add(road);
    }
    for (const rz of ROAD_COORDS) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(92, ROAD_WIDTH), hRoadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0.045, rz);
      road.receiveShadow = true;
      this.scene.add(road);
    }

    const zebraMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
    for (const ix of ROAD_COORDS) {
      for (const iz of ROAD_COORDS) {
        const sq = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_WIDTH), interMat);
        sq.rotation.x = -Math.PI / 2;
        sq.position.set(ix, 0.065, iz);
        sq.receiveShadow = true;
        this.scene.add(sq);

        if (ix === 0 || iz === 0) {
          for (let s = -2.4; s <= 2.4; s += 1.2) {
            const stripeN = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.3), zebraMat);
            stripeN.rotation.x = -Math.PI / 2;
            stripeN.position.set(ix + s, 0.075, iz - 4.2);
            const stripeS = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.3), zebraMat);
            stripeS.rotation.x = -Math.PI / 2;
            stripeS.position.set(ix + s, 0.075, iz + 4.2);
            this.scene.add(stripeN, stripeS);
          }
        }
      }
    }

    // River Bridges
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 });
    for (const bz of ROAD_COORDS) {
      for (const side of [-ROAD_WIDTH / 2 - 0.35, ROAD_WIDTH / 2 + 0.35]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.75, 0.45), bridgeMat);
        rail.position.set(36.5, 0.42, bz + side);
        rail.castShadow = true;
        this.scene.add(rail);
      }
    }

    // 3-Lamp Working Traffic Lights (Red / Yellow / Green) at all 5 Major Intersections!
    const signalLocations: [number, number][] = [
      [4.35, 4.35],
      [-4.35, -4.35],
      [4.35, -23.65],
      [-23.65, 4.35],
      [23.65, 4.35],
      [4.35, 23.65],
    ];
    for (const [sx, sz] of signalLocations) {
      const mast = buildTrafficLightMast();
      mast.group.position.set(sx, 0.14, sz);
      this.scene.add(mast.group);
      this.trafficLights.push(mast.lights);
    }

    // Central Park
    this.buildCentralPark(18.5, -9.2);

    // Street Lamps
    const lampSpots: [number, number, number][] = [
      [-4.3, -14, 0],
      [4.3, -14, Math.PI],
      [-4.3, 14, 0],
      [4.3, 14, Math.PI],
      [-14, -4.3, Math.PI / 2],
      [14, -4.3, Math.PI / 2],
      [-14, 4.3, -Math.PI / 2],
      [14, 4.3, -Math.PI / 2],
      [-23.7, -14, Math.PI],
      [-23.7, 14, Math.PI],
      [23.7, -14, 0],
      [23.7, 14, 0],
    ];
    for (const [lx, lz, rot] of lampSpots) {
      const lamp = buildStreetLamp(this.glowTex, this.nightRegistry);
      lamp.position.set(lx, 0.14, lz);
      lamp.rotation.y = rot;
      this.scene.add(lamp);
    }

    this.buildElevatedRailway();

    // Trees around Park & Perimeter
    const treeGreens = [0x22c55e, 0x16a34a, 0x4ade80, 0x15803d, 0x65a30d];
    const treeCoords: [number, number, number][] = [
      [15.2, -12.6, 1.05],
      [21.8, -12.4, 0.95],
      [22.0, -6.2, 1.1],
      [15.4, -6.4, 0.9],
      [-55, -42, 1.35],
      [-56, -24, 1.2],
      [-54, -5, 1.4],
      [-56, 18, 1.25],
      [-53, 38, 1.3],
      [-34, -56, 1.35],
      [-12, -55, 1.2],
      [14, -56, 1.4],
      [30, -55, 1.15],
      [54, -38, 1.35],
      [56, -14, 1.25],
      [55, 12, 1.3],
      [56, 36, 1.2],
      [28, 55, 1.35],
      [6, 56, 1.25],
      [-18, 55, 1.3],
      [-38, 54, 1.2],
      [30.2, -16, 0.85],
      [30.2, 16, 0.9],
      [42.5, -18, 1.0],
      [42.5, 12, 1.05],
      [42.5, 22, 0.9],
    ];
    treeCoords.forEach(([tx, tz, sc], idx) => {
      const tree = buildTreeMesh(sc, treeGreens[idx % treeGreens.length]);
      tree.position.set(tx, 0, tz);
      tree.rotation.y = idx * 1.1;
      this.scene.add(tree);
    });

    // Build the 3 Highway Connectors, Kisanpur Village (Gaon), 6 Lush Farmlands, & Distant Horizon Hills
    this.buildHighwaysVillageAndFarmlands(vRoadMat, hRoadMat, interMat);
  }

  private buildHighwaysVillageAndFarmlands(
    vRoadMat: THREE.MeshStandardMaterial,
    hRoadMat: THREE.MeshStandardMaterial,
    interMat: THREE.MeshStandardMaterial
  ): void {
    // 1. EXACTLY 3 SCENIC HIGHWAY CONNECTORS joining Shahar (x=28) <-> Kisanpur Gaon (x=160)
    const highwayLen = HIGHWAY_END_X - HIGHWAY_START_X;
    for (const hz of HIGHWAY_Z_COORDS) {
      const hRoad = new THREE.Mesh(new THREE.PlaneGeometry(highwayLen, ROAD_WIDTH), hRoadMat);
      hRoad.rotation.x = -Math.PI / 2;
      hRoad.position.set(HIGHWAY_MID_X, 0.042, hz);
      hRoad.receiveShadow = true;
      this.scene.add(hRoad);
    }

    // Grand NH-1 Expressway Toll & Welcome Portal Arch on North Highway
    const tollArch = buildTollArchMesh();
    tollArch.position.set(92, 0.04, -28);
    this.scene.add(tollArch);

    // Highway Milestones & Countryside Street Lamps along the 3 Connector Roads
    const milestoneGeo = new THREE.BoxGeometry(0.45, 0.9, 0.45);
    const milestoneMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
    const mileInst = new THREE.InstancedMesh(milestoneGeo, milestoneMat, 24);
    let mIdx = 0;
    for (const hz of HIGHWAY_Z_COORDS) {
      for (let mx = 54; mx <= 138; mx += 12) {
        if (mIdx < 24) {
          _tmpQuat.identity();
          _tmpScale.set(1, 1, 1);
          _tmpVec3.set(mx, 0.45, hz + 4.4);
          _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
          mileInst.setMatrixAt(mIdx++, _tmpMat4);
        }
      }
    }
    mileInst.instanceMatrix.needsUpdate = true;
    this.scene.add(mileInst);

    // 4 Animated Spinning Windmills in the Green Countryside Buffer (x: 68..130)
    const windmillCoords: [number, number][] = [
      [76, -54],
      [112, -52],
      [82, 52],
      [124, 54],
    ];
    for (const [wx, wz] of windmillCoords) {
      const wm = buildWindmillMesh();
      wm.position.set(wx, 0, wz);
      wm.rotation.y = -0.35;
      this.scene.add(wm);
      const rotor = wm.getObjectByName('windmill_rotor');
      if (rotor) this.windmillRotors.push(rotor);
    }

    // 2. KISANPUR VILLAGE (GAON) DISTINCT RURAL DISTRICT (x: 142..204, z: -64..64)
    const villageSoil = new THREE.Mesh(
      new THREE.PlaneGeometry(68, 126),
      new THREE.MeshStandardMaterial({ color: 0x8bc34a, roughness: 0.92 })
    );
    villageSoil.rotation.x = -Math.PI / 2;
    villageSoil.position.set(174, -0.015, 0);
    villageSoil.receiveShadow = true;
    this.scene.add(villageSoil);

    // Warm Village Earth/Brick Lanes
    const villageLaneMat = new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.94 });
    for (const vx of VILLAGE_X_ROADS) {
      const vLane = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 92), vx === 160 ? vRoadMat : villageLaneMat);
      vLane.rotation.x = -Math.PI / 2;
      vLane.position.set(vx, 0.032, 0);
      this.scene.add(vLane);
    }
    for (const vz of VILLAGE_Z_ROADS) {
      const hLane = new THREE.Mesh(new THREE.PlaneGeometry(46, 5.8), villageLaneMat);
      hLane.rotation.x = -Math.PI / 2;
      hLane.position.set(178, 0.038, vz);
      this.scene.add(hLane);
    }
    for (const vx of VILLAGE_X_ROADS) {
      for (const vz of VILLAGE_Z_ROADS) {
        const sq = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), vx === 160 ? interMat : villageLaneMat);
        sq.rotation.x = -Math.PI / 2;
        sq.position.set(vx, 0.048, vz);
        this.scene.add(sq);
      }
    }

    // Village Overhead Water Tank Tower (iconic Indian Gaon Paani ki Tanki!)
    const tankGroup = new THREE.Group();
    tankGroup.position.set(191, 0, -38);
    const concMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
    const blueBand = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 });
    for (const [lx, lz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.5, 6), concMat);
      leg.position.set(lx, 4.75, lz);
      tankGroup.add(leg);
    }
    const tankDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.3, 3.2, 12), concMat);
    tankDrum.position.y = 10.6;
    const tankBand = new THREE.Mesh(new THREE.CylinderGeometry(2.64, 2.64, 0.55, 12), blueBand);
    tankBand.position.y = 10.8;
    const tankDome = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.2, 12), blueBand);
    tankDome.position.y = 12.8;
    tankGroup.add(tankDrum, tankBand, tankDome);
    this.scene.add(tankGroup);

    // Warm Village Street Lamps
    for (const [lx, lz] of [
      [164, -24],
      [164, 24],
      [188, -24],
      [188, 24],
      [174, -46],
      [2, -46],
    ]) {
      const lamp = buildStreetLamp(this.glowTex, this.nightRegistry);
      lamp.position.set(lx, 0.1, lz);
      this.scene.add(lamp);
    }

    // 3. SIX EXPANSIVE 3D CULTIVATED FARMLANDS (x: 204..284, z: -64..64)
    const soilColors: Record<string, number> = {
      wheat: 0x7c5329,
      paddy: 0x3f704d,
      mustard: 0x6b4f2a,
      sugarcane: 0x5c4024,
      vegetables: 0x5b3a29,
      pasture: 0x6ab04c,
    };
    const fencePositions: Array<[number, number]> = [];
    const wheatSpots: Array<[number, number]> = [];
    const paddySpots: Array<[number, number]> = [];
    const mustardSpots: Array<[number, number]> = [];
    const caneSpots: Array<[number, number]> = [];
    const vegSpots: Array<[number, number]> = [];

    for (const farm of FARMLANDS) {
      const bed = new THREE.Mesh(
        new THREE.BoxGeometry(farm.width, 0.16, farm.depth),
        new THREE.MeshStandardMaterial({ color: soilColors[farm.cropType], roughness: 0.94 })
      );
      bed.position.set(farm.x, 0.04, farm.z);
      bed.receiveShadow = true;
      this.scene.add(bed);

      // Shallow shimmering irrigation channel on Paddy farm
      if (farm.cropType === 'paddy') {
        const paddyWater = new THREE.Mesh(
          new THREE.PlaneGeometry(farm.width - 2.4, farm.depth - 2.4),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, transparent: true, opacity: 0.42 })
        );
        paddyWater.rotation.x = -Math.PI / 2;
        paddyWater.position.set(farm.x, 0.14, farm.z);
        this.scene.add(paddyWater);
      }

      // Perimeter Fence Posts
      const hw = farm.width / 2;
      const hd = farm.depth / 2;
      for (let fx = -hw; fx <= hw; fx += 4.2) {
        fencePositions.push([farm.x + fx, farm.z - hd], [farm.x + fx, farm.z + hd]);
      }
      for (let fz = -hd + 4; fz <= hd - 4; fz += 4.2) {
        fencePositions.push([farm.x - hw, farm.z + fz], [farm.x + hw, farm.z + fz]);
      }

      // Populate crop stalks grid
      for (let cx = -hw + 2.2; cx <= hw - 2.2; cx += 2.35) {
        for (let cz = -hd + 2.2; cz <= hd - 2.2; cz += 2.35) {
          const wx = farm.x + cx + ((cx * 7 + cz) % 0.6);
          const wz = farm.z + cz + ((cz * 5 + cx) % 0.6);
          if (farm.cropType === 'wheat') wheatSpots.push([wx, wz]);
          else if (farm.cropType === 'paddy') paddySpots.push([wx, wz]);
          else if (farm.cropType === 'mustard') mustardSpots.push([wx, wz]);
          else if (farm.cropType === 'sugarcane') caneSpots.push([wx, wz]);
          else if (farm.cropType === 'vegetables') vegSpots.push([wx, wz]);
        }
      }

      // Haystack & Scarecrow micro-details on crop farms
      if (farm.cropType === 'wheat' || farm.cropType === 'mustard') {
        const hay = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.45, 1.45, 10),
          new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.92 })
        );
        hay.position.set(farm.x - hw + 3.2, 0.85, farm.z - hd + 3.2);
        this.scene.add(hay);
      }
    }

    // Batch InstancedMesh for ALL 1,100+ Farm Crops & Fence Posts (ultra-fast 6 draw calls!)
    const makeCropInst = (
      spots: Array<[number, number]>,
      geo: THREE.BufferGeometry,
      color: number,
      yPos: number
    ) => {
      if (spots.length === 0) return;
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.82 });
      const inst = new THREE.InstancedMesh(geo, mat, spots.length);
      spots.forEach(([sx, sz], i) => {
        _tmpQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i * 1.37) % Math.PI);
        const s = 0.82 + ((i * 17) % 10) * 0.04;
        _tmpScale.set(s, s, s);
        _tmpVec3.set(sx, yPos * s, sz);
        _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
        inst.setMatrixAt(i, _tmpMat4);
      });
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      this.scene.add(inst);
    };

    makeCropInst(wheatSpots, new THREE.ConeGeometry(0.42, 1.35, 5), 0xeab308, 0.72);
    makeCropInst(paddySpots, new THREE.ConeGeometry(0.38, 1.05, 5), 0x22c55e, 0.56);
    makeCropInst(mustardSpots, new THREE.DodecahedronGeometry(0.45, 0), 0xfde047, 0.85);
    makeCropInst(caneSpots, new THREE.CylinderGeometry(0.14, 0.18, 2.35, 5), 0x4ade80, 1.18);
    makeCropInst(vegSpots, new THREE.SphereGeometry(0.38, 6, 5), 0xf97316, 0.44);
    makeCropInst(fencePositions, new THREE.BoxGeometry(0.22, 0.95, 0.22), 0x78350f, 0.48);

    // 7 Grazing Indian Cows in Kisanpur Dairy Pasture (#6)
    const pasture = FARMLANDS.find((f) => f.cropType === 'pasture')!;
    for (let i = 0; i < 7; i++) {
      const cow = buildCowMesh(i % 3 === 0);
      const cx = pasture.x - 10 + (i % 4) * 6.5;
      const cz = pasture.z - 6 + Math.floor(i / 4) * 11;
      cow.position.set(cx, 0.12, cz);
      cow.rotation.y = i * 1.1;
      this.scene.add(cow);
      this.cows.push({ mesh: cow, baseX: cx, baseZ: cz, phase: i * 1.3 });
    }

    // 3 Moving 3D Farm Tractors hauling golden harvest along Kisanpur & South Highway!
    const tractorSpecs: Array<{ z: number; minX: number; maxX: number; color: number; speed: number }> = [
      { z: 28, minX: 46, maxX: 204, color: 0xdc2626, speed: 6.4 },
      { z: -26, minX: 204, maxX: 284, color: 0x16a34a, speed: 4.8 },
      { z: 24, minX: 204, maxX: 284, color: 0x2563eb, speed: 5.1 },
    ];
    tractorSpecs.forEach((ts, idx) => {
      const tr = buildTractorMesh(ts.color);
      const startX = ts.minX + ((idx + 1) / 4) * (ts.maxX - ts.minX);
      tr.position.set(startX, 0.08, ts.z);
      tr.rotation.y = Math.PI / 2;
      this.scene.add(tr);
      this.tractors.push({
        mesh: tr,
        z: ts.z,
        x: startX,
        dir: idx % 2 === 0 ? 1 : -1,
        minX: ts.minX,
        maxX: ts.maxX,
        speed: ts.speed,
      });
    });

    // 4. 200+ Instanced Countryside Forest Trees & Distant Low-Poly Horizon Mountains!
    const ruralTreeSpots: Array<[number, number, number]> = [];
    // Countryside buffer orchards (staying clear of the 3 highway roads z=-28, 0, 28)
    for (let tx = 58; tx <= 142; tx += 9.5) {
      for (const tz of [-72, -62, -44, -14, 14, 44, 62, 74]) {
        const jx = tx + ((tx * 13 + tz * 7) % 4) - 2;
        const jz = tz + ((tx * 5 + tz * 11) % 4) - 2;
        if (Math.abs(jz + 48) < 5) continue; // keep clear of railway
        ruralTreeSpots.push([jx, jz, 0.9 + ((tx + tz) % 5) * 0.12]);
      }
    }
    // Village & Farmland outer orchard trees
    for (let tx = 148; tx <= 292; tx += 14) {
      for (const tz of [-78, -68, 68, 80]) {
        ruralTreeSpots.push([tx, tz, 1.05 + ((tx * 3) % 4) * 0.14]);
      }
    }
    for (let tz = -64; tz <= 64; tz += 12) {
      ruralTreeSpots.push([292, tz, 1.2]);
      ruralTreeSpots.push([-68, tz, 1.2]);
    }

    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.34, 1.7, 6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 }),
      ruralTreeSpots.length
    );
    const canopyInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.35, 0),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82 }),
      ruralTreeSpots.length
    );
    ruralTreeSpots.forEach(([tx, tz, sc], i) => {
      _tmpQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 0.9);
      _tmpScale.set(sc, sc, sc);
      _tmpVec3.set(tx, 0.85 * sc, tz);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      trunkInst.setMatrixAt(i, _tmpMat4);

      _tmpVec3.set(tx, 2.35 * sc, tz);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      canopyInst.setMatrixAt(i, _tmpMat4);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    this.scene.add(trunkInst, canopyInst);

    // Distant Scenic Low-Poly Mountain Range framing the 50x World Horizon!
    const mtnGeo = new THREE.ConeGeometry(28, 36, 6);
    const mtnMat = new THREE.MeshStandardMaterial({ color: 0x4d7c58, roughness: 0.95 });
    const mtnSpots: Array<[number, number, number]> = [
      [-120, -145, 1.3], [-40, -155, 1.6], [50, -160, 1.4], [140, -155, 1.7], [240, -150, 1.5], [330, -120, 1.4],
      [355, -20, 1.6], [350, 80, 1.5], [270, 155, 1.7], [150, 165, 1.4], [30, 160, 1.5], [-115, 130, 1.4],
      [-145, 20, 1.5], [-145, -70, 1.3],
    ];
    const mtnInst = new THREE.InstancedMesh(mtnGeo, mtnMat, mtnSpots.length);
    mtnSpots.forEach(([mx, mz, sc], i) => {
      _tmpQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 0.7);
      _tmpScale.set(sc, sc * 0.95, sc);
      _tmpVec3.set(mx, 16 * sc, mz);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      mtnInst.setMatrixAt(i, _tmpMat4);
    });
    mtnInst.instanceMatrix.needsUpdate = true;
    this.scene.add(mtnInst);
  }

  private buildLandmarks(): void {
    for (const lm of CITY_LANDMARKS) {
      if (lm.id === 'mansion') continue; // Mansion is rendered as VIP Building b_mansion_vip on Estate #21
      const mesh = buildLandmarkMesh(lm.id, this.nightRegistry);
      mesh.position.set(lm.x, 0.04, lm.z);
      mesh.rotation.y = lm.facingAngle;
      this.scene.add(mesh);

      if (lm.id === 'cremation_ground') {
        const flame = mesh.getObjectByName('shanti_pyre_flame');
        if (flame) this.shantiPyreFlame = flame;
      }

      // Generous invisible clickable proxy box
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(10.6, 8.2, 8.6),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(lm.x, 4.1, lm.z);
      hit.rotation.y = lm.facingAngle;
      hit.userData = { pickType: 'landmark', landmarkId: lm.id };
      this.scene.add(hit);
      this.staticPickables.push(hit);
    }
  }

  private buildDispatchAmbulance(): void {
    this.ambulanceBundle = buildDispatchAmbulanceMesh(this.nightRegistry);
    const hosp = LANDMARK_MAP.hospital;
    this.ambulanceBundle.root.position.set(hosp.visitX + 3.2, 0.08, hosp.visitZ);
    this.ambulanceBundle.root.rotation.y = Math.PI / 2;
    this.scene.add(this.ambulanceBundle.root);
  }

  /**
   * 280+ Rich 3D Micro-Details across the city using InstancedMeshes & lightweight groups:
   * dustbins, red Indian postboxes, yellow fire hydrants, roadside benches, flowering planters,
   * manhole covers, speed bumps, riverside stone bollards, bus stop shelters, clouds, river boats,
   * soaring birds, animated fountain water droplets, and twinkling night stars!
   */
  private buildMicroDetails(): void {
    const up = new THREE.Vector3(0, 1, 0);
    const identityQuat = new THREE.Quaternion();

    // 1. Street Dustbins (36 instances)
    const binCoords: [number, number][] = [];
    for (const rx of [-23.4, -4.6, 4.6, 23.4]) {
      for (const rz of [-24, -14, -4.6, 4.6, 14, 24, 32, -32, 0]) {
        if (Math.abs(rz) > 1 && binCoords.length < 36) binCoords.push([rx, rz]);
      }
    }
    const binInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.2, 0.16, 0.62, 7),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 }),
      binCoords.length
    );
    binCoords.forEach(([x, z], i) => {
      _tmpVec3.set(x, 0.44, z);
      _tmpScale.set(1, 1, 1);
      _tmpMat4.compose(_tmpVec3, identityQuat, _tmpScale);
      binInst.setMatrixAt(i, _tmpMat4);
    });
    binInst.instanceMatrix.needsUpdate = true;
    this.scene.add(binInst);

    // 2. Classic Red Indian Postboxes (18 instances)
    const postCoords: [number, number][] = [
      [-23.5, -6], [-5, -23.5], [5, -23.5], [23.5, -6],
      [-23.5, 6], [-5, 23.5], [5, 23.5], [23.5, 6],
      [-32, -16], [-32, 18], [-12, -32], [8, -32],
      [-12, 32], [4, 32], [-23.5, 16], [23.5, 16],
      [-14, -4.8], [14, 4.8],
    ];
    const postInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.95, 8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }),
      postCoords.length
    );
    postCoords.forEach(([x, z], i) => {
      _tmpVec3.set(x, 0.6, z);
      _tmpMat4.compose(_tmpVec3, identityQuat, _tmpScale);
      postInst.setMatrixAt(i, _tmpMat4);
    });
    postInst.instanceMatrix.needsUpdate = true;
    this.scene.add(postInst);

    // 3. Yellow Fire Hydrants (20 instances)
    const hydCoords: [number, number][] = [
      [-4.8, -4.8], [4.8, -4.8], [-4.8, 4.8], [4.8, 4.8],
      [-23.2, -4.8], [-23.2, 4.8], [23.2, -4.8], [23.2, 4.8],
      [-4.8, -23.2], [4.8, -23.2], [-4.8, 23.2], [4.8, 23.2],
      [-23.2, -23.2], [23.2, -23.2], [-23.2, 23.2], [23.2, 23.2],
      [-32.5, -5], [-32.5, 5], [16, -32.2], [-16, 32.2],
    ];
    const hydInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.58, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }),
      hydCoords.length
    );
    hydCoords.forEach(([x, z], i) => {
      _tmpVec3.set(x, 0.42, z);
      _tmpMat4.compose(_tmpVec3, identityQuat, _tmpScale);
      hydInst.setMatrixAt(i, _tmpMat4);
    });
    hydInst.instanceMatrix.needsUpdate = true;
    this.scene.add(hydInst);

    // 4. Roadside Wooden Benches & Riverside Seating (24 instances)
    const benchCoords: [number, number, number][] = [];
    for (let z = -22; z <= 22; z += 6.5) {
      benchCoords.push([31.2, z, Math.PI / 2]);
    }
    for (const x of [-15, -11, 11, 15]) {
      benchCoords.push([x, -4.7, 0], [x, 4.7, 0], [x, -23.3, 0], [x, 23.3, 0]);
    }
    const benchInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.4, 0.34, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 }),
      benchCoords.length
    );
    benchCoords.forEach(([x, z, rot], i) => {
      _tmpVec3.set(x, 0.32, z);
      _tmpQuat.setFromAxisAngle(up, rot);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      benchInst.setMatrixAt(i, _tmpMat4);
    });
    benchInst.instanceMatrix.needsUpdate = true;
    this.scene.add(benchInst);

    // 5. Vibrant Flowering Marigold & Bougainvillea Planters (36 instances)
    const flowerPalette = [0xf59e0b, 0xf43f5e, 0xe879f9, 0xfacc15, 0xfb923c];
    const flowerCoords: [number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      flowerCoords.push([18.5 + Math.cos(a) * 4.2, -9.2 + Math.sin(a) * 4.2]);
    }
    for (const x of [-22, -14, -6, 6, 14, 22]) {
      flowerCoords.push([x, -32.4], [x, 32.4]);
    }
    for (const z of [-20, -12, -4, 4, 12, 20, 26, -26]) {
      flowerCoords.push([-32.4, z]);
    }
    const planterInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.36, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }),
      flowerCoords.length
    );
    const tmpCol = new THREE.Color();
    flowerCoords.forEach(([x, z], i) => {
      _tmpVec3.set(x, 0.36, z);
      _tmpMat4.compose(_tmpVec3, identityQuat, _tmpScale);
      planterInst.setMatrixAt(i, _tmpMat4);
      tmpCol.setHex(flowerPalette[i % flowerPalette.length]);
      planterInst.setColorAt(i, tmpCol);
    });
    planterInst.instanceMatrix.needsUpdate = true;
    if (planterInst.instanceColor) planterInst.instanceColor.needsUpdate = true;
    this.scene.add(planterInst);

    // 6. Road Manhole Covers (18 instances) & Yellow Speed Bumps (12 instances)
    const manholeInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.04, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 }),
      18
    );
    let mIdx = 0;
    for (const r of ROAD_COORDS) {
      for (const off of [-18, -9, 9, 18, -36, 36]) {
        if (mIdx < 18) {
          _tmpVec3.set(off, 0.08, r);
          _tmpMat4.compose(_tmpVec3, identityQuat, _tmpScale);
          manholeInst.setMatrixAt(mIdx++, _tmpMat4);
        }
      }
    }
    manholeInst.instanceMatrix.needsUpdate = true;
    this.scene.add(manholeInst);

    const bumpCoords: [number, number, number][] = [
      [-14, 0, Math.PI / 2], [14, 0, Math.PI / 2],
      [0, -14, 0], [0, 14, 0],
      [-14, -28, Math.PI / 2], [14, -28, Math.PI / 2],
      [-14, 28, Math.PI / 2], [14, 28, Math.PI / 2],
      [-28, -14, 0], [-28, 14, 0], [28, -14, 0], [28, 14, 0],
    ];
    const bumpInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(6.4, 0.08, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65 }),
      bumpCoords.length
    );
    bumpCoords.forEach(([x, z, rot], i) => {
      _tmpVec3.set(x, 0.09, z);
      _tmpQuat.setFromAxisAngle(up, rot);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      bumpInst.setMatrixAt(i, _tmpMat4);
    });
    bumpInst.instanceMatrix.needsUpdate = true;
    this.scene.add(bumpInst);

    // 7. Riverside Promenade Stone Bollards (26 instances)
    const bollardInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.18, 0.72, 7),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }),
      26
    );
    for (let i = 0; i < 26; i++) {
      _tmpVec3.set(32.5, 0.42, -38 + i * 3.05);
      _tmpMat4.compose(_tmpVec3, identityQuat, _tmpScale);
      bollardInst.setMatrixAt(i, _tmpMat4);
    }
    bollardInst.instanceMatrix.needsUpdate = true;
    this.scene.add(bollardInst);

    // 8. 4 City Bus Stop Shelters
    const stops: [number, number, number][] = [
      [-14, -4.6, 0],
      [14, 4.6, Math.PI],
      [-4.6, 14, Math.PI / 2],
      [4.6, -14, -Math.PI / 2],
    ];
    for (const [sx, sz, rot] of stops) {
      const shelter = buildBusStopShelterMesh();
      shelter.position.set(sx, 0.14, sz);
      shelter.rotation.y = rot;
      this.scene.add(shelter);
    }

    // 9. Animated Central Park Fountain Water Droplets (12 droplets)
    const dropGeo = new THREE.SphereGeometry(0.12, 6, 6);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.88 });
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(dropGeo, dropMat);
      mesh.position.set(18.5, 1.4, -9.2);
      this.scene.add(mesh);
      this.fountainDrops.push({
        mesh,
        phase: (i / 12) * Math.PI * 2,
        angle: (i / 12) * Math.PI * 2,
      });
    }

    // 10. Drifting Fluffy Low-Poly Clouds across the 50x World (14 clouds)
    for (let i = 0; i < 14; i++) {
      const cloud = buildCloudMesh(1.5 + (i % 3) * 0.5);
      cloud.position.set(-75 + i * 28, 28 + (i % 3) * 4.0, -56 + ((i * 27) % 112));
      this.scene.add(cloud);
      this.clouds.push({ mesh: cloud, speed: 1.3 + (i % 3) * 0.45 });
    }

    // 11. Animated Wooden Sailboats on the Eastern River (2 boats)
    const boatColors = [0x92400e, 0x0369a1];
    boatColors.forEach((hex, idx) => {
      const boat = buildBoatMesh(hex);
      const bx = 35.4 + idx * 2.2;
      boat.position.set(bx, -0.05, idx === 0 ? -24 : 18);
      this.scene.add(boat);
      this.boats.push({ mesh: boat, zDir: idx === 0 ? 1 : -1, speed: 2.1 + idx * 0.4, baseX: bx });
    });

    // 12. Soaring Birds circling over Live City & Kisanpur Farmlands (10 birds)
    const wingGeo = new THREE.BoxGeometry(0.65, 0.05, 0.22);
    const birdMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let i = 0; i < 10; i++) {
      const bg = new THREE.Group();
      const body = new THREE.Mesh(wingGeo, birdMat);
      bg.add(body);
      this.scene.add(bg);
      this.birds.push({
        mesh: bg,
        angle: (i / 10) * Math.PI * 2,
        radius: 16 + (i % 3) * 8,
        height: 18 + (i % 2) * 3.8,
        speed: 0.4 + (i % 3) * 0.08,
        cx: i < 5 ? 0 : 196,
      });
    }

    // 13. Twinkling Night Stars (90 points, visible in Night Mode)
    const starPositions = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 210;
      starPositions[i * 3 + 1] = 44 + Math.random() * 26;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 210;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 0.75,
      transparent: true,
      opacity: 0,
    });
    this.nightStars = new THREE.Points(starGeo, starMat);
    this.scene.add(this.nightStars);
  }

  private buildCentralPark(cx: number, cz: number): void {
    const parkGroup = new THREE.Group();
    parkGroup.position.set(cx, 0.16, cz);

    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.3, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.78 })
    );
    plaza.position.y = 0.06;
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.9, 0.45, 14),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 })
    );
    basin.position.y = 0.28;
    basin.castShadow = true;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.4 })
    );
    water.position.y = 0.48;
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.32, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
    );
    spout.position.y = 0.72;
    parkGroup.add(plaza, basin, water, spout);

    const benchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.36, 0.45), benchMat);
      bench.position.set(Math.cos(a) * 2.55, 0.26, Math.sin(a) * 2.55);
      bench.rotation.y = -a + Math.PI / 2;
      parkGroup.add(bench);
    }

    this.scene.add(parkGroup);
  }

  private buildElevatedRailway(): void {
    const segments = 310;
    const deckH = 3.6;

    const pillarGeo = new THREE.BoxGeometry(1.1, deckH, 1.1);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
    const deckGeo = new THREE.BoxGeometry(2.8, 0.45, 2.9);
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72 });
    const sleeperGeo = new THREE.BoxGeometry(2.3, 0.12, 0.35);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
    const railGeo = new THREE.BoxGeometry(0.14, 0.14, 2.95);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.82, roughness: 0.22 });

    const deckInst = new THREE.InstancedMesh(deckGeo, deckMat, segments);
    const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, segments);
    const leftRailInst = new THREE.InstancedMesh(railGeo, railMat, segments);
    const rightRailInst = new THREE.InstancedMesh(railGeo, railMat, segments);
    const pillarCount = Math.floor(segments / 6) + 2;
    const pillarInst = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarCount);

    let pIdx = 0;
    for (let i = 0; i < segments; i++) {
      const pt = getRailwayPointAt(i / segments);
      _tmpQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pt.angle);
      _tmpScale.set(1, 1, 1);

      _tmpVec3.set(pt.x, deckH, pt.z);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      deckInst.setMatrixAt(i, _tmpMat4);

      _tmpVec3.set(pt.x, deckH + 0.28, pt.z);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      sleeperInst.setMatrixAt(i, _tmpMat4);

      const rx = Math.cos(pt.angle) * 0.72;
      const rz = -Math.sin(pt.angle) * 0.72;
      _tmpVec3.set(pt.x + rx, deckH + 0.38, pt.z + rz);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      leftRailInst.setMatrixAt(i, _tmpMat4);

      _tmpVec3.set(pt.x - rx, deckH + 0.38, pt.z - rz);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      rightRailInst.setMatrixAt(i, _tmpMat4);

      if (i % 6 === 0 && pIdx < pillarCount) {
        _tmpVec3.set(pt.x, deckH / 2, pt.z);
        _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
        pillarInst.setMatrixAt(pIdx++, _tmpMat4);
      }
    }

    for (const inst of [deckInst, sleeperInst, leftRailInst, rightRailInst, pillarInst]) {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      this.scene.add(inst);
    }
  }

  private buildTraffic(): void {
    const configs: Array<{
      kind: 'car' | 'auto' | 'bus';
      color: string;
      axis: 'x' | 'z';
      roadCoord: number;
      dir: 1 | -1;
      startPos: number;
      minPos: number;
      maxPos: number;
      speed: number;
    }> = [
      // Intercity Highway + City East-West routes (crossing Shahar <-> Gaon along the 3 Highways!)
      { kind: 'bus', color: '#dc2626', axis: 'x', roadCoord: 0, dir: 1, startPos: -24, minPos: -44, maxPos: 192, speed: 7.4 },
      { kind: 'car', color: '#0284c7', axis: 'x', roadCoord: 0, dir: -1, startPos: 112, minPos: -44, maxPos: 192, speed: 10.2 },
      { kind: 'auto', color: '#facc15', axis: 'x', roadCoord: 0, dir: 1, startPos: 62, minPos: -44, maxPos: 192, speed: 7.8 },
      { kind: 'auto', color: '#facc15', axis: 'x', roadCoord: 0, dir: -1, startPos: -14, minPos: -44, maxPos: 44, speed: 7.1 },
      { kind: 'car', color: '#e11d48', axis: 'x', roadCoord: -28, dir: 1, startPos: 74, minPos: -44, maxPos: 192, speed: 10.8 },
      { kind: 'bus', color: '#0ea5e9', axis: 'x', roadCoord: -28, dir: -1, startPos: 145, minPos: -44, maxPos: 192, speed: 8.2 },
      { kind: 'auto', color: '#facc15', axis: 'x', roadCoord: -28, dir: -1, startPos: 18, minPos: -44, maxPos: 44, speed: 7.2 },
      { kind: 'bus', color: '#2563eb', axis: 'x', roadCoord: 28, dir: 1, startPos: 95, minPos: -44, maxPos: 192, speed: 7.6 },
      { kind: 'car', color: '#f59e0b', axis: 'x', roadCoord: 28, dir: -1, startPos: 158, minPos: -44, maxPos: 192, speed: 9.6 },
      // City North-South routes
      { kind: 'bus', color: '#ea580c', axis: 'z', roadCoord: 0, dir: 1, startPos: -26, minPos: -44, maxPos: 44, speed: 6.0 },
      { kind: 'car', color: '#f8fafc', axis: 'z', roadCoord: 0, dir: 1, startPos: 16, minPos: -44, maxPos: 44, speed: 8.4 },
      { kind: 'auto', color: '#facc15', axis: 'z', roadCoord: 0, dir: -1, startPos: 32, minPos: -44, maxPos: 44, speed: 7.3 },
      { kind: 'car', color: '#10b981', axis: 'z', roadCoord: 0, dir: -1, startPos: -10, minPos: -44, maxPos: 44, speed: 8.8 },
      { kind: 'auto', color: '#facc15', axis: 'z', roadCoord: -28, dir: 1, startPos: -16, minPos: -44, maxPos: 44, speed: 7.0 },
      { kind: 'car', color: '#8b5cf6', axis: 'z', roadCoord: 28, dir: -1, startPos: 20, minPos: -44, maxPos: 44, speed: 8.3 },
      // Kisanpur Village North-South link
      { kind: 'auto', color: '#facc15', axis: 'z', roadCoord: 160, dir: 1, startPos: -18, minPos: -42, maxPos: 42, speed: 6.8 },
      { kind: 'car', color: '#16a34a', axis: 'z', roadCoord: 160, dir: -1, startPos: 20, minPos: -42, maxPos: 42, speed: 7.6 },
    ];

    for (const c of configs) {
      const mesh = buildVehicleMesh(c.kind, c.color, this.nightRegistry);
      this.scene.add(mesh);
      this.vehicles.push({
        mesh,
        axis: c.axis,
        roadCoord: c.roadCoord,
        dir: c.dir,
        pos: c.startPos,
        minPos: c.minPos,
        maxPos: c.maxPos,
        baseSpeed: c.speed,
        currentSpeed: c.speed,
        length: c.kind === 'bus' ? 5.6 : c.kind === 'car' ? 3.4 : 2.5,
      });
    }
    this.positionVehicles();
  }

  private buildTrain(): void {
    for (let i = 0; i < 5; i++) {
      const car = buildTrainCarMesh(i === 0, this.nightRegistry);
      this.scene.add(car);
      this.trainCars.push(car);
    }
    this.updateTrain(0);
  }

  private setupWeatherPools(): void {
    // 1. Gentle Rain InstancedMesh (340 crisp angled rain streaks)
    const rainCount = 340;
    const rainGeo = new THREE.BoxGeometry(0.06, 1.45, 0.06);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xcbe8ff,
      transparent: true,
      opacity: 0.7,
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.visible = false;

    for (let i = 0; i < rainCount; i++) {
      this.rainDrops.push({
        x: (Math.random() - 0.5) * 96,
        y: Math.random() * 38,
        z: (Math.random() - 0.5) * 96,
        vy: 26 + Math.random() * 12,
        vx: -2.5,
        vz: 1.5,
        phase: Math.random() * 6,
      });
    }
    this.scene.add(this.rainMesh);

    // 2. Falling Autumn Leaves InstancedMesh (200 warm gold/amber/crimson drifting leaves)
    const leafCount = 200;
    const leafGeo = new THREE.BoxGeometry(0.46, 0.06, 0.34);
    const leafMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.leavesMesh = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
    this.leavesMesh.frustumCulled = false;
    this.leavesMesh.visible = false;

    const autumnPalette = [0xf59e0b, 0xea580c, 0xdc2626, 0xfacc15, 0xd97706, 0xf97316];
    const col = new THREE.Color();
    for (let i = 0; i < leafCount; i++) {
      col.setHex(autumnPalette[i % autumnPalette.length]);
      this.leavesMesh.setColorAt(i, col);
      this.leafDrops.push({
        x: (Math.random() - 0.5) * 96,
        y: Math.random() * 32,
        z: (Math.random() - 0.5) * 96,
        vy: 2.4 + Math.random() * 1.9,
        vx: 1.8 + Math.random() * 1.5,
        vz: 1.1 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
      });
    }
    if (this.leavesMesh.instanceColor) {
      this.leavesMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.leavesMesh);
  }

  private setupConfettiPool(): void {
    const count = 120;
    const geo = new THREE.BoxGeometry(0.28, 0.08, 0.16);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.confettiMesh = new THREE.InstancedMesh(geo, mat, count);
    this.confettiMesh.frustumCulled = false;

    const palette = [0xf43f5e, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xf97316];
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      col.setHex(palette[i % palette.length]);
      this.confettiMesh.setColorAt(i, col);
      this.confettiPool.push({
        active: false,
        pos: new THREE.Vector3(0, -50, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        scale: 1,
      });
      _tmpMat4.makeScale(0, 0, 0);
      this.confettiMesh.setMatrixAt(i, _tmpMat4);
    }
    if (this.confettiMesh.instanceColor) {
      this.confettiMesh.instanceColor.needsUpdate = true;
    }
    this.confettiMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.confettiMesh);
  }

  public triggerConfetti(x: number, y: number, z: number): void {
    let spawned = 0;
    for (const p of this.confettiPool) {
      if (!p.active && spawned < 65) {
        p.active = true;
        p.pos.set(x + (Math.random() - 0.5) * 2.2, y + 1.5, z + (Math.random() - 0.5) * 2.2);
        const angle = Math.random() * Math.PI * 2;
        const speed = 3.2 + Math.random() * 5.2;
        p.vel.set(Math.cos(angle) * speed, 6.5 + Math.random() * 6.5, Math.sin(angle) * speed);
        p.rot.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        p.rotVel.set(
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10
        );
        p.life = 0;
        p.maxLife = 1.6 + Math.random() * 1.1;
        p.scale = 0.8 + Math.random() * 0.7;
        spawned++;
      }
    }
  }

  public syncCityState(state: CityState): void {
    this.targetNight = state.isNight ? 1 : 0;
    if (!this.initializedNight) {
      this.currentNight = this.targetNight;
      this.initializedNight = true;
    }

    this.weatherMode = state.weather;
    this.rainMesh.visible = this.weatherMode === 'rain';
    this.leavesMesh.visible = this.weatherMode === 'leaves';
    for (const rm of this.roadMaterials) {
      rm.roughness = this.weatherMode === 'rain' ? 0.28 : 0.82;
    }

    const oldAgents = new Map<
      string,
      {
        x: number;
        z: number;
        targetX: number;
        targetZ: number;
        state: 'walk' | 'work' | 'idle';
        workProgress: number;
        isFarming: boolean;
        workLocationLabel: string;
        trainState: CitizenAgent['trainState'];
        postTrainTarget: CitizenAgent['postTrainTarget'];
        activity: string;
      }
    >();
    for (const [id, ag] of this.citizenAgents.entries()) {
      oldAgents.set(id, {
        x: ag.bundle.root.position.x,
        z: ag.bundle.root.position.z,
        targetX: ag.targetX,
        targetZ: ag.targetZ,
        state: ag.state,
        workProgress: ag.workProgress,
        isFarming: ag.isFarming,
        workLocationLabel: ag.workLocationLabel,
        trainState: ag.trainState,
        postTrainTarget: ag.postTrainTarget,
        activity: ag.activity,
      });
    }

    this.clearGroup(this.dynamicBuildingsGroup);
    this.clearGroup(this.dynamicCitizensGroup);
    this.clearGroup(this.dynamicPropsGroup);
    this.clearGroup(this.emptyPlotsGroup);
    this.buildingMeshes.clear();
    this.citizenAgents.clear();
    this.dynamicPickables = [];
    this.dynamicWindowMaterials = [];

    const dynamicNightProxy: NightAwareMaterials = {
      windowMaterials: this.dynamicWindowMaterials,
      lampBulbMaterials: this.nightRegistry.lampBulbMaterials,
      lampGlowMaterials: this.nightRegistry.lampGlowMaterials,
      headlightMaterials: this.nightRegistry.headlightMaterials,
    };

    const occupiedPlots = new Set(state.buildings.map((b) => b.plotId));

    // 1. Empty Plots
    for (const plot of CITY_PLOTS) {
      if (occupiedPlots.has(plot.id) || plot.zone === 'Estate') continue;
      const signTex = createPlotSignTexture(plot.id, this.maxAnisotropy);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(6.4, 0.12, 6.4),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85 })
      );
      pad.position.set(plot.x, 0.16, plot.z);
      pad.receiveShadow = true;
      pad.userData = { pickType: 'plot', plotId: plot.id };
      this.emptyPlotsGroup.add(pad);
      this.dynamicPickables.push(pad);
    }

    // 2. Buildings (Cabins, Houses, Towers, Tiwari Mansion)
    const residentsByBuilding = new Map<string, number>();
    for (const c of state.citizens) {
      residentsByBuilding.set(c.buildingId, (residentsByBuilding.get(c.buildingId) ?? 0) + 1);
    }

    for (const b of state.buildings) {
      const plot = PLOT_MAP[b.plotId];
      if (!plot) continue;
      const bMesh = buildStructureMesh(b, residentsByBuilding.get(b.id) ?? 1, dynamicNightProxy);
      bMesh.position.set(plot.x, 0.14, plot.z);
      bMesh.rotation.y = plot.facingAngle;
      this.dynamicBuildingsGroup.add(bMesh);
      this.buildingMeshes.set(b.id, bMesh);

      const hitW = b.type === 'mansion' ? 14.2 : 6.2;
      const hitD = b.type === 'mansion' ? 10.2 : 6.2;
      const hitH = b.type === 'tower' ? 14 : b.type === 'mansion' ? 8.2 : b.type === 'house' ? 6.5 : 4.5;
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(hitW, hitH, hitD),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(plot.x, hitH / 2, plot.z);
      hit.userData =
        b.type === 'mansion'
          ? { pickType: 'landmark', landmarkId: 'mansion' }
          : { pickType: 'building', id: b.id, plotId: b.plotId };
      this.dynamicBuildingsGroup.add(hit);
      this.dynamicPickables.push(hit);
    }

    // 3. Citizens & Job Props (cremated citizens are memorialized at Shanti Dham, not left on street)
    const propSlotOffsetByPlot = new Map<number, number>();
    for (const c of state.citizens) {
      const building = state.buildings.find((b) => b.id === c.buildingId);
      const plot = building ? PLOT_MAP[building.plotId] : CITY_PLOTS[0];
      const slotIdx = propSlotOffsetByPlot.get(plot.id) ?? 0;
      propSlotOffsetByPlot.set(plot.id, slotIdx + 1);

      const job = getJobById(c.jobId);
      const propAngle = slotIdx * 1.45;
      const propDist = slotIdx === 0 ? 0 : 1.7 + slotIdx * 0.55;
      const workX = plot.workX + (slotIdx === 0 ? 0 : Math.cos(propAngle) * propDist);
      const workZ = plot.workZ + (slotIdx === 0 ? 0 : Math.sin(propAngle) * propDist);

      if (slotIdx < 3 && !c.isVip && !c.isCremated) {
        const propMesh = buildJobPropMesh(job.prop, job.accentColor);
        propMesh.position.set(workX, 0.15, workZ);
        propMesh.rotation.y = plot.facingAngle;
        this.dynamicPropsGroup.add(propMesh);
      }

      // Skip spawning physical body if already cremated at Shanti Dham
      if (c.isDead && c.isCremated) continue;

      const bundle = buildCitizenMesh(c, this.shadowTex);
      const prev = oldAgents.get(c.id);
      const spawnX = prev ? prev.x : workX + (Math.random() - 0.5) * 1.6;
      const spawnZ = prev ? prev.z : workZ + (Math.random() - 0.5) * 1.6;
      bundle.root.position.set(spawnX, 0.15, spawnZ);

      const isRidingTrain =
        prev?.trainState === 'onboard_to_village' || prev?.trainState === 'onboard_to_city';

      // Hide body if currently inside the ambulance heading to Shanti Dham or riding Express Train
      if (
        isRidingTrain ||
        (this.ambulanceTargetCitizenId === c.id &&
          (this.ambulancePhase === 'to_cremation' || this.ambulancePhase === 'cremating'))
      ) {
        bundle.root.visible = false;
      }

      this.dynamicCitizensGroup.add(bundle.root);

      bundle.root.traverse((child) => {
        if (child instanceof THREE.Mesh && child.userData?.pickType === 'citizen') {
          this.dynamicPickables.unshift(child);
        }
      });

      const homeRegion: 'city' | 'village' = plot.region === 'village' ? 'village' : 'city';
      const isAgri = isAgriculturalJob(c.jobId);
      const assignedFarm = FARMLANDS[slotIdx % FARMLANDS.length];
      const realWorkX = isAgri ? assignedFarm.x + (Math.random() - 0.5) * 10 : workX;
      const realWorkZ = isAgri ? assignedFarm.z + (Math.random() - 0.5) * 8 : workZ;
      const defaultWorkLabel = isAgri ? assignedFarm.name : `${job.title} Workstation`;

      const agent: CitizenAgent = {
        id: c.id,
        username: c.username,
        jobId: c.jobId,
        jobTitle: job.title,
        jobCategory: job.category,
        homeRegion,
        bundle,
        homeX: plot.workX,
        homeZ: plot.workZ,
        workX: realWorkX,
        workZ: realWorkZ,
        targetX: prev ? prev.targetX : realWorkX,
        targetZ: prev ? prev.targetZ : realWorkZ,
        state: c.isDead ? 'idle' : prev ? prev.state : 'walk',
        stateTimer: 2 + Math.random() * 3,
        workProgress: prev ? prev.workProgress : 0,
        workDuration: isAgri ? 9.5 : 8.0,
        isFarming: prev ? prev.isFarming : isAgri,
        workLocationLabel: prev ? prev.workLocationLabel : defaultWorkLabel,
        trainState: c.isDead ? 'none' : prev ? prev.trainState : 'none',
        postTrainTarget: prev ? prev.postTrainTarget : null,
        walkPhase: Math.random() * Math.PI * 2,
        speed: 2.55 + Math.random() * 0.85,
        mateId: c.mateId,
        isDead: c.isDead,
        activity: c.isDead
          ? `Deceased (${c.causeOfDeath ?? 'Unknown'}) — Awaiting Ambulance`
          : prev
            ? prev.activity
            : c.brain.activity || (isAgri ? `Heading to ${assignedFarm.name}` : `Heading to ${job.title} work`),
      };

      if (!prev && !c.isDead) {
        this.assignNextAutonomousTask(agent);
      }
      this.citizenAgents.set(c.id, agent);

      // Automatically enqueue deceased citizen for 3D Ambulance pickup -> Shanti Dham Cremation!
      if (c.isDead && !c.isCremated) {
        const alreadyQueued =
          this.ambulanceTargetCitizenId === c.id ||
          this.pendingCremations.some((p) => p.id === c.id);
        if (!alreadyQueued) {
          this.pendingCremations.push({
            id: c.id,
            name: c.displayName ? `${c.displayName} (${c.username})` : c.username,
            x: spawnX,
            z: spawnZ,
          });
        }
      }
    }

    // Remove revived citizens from ambulance queue
    const aliveIds = new Set(state.citizens.filter((c) => !c.isDead).map((c) => c.id));
    this.pendingCremations = this.pendingCremations.filter((p) => !aliveIds.has(p.id));
    if (this.ambulanceTargetCitizenId && aliveIds.has(this.ambulanceTargetCitizenId)) {
      this.ambulanceTargetCitizenId = null;
      this.ambulanceTargetName = null;
      this.ambulancePhase = 'returning';
      this.emitAmbulanceStatus();
    }

    this.applyLightingBlend(this.currentNight);
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  private assignNextAutonomousTask(ag: CitizenAgent): void {
    const pos = ag.bundle.root.position;
    const currentRegion = getRegionAt(pos.x, pos.z);
    const inVillageSide = currentRegion === 'village' || currentRegion === 'farmland';
    const roll = Math.random();

    // 1. Farmers & Village Citizens (or anyone currently on the Kisanpur side)
    if (inVillageSide) {
      if (isAgriculturalJob(ag.jobId) && roll < 0.48) {
        const farm = FARMLANDS[Math.floor(Math.random() * FARMLANDS.length)];
        ag.targetX = farm.x + (Math.random() - 0.5) * (farm.width * 0.6);
        ag.targetZ = farm.z + (Math.random() - 0.5) * (farm.depth * 0.55);
        ag.isFarming = true;
        ag.workLocationLabel = farm.name;
        ag.state = 'walk';
        ag.activity = `Walking to ${farm.name} to harvest ${farm.cropType}`;
        return;
      }
      if (roll < 0.66) {
        const lm = Math.random() < 0.5 ? LANDMARK_MAP.kisan_mandi : LANDMARK_MAP.village_chaupal;
        ag.targetX = lm.visitX + (Math.random() - 0.5) * 3.5;
        ag.targetZ = lm.visitZ + (Math.random() - 0.5) * 3.5;
        ag.isFarming = false;
        ag.workLocationLabel = lm.name;
        ag.state = 'walk';
        ag.activity = lm.id === 'kisan_mandi' ? 'Trading fresh harvest at Kisan Mandi' : 'Chatting under Banyan Chaupal';
        return;
      }
      if (roll < 0.84) {
        // Board the Express Train at Kisanpur Gram Station to commute to Live City!
        const cityLm = Math.random() < 0.5 ? LANDMARK_MAP.bank : LANDMARK_MAP.media_house;
        this.queueCitizenForTrain(ag, 'to_city', {
          x: cityLm.visitX + (Math.random() - 0.5) * 2.5,
          z: cityLm.visitZ + (Math.random() - 0.5) * 2.5,
          activity: `Arrived in Live City — visiting ${cityLm.name}`,
          workLabel: cityLm.name,
        });
        return;
      }
      const vNode = VILLAGE_WALK_POINTS[Math.floor(Math.random() * VILLAGE_WALK_POINTS.length)];
      ag.targetX = vNode.x + (Math.random() - 0.5) * 2.5;
      ag.targetZ = vNode.z + (Math.random() - 0.5) * 2.5;
      ag.isFarming = false;
      ag.state = 'walk';
      ag.activity = 'Strolling through Kisanpur Village lanes';
      return;
    }

    // 2. City Side Residents
    if (ag.jobCategory === 'Police & Law Force' && roll < 0.35) {
      const lm = LANDMARK_MAP.police_station;
      ag.targetX = lm.visitX + (Math.random() - 0.5) * 4;
      ag.targetZ = lm.visitZ;
      ag.isFarming = false;
      ag.workLocationLabel = 'City Police Station Duty';
      ag.state = 'walk';
      ag.activity = 'On patrol near City Police Station';
      return;
    }
    if (ag.jobCategory === 'Underworld & Evil Roles' && roll < 0.34) {
      const lm = LANDMARK_MAP.bank;
      ag.targetX = lm.visitX;
      ag.targetZ = lm.visitZ + (Math.random() - 0.5) * 4;
      ag.isFarming = false;
      ag.workLocationLabel = 'Bank Vault Heist Recon';
      ag.state = 'walk';
      ag.activity = 'Scouting Live City Central Bank';
      return;
    }
    if (roll < 0.42) {
      // Go to actual workplace & perform a paid work shift!
      ag.targetX = ag.workX + (Math.random() - 0.5) * 1.4;
      ag.targetZ = ag.workZ + (Math.random() - 0.5) * 1.4;
      ag.isFarming = false;
      ag.workLocationLabel = `${ag.jobTitle} Shift`;
      ag.state = 'walk';
      ag.activity = `Heading to ${ag.jobTitle} shift`;
      return;
    }
    if (roll < 0.58) {
      // Commute via Express Train from Live City Central Junction -> Kisanpur Village!
      const destFarmOrMandi =
        Math.random() < 0.55
          ? {
              x: LANDMARK_MAP.kisan_mandi.visitX,
              z: LANDMARK_MAP.kisan_mandi.visitZ,
              activity: 'Shopping organic produce at Kisanpur Mandi',
              workLabel: 'Kisanpur Mandi',
            }
          : {
              x: LANDMARK_MAP.village_chaupal.visitX,
              z: LANDMARK_MAP.village_chaupal.visitZ,
              activity: 'Visiting friends at Kisanpur Banyan Chaupal',
              workLabel: 'Banyan Chaupal',
            };
      this.queueCitizenForTrain(ag, 'to_village', destFarmOrMandi);
      return;
    }
    if (roll < 0.74) {
      ag.targetX = 18.5 + (Math.random() - 0.5) * 6.0;
      ag.targetZ = -9.2 + (Math.random() - 0.5) * 6.0;
      ag.isFarming = false;
      ag.state = 'walk';
      ag.activity = 'Relaxing by Central Park Fountain';
      return;
    }
    if (roll < 0.88) {
      const landmarks: LandmarkId[] = ['police_station', 'hospital', 'bank', 'media_house', 'mansion'];
      const chosen = LANDMARK_MAP[landmarks[Math.floor(Math.random() * landmarks.length)]];
      ag.targetX = chosen.visitX + (Math.random() - 0.5) * 2.2;
      ag.targetZ = chosen.visitZ + (Math.random() - 0.5) * 2.2;
      ag.isFarming = false;
      ag.state = 'walk';
      ag.activity = `Visiting ${chosen.name}`;
      return;
    }
    const node = SIDEWALK_RING_POINTS[Math.floor(Math.random() * SIDEWALK_RING_POINTS.length)];
    ag.targetX = node.x + (Math.random() - 0.5) * 1.4;
    ag.targetZ = node.z + (Math.random() - 0.5) * 1.4;
    ag.isFarming = false;
    ag.state = 'walk';
    ag.activity = 'Strolling along Live City Avenue';
  }

  private queueCitizenForTrain(
    ag: CitizenAgent,
    direction: 'to_village' | 'to_city',
    postTarget: { x: number; z: number; activity: string; isFarming?: boolean; workLabel?: string }
  ): void {
    const boardingStation = direction === 'to_village' ? LANDMARK_MAP.city_station : LANDMARK_MAP.village_station;
    ag.trainState = direction === 'to_village' ? 'waiting_city' : 'waiting_village';
    ag.postTrainTarget = postTarget;
    ag.targetX = boardingStation.visitX + (Math.random() - 0.5) * 3.0;
    ag.targetZ = boardingStation.visitZ + (Math.random() - 0.5) * 2.0;
    ag.state = 'walk';
    ag.activity =
      direction === 'to_village'
        ? 'Heading to Live City Central Junction for Kisanpur Express'
        : 'Heading to Kisanpur Station for Live City Express';
  }

  public setSimSpeed(speed: SimSpeed): void {
    this.simSpeed = speed;
  }

  public setFollowCitizen(citizenId: string | null): void {
    this.followCitizenId = citizenId;
    if (citizenId) {
      this.followTrain = false;
      this.trackedCitizenId = citizenId;
      this.flyTargetPos = null;
      this.flyCamPos = null;
    }
  }

  public setFollowCameraMode(mode: FollowCameraMode): void {
    this.followCameraMode = mode;
  }

  public setFollowTrain(enabled: boolean): void {
    this.followTrain = enabled;
    if (enabled) {
      this.followCitizenId = null;
      this.flyTargetPos = null;
      this.flyCamPos = null;
    }
  }

  public setTrackedCitizen(citizenId: string | null): void {
    this.trackedCitizenId = citizenId;
    if (!citizenId) {
      this.callbacks.onTelemetry(null);
    }
  }

  public flyToRegion(region: 'city' | 'village' | 'farmlands' | 'highway' | 'train'): void {
    this.followCitizenId = null;
    if (region === 'train') {
      this.setFollowTrain(true);
      return;
    }
    this.followTrain = false;
    if (region === 'city') {
      this.flyTargetPos = new THREE.Vector3(0, 1.5, 0);
      this.flyCamPos = new THREE.Vector3(64, 54, 64);
    } else if (region === 'village') {
      this.flyTargetPos = new THREE.Vector3(176, 1.5, 0);
      this.flyCamPos = new THREE.Vector3(236, 52, 62);
    } else if (region === 'farmlands') {
      this.flyTargetPos = new THREE.Vector3(244, 1.5, 0);
      this.flyCamPos = new THREE.Vector3(296, 54, 64);
    } else if (region === 'highway') {
      this.flyTargetPos = new THREE.Vector3(96, 1.5, 0);
      this.flyCamPos = new THREE.Vector3(145, 58, 72);
    }
  }

  public flyToCitizen(citizenId: string, withConfetti = true): void {
    const agent = this.citizenAgents.get(citizenId);
    if (!agent) return;
    this.followTrain = false;
    const p = agent.bundle.root.position;
    this.flyTargetPos = new THREE.Vector3(p.x, 1.2, p.z);
    this.flyCamPos = new THREE.Vector3(p.x + 18, 16.5, p.z + 18);
    if (withConfetti) {
      this.triggerConfetti(p.x, 1.2, p.z);
    }
  }

  public flyToPlot(plotId: number, withConfetti = true): void {
    const plot = PLOT_MAP[plotId];
    if (!plot) return;
    this.followCitizenId = null;
    this.followTrain = false;
    this.flyTargetPos = new THREE.Vector3(plot.x, 2.2, plot.z);
    this.flyCamPos = new THREE.Vector3(plot.x + 24, 22, plot.z + 24);
    if (withConfetti) {
      this.triggerConfetti(plot.x, 2.5, plot.z);
    }
  }

  public flyToLandmark(landmarkId: LandmarkId): void {
    const lm = LANDMARK_MAP[landmarkId];
    if (!lm) return;
    this.followCitizenId = null;
    this.followTrain = false;
    this.flyTargetPos = new THREE.Vector3(lm.x, 2.5, lm.z);
    this.flyCamPos = new THREE.Vector3(lm.x + 25, 22, lm.z + 25);
    if (landmarkId !== 'cremation_ground') {
      this.triggerConfetti(lm.x, 3.0, lm.z);
    }
  }

  public flyToAmbulance(): void {
    if (!this.ambulanceBundle) return;
    this.followCitizenId = null;
    this.followTrain = false;
    const p = this.ambulanceBundle.root.position;
    this.flyTargetPos = new THREE.Vector3(p.x, 1.5, p.z);
    this.flyCamPos = new THREE.Vector3(p.x + 19, 17, p.z + 19);
  }

  public directCitizenToDestination(
    citizenId: string,
    destination: BrainDestination,
    activity: string
  ): void {
    const ag = this.citizenAgents.get(citizenId);
    if (!ag || ag.isDead) return;
    // Do not interrupt a citizen currently seated inside the Express Train
    if (ag.trainState === 'onboard_to_city' || ag.trainState === 'onboard_to_village') return;

    const currentRegion = getRegionAt(ag.bundle.root.position.x, ag.bundle.root.position.z);
    const currentlyInVillage = currentRegion === 'village' || currentRegion === 'farmland';

    let tx = ag.homeX;
    let tz = ag.homeZ;
    let destIsVillage = ag.homeRegion === 'village';
    let isFarming = false;
    let workLabel = `${ag.jobTitle} Shift`;

    if (destination === 'home') {
      tx = ag.homeX;
      tz = ag.homeZ;
      destIsVillage = ag.homeRegion === 'village';
    } else if (destination === 'work') {
      tx = ag.workX;
      tz = ag.workZ;
      destIsVillage = ag.workX > 120;
      isFarming = isAgriculturalJob(ag.jobId);
    } else if (destination === 'farmlands') {
      const farm = FARMLANDS[Math.floor(Math.random() * FARMLANDS.length)];
      tx = farm.x + (Math.random() - 0.5) * 9;
      tz = farm.z + (Math.random() - 0.5) * 7;
      destIsVillage = true;
      isFarming = true;
      workLabel = farm.name;
    } else if (destination === 'park') {
      tx = 18.5 + (Math.random() - 0.5) * 4.5;
      tz = -9.2 + (Math.random() - 0.5) * 4.5;
      destIsVillage = false;
    } else if (destination === 'avenue') {
      if (currentlyInVillage) {
        const vn = VILLAGE_WALK_POINTS[Math.floor(Math.random() * VILLAGE_WALK_POINTS.length)];
        tx = vn.x;
        tz = vn.z;
        destIsVillage = true;
      } else {
        const node = SIDEWALK_RING_POINTS[Math.floor(Math.random() * SIDEWALK_RING_POINTS.length)];
        tx = node.x;
        tz = node.z;
        destIsVillage = false;
      }
    } else {
      const lm = LANDMARK_MAP[destination];
      if (lm) {
        tx = lm.visitX + (Math.random() - 0.5) * 2.2;
        tz = lm.visitZ + (Math.random() - 0.5) * 2.2;
        destIsVillage = lm.region === 'village';
        workLabel = lm.name;
      }
    }

    // If destination is in the OTHER region (City <-> Village), automatically take the Express Train!
    if (currentlyInVillage !== destIsVillage) {
      this.queueCitizenForTrain(ag, destIsVillage ? 'to_village' : 'to_city', {
        x: tx,
        z: tz,
        activity,
        isFarming,
        workLabel,
      });
      return;
    }

    ag.trainState = 'none';
    ag.postTrainTarget = null;
    ag.targetX = tx;
    ag.targetZ = tz;
    ag.isFarming = isFarming;
    ag.workLocationLabel = workLabel;
    ag.activity = activity;
    ag.state = 'walk';
    ag.stateTimer = 4;
  }

  public launchFestivalConfetti(): void {
    this.triggerConfetti(0, 6, 0);
  }

  public resetCamera(): void {
    this.followCitizenId = null;
    this.followTrain = false;
    this.flyTargetPos = new THREE.Vector3(0, 0, 0);
    this.flyCamPos = new THREE.Vector3(66, 56, 66);
  }

  private emitAmbulanceStatus(): void {
    this.callbacks.onAmbulanceUpdate({
      phase: this.ambulancePhase,
      citizenId: this.ambulanceTargetCitizenId,
      citizenName: this.ambulanceTargetName,
    });
  }

  private driveAmbulanceToward(tx: number, tz: number, speed: number, dt: number): boolean {
    const pos = this.ambulanceBundle.root.position;
    const dx = tx - pos.x;
    const dz = tz - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.25) return true;
    const step = Math.min(dist, speed * dt);
    pos.x += (dx / dist) * step;
    pos.z += (dz / dist) * step;
    this.ambulanceBundle.root.rotation.y = Math.atan2(dx, dz);
    return false;
  }

  private updateAmbulanceAndCremation(dt: number, nowSec: number): void {
    if (!this.ambulanceBundle) return;

    // Gentle idle pyre flame flicker at Shanti Dham
    if (this.shantiPyreFlame) {
      const isActiveFire = this.ambulancePhase === 'cremating';
      const baseScale = isActiveFire ? 1.55 : 0.42;
      const flicker = Math.sin(nowSec * 14) * (isActiveFire ? 0.24 : 0.06);
      this.shantiPyreFlame.scale.set(
        baseScale + flicker * 0.5,
        baseScale + flicker,
        baseScale + flicker * 0.5
      );
    }

    // Dispatch next pending deceased citizen if idle
    if (this.ambulancePhase === 'idle' && this.pendingCremations.length > 0) {
      const next = this.pendingCremations.shift()!;
      this.ambulanceTargetCitizenId = next.id;
      this.ambulanceTargetName = next.name;
      this.ambulancePickupX = next.x;
      this.ambulancePickupZ = next.z;
      this.ambulancePhase = 'en_route';
      this.ambulanceTimer = 0;
      this.emitAmbulanceStatus();
    }

    // Strobe Red & Blue Emergency Lights whenever active
    const emergencyActive = this.ambulancePhase !== 'idle';
    if (emergencyActive) {
      this.ambulanceSirenTime += dt * 9.5;
      const flashRed = Math.sin(this.ambulanceSirenTime) > 0;
      this.ambulanceBundle.redBeacon.color.setHex(flashRed ? 0xff1e1e : 0x3b0a0a);
      this.ambulanceBundle.blueBeacon.color.setHex(flashRed ? 0x0a1c4a : 0x38bdf8);
    } else {
      this.ambulanceBundle.redBeacon.color.setHex(0x450a0a);
      this.ambulanceBundle.blueBeacon.color.setHex(0x172554);
      return;
    }

    const ghat = LANDMARK_MAP.cremation_ground;
    const hosp = LANDMARK_MAP.hospital;

    if (this.ambulancePhase === 'en_route') {
      const arrived = this.driveAmbulanceToward(this.ambulancePickupX, this.ambulancePickupZ, 16.5, dt);
      if (arrived) {
        this.ambulancePhase = 'loading';
        this.ambulanceTimer = 1.2;
        this.emitAmbulanceStatus();
      }
    } else if (this.ambulancePhase === 'loading') {
      this.ambulanceTimer -= dt;
      if (this.ambulanceTimer <= 0) {
        // Load fallen citizen into ambulance stretcher
        if (this.ambulanceTargetCitizenId) {
          const ag = this.citizenAgents.get(this.ambulanceTargetCitizenId);
          if (ag) {
            ag.bundle.root.visible = false;
            ag.activity = 'Transported by Ambulance to Shanti Dham';
          }
        }
        this.ambulancePhase = 'to_cremation';
        this.emitAmbulanceStatus();
      }
    } else if (this.ambulancePhase === 'to_cremation') {
      const arrived = this.driveAmbulanceToward(ghat.visitX, ghat.visitZ, 15.5, dt);
      if (arrived) {
        this.ambulancePhase = 'cremating';
        this.ambulanceTimer = 2.0;
        this.emitAmbulanceStatus();
      }
    } else if (this.ambulancePhase === 'cremating') {
      this.ambulanceTimer -= dt;
      if (this.ambulanceTimer <= 0) {
        const finishedId = this.ambulanceTargetCitizenId;
        this.ambulanceTargetCitizenId = null;
        this.ambulanceTargetName = null;
        this.ambulancePhase = 'returning';
        this.emitAmbulanceStatus();
        if (finishedId) {
          this.callbacks.onCremationComplete(finishedId);
        }
      }
    } else if (this.ambulancePhase === 'returning') {
      const arrived = this.driveAmbulanceToward(hosp.visitX + 3.2, hosp.visitZ, 13.5, dt);
      if (arrived) {
        this.ambulanceBundle.root.rotation.y = Math.PI / 2;
        this.ambulancePhase = 'idle';
        this.emitAmbulanceStatus();
      }
    }
  }

  private updateMicroDetails(dt: number, nowSec: number): void {
    // 1. Drifting Clouds across 50x World
    for (const c of this.clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 315) c.mesh.position.x = -85;
    }

    // 2. River Sailboats gliding gently
    for (const b of this.boats) {
      b.mesh.position.z += b.zDir * b.speed * dt;
      b.mesh.position.y = -0.04 + Math.sin(nowSec * 2.5 + b.baseX) * 0.04;
      b.mesh.rotation.y = b.zDir > 0 ? 0 : Math.PI;
      if (b.mesh.position.z > 36) b.zDir = -1;
      if (b.mesh.position.z < -36) b.zDir = 1;
    }

    // 3. Soaring Birds over Live City & Kisanpur Farmlands
    for (const bird of this.birds) {
      bird.angle += bird.speed * dt;
      bird.mesh.position.set(
        bird.cx + Math.cos(bird.angle) * bird.radius,
        bird.height + Math.sin(nowSec * 3.5 + bird.angle) * 0.6,
        Math.sin(bird.angle) * bird.radius
      );
      bird.mesh.rotation.y = -bird.angle;
      bird.mesh.rotation.z = Math.sin(nowSec * 10 + bird.radius) * 0.25;
    }

    // 4. Fountain Water Droplets
    for (const d of this.fountainDrops) {
      const cycle = (nowSec * 1.8 + d.phase) % 1;
      const r = cycle * 1.15;
      const y = 1.25 + Math.sin(cycle * Math.PI) * 1.35;
      d.mesh.position.set(18.5 + Math.cos(d.angle) * r, y, -9.2 + Math.sin(d.angle) * r);
    }

    // 5. Countryside Windmill Rotors spinning smoothly
    for (const rotor of this.windmillRotors) {
      rotor.rotation.z -= dt * 1.45;
    }

    // 6. Kisanpur Farm Tractors plowing crop lanes
    for (const tr of this.tractors) {
      tr.x += tr.dir * tr.speed * dt;
      if (tr.x >= tr.maxX) {
        tr.x = tr.maxX;
        tr.dir = -1;
      } else if (tr.x <= tr.minX) {
        tr.x = tr.minX;
        tr.dir = 1;
      }
      tr.mesh.position.set(tr.x, 0.14, tr.z);
      tr.mesh.rotation.y = tr.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    }

    // 7. Grazing Dairy Cows in Kisanpur Pasture
    for (const cow of this.cows) {
      const wanderX = Math.sin(nowSec * 0.35 + cow.phase) * 2.2;
      const wanderZ = Math.cos(nowSec * 0.28 + cow.phase) * 1.6;
      cow.mesh.position.set(cow.baseX + wanderX, 0.15, cow.baseZ + wanderZ);
      cow.mesh.rotation.y = Math.atan2(
        Math.cos(nowSec * 0.35 + cow.phase) * 0.77,
        -Math.sin(nowSec * 0.28 + cow.phase) * 0.45
      );
    }

    // 8. Twinkling Night Stars
    if (this.nightStars) {
      const sm = this.nightStars.material as THREE.PointsMaterial;
      sm.opacity = this.currentNight * 0.85;
    }
  }

  private positionVehicles(): void {
    for (const v of this.vehicles) {
      if (v.axis === 'x') {
        const laneZ = v.roadCoord + (v.dir === 1 ? LANE_OFFSET : -LANE_OFFSET);
        v.mesh.position.set(v.pos, 0.08, laneZ);
        v.mesh.rotation.y = v.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        const laneX = v.roadCoord + (v.dir === 1 ? -LANE_OFFSET : LANE_OFFSET);
        v.mesh.position.set(laneX, 0.08, v.pos);
        v.mesh.rotation.y = v.dir === 1 ? 0 : Math.PI;
      }
    }
  }

  private updateTraffic(dt: number): void {
    // Full 14-second cycle:
    // 0.0 - 5.2s: N-S GREEN, E-W RED
    // 5.2 - 6.7s: N-S YELLOW, E-W RED
    // 6.7 - 7.0s: ALL RED clearance
    // 7.0 - 12.2s: E-W GREEN, N-S RED
    // 12.2 - 13.7s: E-W YELLOW, N-S RED
    // 13.7 - 14.0s: ALL RED clearance
    this.trafficPhaseTime = (this.trafficPhaseTime + dt) % 14.0;
    const t = this.trafficPhaseTime;

    const nsPhase: 'green' | 'yellow' | 'red' =
      t < 5.2 ? 'green' : t < 6.7 ? 'yellow' : 'red';
    const ewPhase: 'green' | 'yellow' | 'red' =
      t >= 7.0 && t < 12.2 ? 'green' : t >= 12.2 && t < 13.7 ? 'yellow' : 'red';

    const RED_ON = 0xef4444;
    const RED_OFF = 0x3f1010;
    const YEL_ON = 0xfacc15;
    const YEL_OFF = 0x3b2f06;
    const GRN_ON = 0x22c55e;
    const GRN_OFF = 0x0a381d;

    for (const sig of this.trafficLights) {
      sig.nsRed.color.setHex(nsPhase === 'red' ? RED_ON : RED_OFF);
      sig.nsYellow.color.setHex(nsPhase === 'yellow' ? YEL_ON : YEL_OFF);
      sig.nsGreen.color.setHex(nsPhase === 'green' ? GRN_ON : GRN_OFF);

      sig.ewRed.color.setHex(ewPhase === 'red' ? RED_ON : RED_OFF);
      sig.ewYellow.color.setHex(ewPhase === 'yellow' ? YEL_ON : YEL_OFF);
      sig.ewGreen.color.setHex(ewPhase === 'green' ? GRN_ON : GRN_OFF);
    }

    for (const v of this.vehicles) {
      let shouldStop = false;
      const myPhase = v.axis === 'z' ? nsPhase : ewPhase;

      // Vehicles stop cleanly before crosswalk on both RED and YELLOW inside Live City
      if (myPhase !== 'green' && v.pos >= -36 && v.pos <= 36) {
        for (const inter of ROAD_COORDS) {
          const distToInter = (inter - v.pos) * v.dir;
          if (distToInter > 4.2 && distToInter < 8.4) {
            shouldStop = true;
            break;
          }
        }
      }

      // Queue cleanly behind stopped vehicles ahead in the same lane
      if (!shouldStop) {
        for (const other of this.vehicles) {
          if (
            other === v ||
            other.axis !== v.axis ||
            other.roadCoord !== v.roadCoord ||
            other.dir !== v.dir
          ) {
            continue;
          }
          const gap = (other.pos - v.pos) * v.dir;
          if (gap > 0 && gap < (v.length + other.length) * 0.5 + 3.2) {
            shouldStop = true;
            break;
          }
        }
      }

      const targetSpd = shouldStop ? 0 : v.baseSpeed;
      v.currentSpeed = THREE.MathUtils.damp(v.currentSpeed, targetSpd, 6.5, dt);
      v.pos += v.currentSpeed * v.dir * dt;

      if (v.pos > v.maxPos) v.pos = v.minPos;
      if (v.pos < v.minPos) v.pos = v.maxPos;
    }

    this.positionVehicles();
  }

  private emitTrainTelemetry(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastTrainEmitAt < 500) return;
    this.lastTrainEmitAt = now;
    const stationName =
      this.trainPhase === 'boarding_city'
        ? 'Live City Central Junction'
        : this.trainPhase === 'boarding_village'
          ? 'Kisanpur Gram Station'
          : 'Intercity Express Corridor';
    const nextStationName =
      this.trainPhase === 'moving_to_village' || this.trainPhase === 'boarding_city'
        ? 'Kisanpur Gram Station'
        : 'Live City Central Junction';
    const passengerNames: string[] = [];
    for (const id of this.trainOnboardIds) {
      const ag = this.citizenAgents.get(id);
      if (ag) passengerNames.push(ag.username);
    }
    this.callbacks.onTrainUpdate({
      phase: this.trainPhase,
      stationName,
      nextStationName,
      passengersOnboard: this.trainOnboardIds.size,
      passengerNames,
      dwellRemaining: Math.max(0, Number(this.trainDwellTimer.toFixed(1))),
    });
  }

  private handleStationStop(station: 'city' | 'village'): void {
    const lm = station === 'city' ? LANDMARK_MAP.city_station : LANDMARK_MAP.village_station;
    const stationName = station === 'city' ? 'Live City Central Junction' : 'Kisanpur Gram Station';

    // 1. Disembark arriving passengers!
    for (const ag of this.citizenAgents.values()) {
      if (ag.isDead) continue;
      if (
        (station === 'city' && ag.trainState === 'onboard_to_city') ||
        (station === 'village' && ag.trainState === 'onboard_to_village')
      ) {
        this.trainOnboardIds.delete(ag.id);
        ag.trainState = 'none';
        ag.bundle.root.visible = true;
        ag.bundle.root.position.set(
          lm.visitX + (Math.random() - 0.5) * 3.0,
          0.15,
          lm.visitZ + (Math.random() - 0.5) * 2.0
        );
        if (ag.postTrainTarget) {
          ag.targetX = ag.postTrainTarget.x;
          ag.targetZ = ag.postTrainTarget.z;
          ag.activity = ag.postTrainTarget.activity;
          ag.isFarming = Boolean(ag.postTrainTarget.isFarming);
          if (ag.postTrainTarget.workLabel) ag.workLocationLabel = ag.postTrainTarget.workLabel;
          ag.postTrainTarget = null;
        } else {
          this.assignNextAutonomousTask(ag);
        }
        ag.state = 'walk';
        this.callbacks.onTrainTripComplete(ag.id, stationName);
      }
    }

    // 2. Board waiting passengers on this platform!
    for (const ag of this.citizenAgents.values()) {
      if (ag.isDead) continue;
      const wantsBoard =
        (station === 'city' && ag.trainState === 'waiting_city') ||
        (station === 'village' && ag.trainState === 'waiting_village');
      if (!wantsBoard) continue;
      const dist = Math.hypot(
        ag.bundle.root.position.x - lm.visitX,
        ag.bundle.root.position.z - lm.visitZ
      );
      if (dist <= 9.5) {
        ag.trainState = station === 'city' ? 'onboard_to_village' : 'onboard_to_city';
        ag.bundle.root.visible = false;
        ag.activity =
          station === 'city'
            ? 'Riding Intercity Express → Kisanpur Village'
            : 'Riding Intercity Express → Live City Central';
        this.trainOnboardIds.add(ag.id);
      }
    }
  }

  private updateTrain(dt: number): void {
    const cruiseSpeed = 0.0175;

    if (this.trainPhase === 'boarding_city' || this.trainPhase === 'boarding_village') {
      this.trainCurrentSpeed = 0;
      // Continuously board any waiting citizens who arrive at platform during the 3.8s stop!
      this.handleStationStop(this.trainPhase === 'boarding_city' ? 'city' : 'village');
      this.trainDwellTimer -= dt;
      if (this.trainDwellTimer <= 0) {
        this.trainPhase = this.trainPhase === 'boarding_city' ? 'moving_to_village' : 'moving_to_city';
        this.emitTrainTelemetry(true);
      }
    } else {
      const targetStopT = this.trainPhase === 'moving_to_village' ? VILLAGE_STATION_T : CITY_STATION_T;
      let distAhead = (targetStopT - this.trainProgress + 1) % 1;
      // Smooth braking approach near platform
      const desiredSpeed = distAhead < 0.035 ? Math.max(0.004, cruiseSpeed * (distAhead / 0.035)) : cruiseSpeed;
      this.trainCurrentSpeed = THREE.MathUtils.damp(this.trainCurrentSpeed, desiredSpeed, 4.5, dt);

      const step = this.trainCurrentSpeed * dt;
      if (distAhead <= step + 0.0025 && this.trainLastStation !== (this.trainPhase === 'moving_to_village' ? 'village' : 'city')) {
        this.trainProgress = targetStopT;
        this.trainCurrentSpeed = 0;
        const arrivedAt: 'city' | 'village' = this.trainPhase === 'moving_to_village' ? 'village' : 'city';
        this.trainLastStation = arrivedAt;
        this.trainPhase = arrivedAt === 'village' ? 'boarding_village' : 'boarding_city';
        this.trainDwellTimer = 3.8;
        this.handleStationStop(arrivedAt);
        this.emitTrainTelemetry(true);
      } else {
        this.trainProgress = (this.trainProgress + step) % 1;
        if (distAhead > 0.05) {
          this.trainLastStation = null;
        }
      }
    }

    const spacing = 0.0082;
    for (let i = 0; i < this.trainCars.length; i++) {
      const t = (this.trainProgress - i * spacing + 1) % 1;
      const pt = getRailwayPointAt(t);
      const car = this.trainCars[i];
      car.position.set(pt.x, 3.92, pt.z);
      car.rotation.y = pt.angle;
    }

    this.emitTrainTelemetry(false);
  }

  private updateWeather(dt: number): void {
    if (this.weatherMode === 'rain') {
      _tmpEuler.set(0.08, 0, -0.1);
      _tmpQuat.setFromEuler(_tmpEuler);
      _tmpScale.set(1, 1, 1);
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y -= d.vy * dt;
        d.x += d.vx * dt;
        d.z += d.vz * dt;
        if (d.y < 0.2) {
          d.y = 32 + Math.random() * 8;
          d.x = (Math.random() - 0.5) * 96;
          d.z = (Math.random() - 0.5) * 96;
        }
        _tmpVec3.set(d.x, d.y, d.z);
        _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
        this.rainMesh.setMatrixAt(i, _tmpMat4);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    } else if (this.weatherMode === 'leaves') {
      _tmpScale.set(1, 1, 1);
      for (let i = 0; i < this.leafDrops.length; i++) {
        const d = this.leafDrops[i];
        d.phase += dt * 2.4;
        d.y -= d.vy * dt;
        d.x += (d.vx + Math.sin(d.phase) * 1.4) * dt;
        d.z += (d.vz + Math.cos(d.phase * 0.8) * 1.2) * dt;
        if (d.y < 0.15 || d.x > 52 || d.z > 52) {
          d.y = 26 + Math.random() * 10;
          d.x = (Math.random() - 0.5) * 96;
          d.z = (Math.random() - 0.5) * 96;
        }
        _tmpEuler.set(d.phase, d.phase * 0.7, Math.sin(d.phase) * 0.8);
        _tmpQuat.setFromEuler(_tmpEuler);
        _tmpVec3.set(d.x, d.y, d.z);
        _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
        this.leavesMesh.setMatrixAt(i, _tmpMat4);
      }
      this.leavesMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private updateCitizens(dt: number): void {
    const coachCar = this.trainCars[1] ?? this.trainCars[0];
    for (const ag of this.citizenAgents.values()) {
      if (ag.isDead) continue;

      // 1. Onboard the Intercity Express Train! Sync position to coach so Follow Camera rides with them
      if (ag.trainState === 'onboard_to_village' || ag.trainState === 'onboard_to_city') {
        if (coachCar) {
          ag.bundle.root.position.set(coachCar.position.x, coachCar.position.y + 0.2, coachCar.position.z);
          ag.bundle.bodyPivot.rotation.y = coachCar.rotation.y;
        }
        ag.workProgress = 0;
        continue;
      }

      // 2. Mate Following (only if leader is walking in the same region and not on a train)
      if (
        ag.mateId &&
        ag.id > ag.mateId &&
        ag.trainState === 'none'
      ) {
        const leader = this.citizenAgents.get(ag.mateId);
        if (
          leader &&
          !leader.isDead &&
          leader.trainState === 'none' &&
          Math.hypot(
            leader.bundle.root.position.x - ag.bundle.root.position.x,
            leader.bundle.root.position.z - ag.bundle.root.position.z
          ) < 42
        ) {
          const lp = leader.bundle.root.position;
          ag.targetX = lp.x + 1.35;
          ag.targetZ = lp.z + 0.9;
          ag.state = 'walk';
          ag.activity = 'Walking together with partner ♥';
        }
      }

      const pos = ag.bundle.root.position;
      const dx = ag.targetX - pos.x;
      const dz = ag.targetZ - pos.z;
      const dist = Math.hypot(dx, dz);

      if (ag.state === 'walk' && dist > 0.45) {
        const step = Math.min(dist, ag.speed * dt);
        pos.x += (dx / dist) * step;
        pos.z += (dz / dist) * step;

        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - ag.bundle.bodyPivot.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ag.bundle.bodyPivot.rotation.y += diff * Math.min(1, dt * 8);

        ag.walkPhase += step * 3.8;
        const swing = Math.sin(ag.walkPhase) * 0.65;
        ag.bundle.leftLeg.rotation.x = swing;
        ag.bundle.rightLeg.rotation.x = -swing;
        ag.bundle.leftArm.rotation.x = -swing * 0.8;
        ag.bundle.rightArm.rotation.x = swing * 0.8;
        ag.bundle.bodyPivot.position.y = Math.abs(Math.sin(ag.walkPhase)) * 0.08;
        continue;
      }

      // Arrived at Train Platform -> Wait patiently until Express Train stops!
      if (ag.trainState === 'waiting_city' || ag.trainState === 'waiting_village') {
        ag.bundle.leftLeg.rotation.x = THREE.MathUtils.damp(ag.bundle.leftLeg.rotation.x, 0, 8, dt);
        ag.bundle.rightLeg.rotation.x = THREE.MathUtils.damp(ag.bundle.rightLeg.rotation.x, 0, 8, dt);
        ag.bundle.leftArm.rotation.x = THREE.MathUtils.damp(ag.bundle.leftArm.rotation.x, 0, 8, dt);
        ag.bundle.rightArm.rotation.x = THREE.MathUtils.damp(ag.bundle.rightArm.rotation.x, 0, 8, dt);
        ag.activity =
          ag.trainState === 'waiting_city'
            ? 'Waiting on Platform 1 for Kisanpur Express Train'
            : 'Waiting on Kisanpur Platform for City Express Train';
        continue;
      }

      // 3. Arrived at a Farm or Workplace -> Start Real Paid Work / Farming Shift!
      const nearWork = Math.hypot(pos.x - ag.workX, pos.z - ag.workZ) < 4.5;
      const inFarmZone = getRegionAt(pos.x, pos.z) === 'farmland';
      if (ag.state === 'walk' && (ag.isFarming || inFarmZone || nearWork)) {
        ag.state = 'work';
        ag.workProgress = 0;
        ag.activity =
          ag.isFarming || inFarmZone
            ? `Farming & harvesting at ${ag.workLocationLabel}`
            : `Working live ${ag.jobTitle} shift`;
      }

      if (ag.state === 'work') {
        // Active Working / Harvesting Arm & Body Animation!
        ag.walkPhase += dt * 7.2;
        ag.bundle.leftLeg.rotation.x = THREE.MathUtils.damp(ag.bundle.leftLeg.rotation.x, 0, 8, dt);
        ag.bundle.rightLeg.rotation.x = THREE.MathUtils.damp(ag.bundle.rightLeg.rotation.x, 0, 8, dt);
        ag.bundle.leftArm.rotation.x = -0.55 + Math.sin(ag.walkPhase) * 0.45;
        ag.bundle.rightArm.rotation.x = -0.55 - Math.sin(ag.walkPhase) * 0.45;
        ag.bundle.bodyPivot.position.y = Math.abs(Math.sin(ag.walkPhase * 0.5)) * 0.04;

        ag.workProgress += dt / ag.workDuration;
        if (ag.workProgress >= 1) {
          ag.workProgress = 0;
          const isHarvest = ag.isFarming || inFarmZone;
          const earned = isHarvest
            ? 4200 + Math.floor(Math.random() * 2100)
            : 1400 + Math.floor(Math.random() * 2400);
          const summary = isHarvest
            ? `Harvested fresh crops at ${ag.workLocationLabel} (+₹${earned.toLocaleString('en-IN')})`
            : `Completed ${ag.jobTitle} work shift (+₹${earned.toLocaleString('en-IN')})`;
          this.callbacks.onWorkShiftComplete(ag.id, earned, summary, isHarvest);
          ag.state = 'idle';
          ag.stateTimer = 1.6 + Math.random() * 2.0;
          ag.activity = summary;
        }
        continue;
      }

      // 4. Idle / Socializing pause -> then pick next autonomous task
      ag.bundle.leftLeg.rotation.x = THREE.MathUtils.damp(ag.bundle.leftLeg.rotation.x, 0, 8, dt);
      ag.bundle.rightLeg.rotation.x = THREE.MathUtils.damp(ag.bundle.rightLeg.rotation.x, 0, 8, dt);
      ag.bundle.leftArm.rotation.x = THREE.MathUtils.damp(ag.bundle.leftArm.rotation.x, 0, 8, dt);
      ag.bundle.rightArm.rotation.x = THREE.MathUtils.damp(ag.bundle.rightArm.rotation.x, 0, 8, dt);
      ag.bundle.bodyPivot.position.y = THREE.MathUtils.damp(ag.bundle.bodyPivot.position.y, 0, 8, dt);

      if (!(ag.mateId && ag.id > ag.mateId)) {
        ag.stateTimer -= dt;
        if (ag.stateTimer <= 0) {
          this.assignNextAutonomousTask(ag);
          ag.stateTimer = 2.0 + Math.random() * 3.2;
        }
      }
    }
  }

  private updateConfetti(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < this.confettiPool.length; i++) {
      const p = this.confettiPool[i];
      if (!p.active) continue;
      anyDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _tmpMat4.makeScale(0, 0, 0);
        this.confettiMesh.setMatrixAt(i, _tmpMat4);
        continue;
      }
      p.vel.y -= 14.5 * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.rot.x += p.rotVel.x * dt;
      p.rot.y += p.rotVel.y * dt;
      p.rot.z += p.rotVel.z * dt;
      const fade = Math.max(0.01, 1 - p.life / p.maxLife) * p.scale;
      _tmpQuat.setFromEuler(p.rot);
      _tmpScale.set(fade, fade, fade);
      _tmpMat4.compose(p.pos, _tmpQuat, _tmpScale);
      this.confettiMesh.setMatrixAt(i, _tmpMat4);
    }
    if (anyDirty) {
      this.confettiMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private applyLightingBlend(n: number): void {
    const baseDaySky = this.weatherMode === 'rain' ? RAIN_SKY : DAY_SKY;
    const bg = baseDaySky.clone().lerp(NIGHT_SKY, n);
    this.scene.background = bg;
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(bg);
    }

    const rainDim = this.weatherMode === 'rain' ? 0.72 : 1.0;
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.85 * rainDim, 0.12, n);

    this.keyLight.color.copy(DAY_SUN).lerp(NIGHT_MOON, n);
    this.keyLight.intensity = THREE.MathUtils.lerp(1.95 * rainDim, 0.34, n);
    this.hemiLight.color.copy(DAY_HEMI_SKY).lerp(NIGHT_HEMI_SKY, n);
    this.hemiLight.groundColor.copy(DAY_HEMI_GROUND).lerp(NIGHT_HEMI_GROUND, n);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.9, 0.24, n);
    this.rimLight.intensity = THREE.MathUtils.lerp(0.45, 0.16, n);

    const winEmissive = THREE.MathUtils.lerp(0.05, 2.2, n);
    for (const m of this.nightRegistry.windowMaterials) {
      m.emissiveIntensity = winEmissive;
    }
    for (const m of this.dynamicWindowMaterials) {
      m.emissiveIntensity = winEmissive;
    }
    for (const m of this.nightRegistry.lampBulbMaterials) {
      m.emissiveIntensity = THREE.MathUtils.lerp(0.08, 2.8, n);
    }
    for (const m of this.nightRegistry.lampGlowMaterials) {
      m.opacity = n * 0.85;
    }
    for (const m of this.nightRegistry.headlightMaterials) {
      m.emissiveIntensity = THREE.MathUtils.lerp(0.25, 2.4, n);
    }
  }

  private updateCameraControls(realDt: number): void {
    // 1. Watch / Ride the Intercity Express Train
    if (this.followTrain && this.trainCars.length > 0) {
      const loco = this.trainCars[0];
      const p = loco.position;
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, p.x, 5.5, realDt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, p.y + 0.6, 5.5, realDt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, p.z, 5.5, realDt);

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, p.x + 22, 4.5, realDt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, p.y + 16, 4.5, realDt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, p.z + 22, 4.5, realDt);
    } else if (this.followCitizenId) {
      // 2. Upgraded 3-Mode Director Follow Camera (Isometric / Close Over-Shoulder / Cinematic Orbit)
      const ag = this.citizenAgents.get(this.followCitizenId);
      if (ag) {
        const p = ag.bundle.root.position;
        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, p.x, 6.2, realDt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, p.y + 1.35, 6.2, realDt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, p.z, 6.2, realDt);

        let desiredCamX = p.x + 16;
        let desiredCamY = p.y + 14.5;
        let desiredCamZ = p.z + 16;

        if (this.followCameraMode === 'close') {
          const yaw = ag.bundle.bodyPivot.rotation.y;
          desiredCamX = p.x - Math.sin(yaw) * 6.8 + Math.cos(yaw) * 1.4;
          desiredCamY = p.y + 4.6;
          desiredCamZ = p.z - Math.cos(yaw) * 6.8 - Math.sin(yaw) * 1.4;
        } else if (this.followCameraMode === 'orbit') {
          this.followOrbitAngle += realDt * 0.45;
          desiredCamX = p.x + Math.cos(this.followOrbitAngle) * 11.5;
          desiredCamY = p.y + 7.6;
          desiredCamZ = p.z + Math.sin(this.followOrbitAngle) * 11.5;
        }

        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredCamX, 5.2, realDt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredCamY, 5.2, realDt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredCamZ, 5.2, realDt);
      }
    } else if (this.flyTargetPos && this.flyCamPos) {
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.flyTargetPos.x, 4.5, realDt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.flyTargetPos.y, 4.5, realDt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.flyTargetPos.z, 4.5, realDt);

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.flyCamPos.x, 4.5, realDt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.flyCamPos.y, 4.5, realDt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.flyCamPos.z, 4.5, realDt);

      if (
        this.camera.position.distanceTo(this.flyCamPos) < 0.25 &&
        this.controls.target.distanceTo(this.flyTargetPos) < 0.15
      ) {
        this.flyTargetPos = null;
        this.flyCamPos = null;
      }
    }

    const panSpeed = 42 * realDt;
    let moveX = 0;
    let moveZ = 0;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) moveZ -= 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) moveZ += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) moveX -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) moveX += 1;

    if (moveX !== 0 || moveZ !== 0) {
      this.flyTargetPos = null;
      this.flyCamPos = null;
      this.followTrain = false;
      if (this.followCitizenId) {
        this.followCitizenId = null;
        this.callbacks.onFollowStop();
      }
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

      _tmpVec3.set(0, 0, 0).addScaledVector(forward, -moveZ * panSpeed).addScaledVector(right, moveX * panSpeed);
      this.camera.position.add(_tmpVec3);
      this.controls.target.add(_tmpVec3);
    }

    this.controls.update();
  }

  private emitTelemetryIfNeeded(now: number): void {
    const id = this.followCitizenId ?? this.trackedCitizenId;
    if (!id || now - this.lastTelemetryAt < 400) return;
    this.lastTelemetryAt = now;
    const ag = this.citizenAgents.get(id);
    if (!ag) return;
    const pos = ag.bundle.root.position;
    this.callbacks.onTelemetry({
      citizenId: id,
      activity: ag.activity,
      zone: getZoneNameAt(pos.x, pos.z),
      region: getRegionAt(pos.x, pos.z),
      workProgress: Math.round(ag.workProgress * 100),
      onTrain: ag.trainState === 'onboard_to_village' || ag.trainState === 'onboard_to_city',
      x: Math.round(pos.x),
      z: Math.round(pos.z),
    });
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const realDt = Math.min(Math.max(rawDt, 0.001), 0.12);
    const simDt = realDt * this.simSpeed;

    const nightDt = Math.min(Math.max(rawDt, 0.001), 0.25);
    if (Math.abs(this.currentNight - this.targetNight) > 0.002) {
      this.currentNight = THREE.MathUtils.damp(this.currentNight, this.targetNight, 6.5, nightDt);
      if (Math.abs(this.currentNight - this.targetNight) <= 0.008) {
        this.currentNight = this.targetNight;
      }
      this.applyLightingBlend(this.currentNight);
    }

    if (simDt > 0) {
      const nowSec = now * 0.001;
      this.updateTraffic(simDt);
      this.updateTrain(simDt);
      this.updateCitizens(simDt);
      this.updateWeather(simDt);
      this.updateAmbulanceAndCremation(simDt, nowSec);
      this.updateMicroDetails(simDt, nowSec);
      if (this.waterMesh) {
        const wMat = this.waterMesh.material as THREE.MeshStandardMaterial;
        wMat.roughness = 0.16 + Math.sin(now * 0.002) * 0.04;
      }
    }

    this.updateConfetti(realDt);
    this.updateCameraControls(realDt);
    this.emitTelemetryIfNeeded(now);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private onResize = (): void => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent): void => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 7) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const allPickables = [...this.dynamicPickables, ...this.staticPickables];
    const hits = this.raycaster.intersectObjects(allPickables, false);

    if (hits.length > 0) {
      const data = hits[0].object.userData;
      if (data?.pickType === 'citizen') {
        this.callbacks.onSelect({ kind: 'citizen', id: data.id });
      } else if (data?.pickType === 'landmark') {
        this.callbacks.onSelect({ kind: 'landmark', landmarkId: data.landmarkId });
      } else if (data?.pickType === 'building') {
        this.callbacks.onSelect({ kind: 'building', id: data.id });
      } else if (data?.pickType === 'plot') {
        this.callbacks.onSelect({ kind: 'plot', plotId: data.plotId });
      }
    } else {
      this.callbacks.onSelect(null);
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    this.keysPressed.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
  };

  private onBlur = (): void => {
    this.keysPressed.clear();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
