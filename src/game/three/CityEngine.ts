import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getJobById } from '../../data/jobs';
import {
  CITY_LANDMARKS,
  CITY_PLOTS,
  LANDMARK_MAP,
  LANE_OFFSET,
  PLOT_MAP,
  ROAD_COORDS,
  ROAD_WIDTH,
  SIDEWALK_RING_POINTS,
  getRailwayPointAt,
  getZoneNameAt,
} from '../cityLayout';
import {
  AmbulancePhase,
  AmbulanceTelemetry,
  BrainDestination,
  CitizenLiveTelemetry,
  CityState,
  InspectorSelection,
  LandmarkId,
  SimSpeed,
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
  buildDispatchAmbulanceMesh,
  buildJobPropMesh,
  buildLandmarkMesh,
  buildStreetLamp,
  buildStructureMesh,
  buildTrafficLightMast,
  buildTrainCarMesh,
  buildTreeMesh,
  buildVehicleMesh,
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
  baseSpeed: number;
  currentSpeed: number;
  length: number;
}

interface CitizenAgent {
  id: string;
  bundle: CitizenMeshBundle;
  homeX: number;
  homeZ: number;
  workX: number;
  workZ: number;
  targetX: number;
  targetZ: number;
  state: 'walk' | 'idle';
  stateTimer: number;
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
  private trainProgress = 0;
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

  // 280+ Live 3D Micro-Details Animation Handles
  private clouds: Array<{ mesh: THREE.Group; speed: number }> = [];
  private boats: Array<{ mesh: THREE.Group; zDir: number; speed: number; baseX: number }> = [];
  private birds: Array<{ mesh: THREE.Group; angle: number; radius: number; height: number; speed: number }> = [];
  private fountainDrops: Array<{ mesh: THREE.Mesh; phase: number; angle: number }> = [];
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
    this.scene.fog = new THREE.Fog(DAY_SKY.getHex(), 95, 225);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(34, width / height, 1, 450);
    this.camera.position.set(66, 56, 66);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2.22;
    this.controls.minPolarAngle = Math.PI / 7;
    this.controls.minDistance = 16;
    this.controls.maxDistance = 165;
    this.controls.target.set(0, 0, 0);
    this.controls.addEventListener('start', () => {
      this.flyTargetPos = null;
      this.flyCamPos = null;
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
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x65b85c, roughness: 0.92 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(440, 440), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(122, 122),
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

    // 10. Drifting Fluffy Low-Poly Clouds (8 clouds)
    for (let i = 0; i < 8; i++) {
      const cloud = buildCloudMesh(1.4 + (i % 3) * 0.45);
      cloud.position.set(-65 + i * 19, 27 + (i % 3) * 3.5, -48 + ((i * 23) % 92));
      this.scene.add(cloud);
      this.clouds.push({ mesh: cloud, speed: 1.2 + (i % 3) * 0.45 });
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

    // 12. Soaring Birds circling overhead (6 birds)
    const wingGeo = new THREE.BoxGeometry(0.65, 0.05, 0.22);
    const birdMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let i = 0; i < 6; i++) {
      const bg = new THREE.Group();
      const body = new THREE.Mesh(wingGeo, birdMat);
      bg.add(body);
      this.scene.add(bg);
      this.birds.push({
        mesh: bg,
        angle: (i / 6) * Math.PI * 2,
        radius: 16 + (i % 3) * 7,
        height: 18 + (i % 2) * 3.5,
        speed: 0.42 + (i % 3) * 0.08,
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
    const segments = 144;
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
    const pillarCount = Math.floor(segments / 5);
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

      if (i % 5 === 0 && pIdx < pillarCount) {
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
      speed: number;
    }> = [
      { kind: 'bus', color: '#dc2626', axis: 'x', roadCoord: 0, dir: 1, startPos: -32, speed: 6.2 },
      { kind: 'auto', color: '#facc15', axis: 'x', roadCoord: 0, dir: 1, startPos: 12, speed: 7.4 },
      { kind: 'car', color: '#0284c7', axis: 'x', roadCoord: 0, dir: -1, startPos: 26, speed: 8.6 },
      { kind: 'auto', color: '#facc15', axis: 'x', roadCoord: 0, dir: -1, startPos: -14, speed: 7.1 },
      { kind: 'bus', color: '#ea580c', axis: 'z', roadCoord: 0, dir: 1, startPos: -26, speed: 6.0 },
      { kind: 'car', color: '#f8fafc', axis: 'z', roadCoord: 0, dir: 1, startPos: 16, speed: 8.4 },
      { kind: 'auto', color: '#facc15', axis: 'z', roadCoord: 0, dir: -1, startPos: 32, speed: 7.3 },
      { kind: 'car', color: '#10b981', axis: 'z', roadCoord: 0, dir: -1, startPos: -10, speed: 8.8 },
      { kind: 'car', color: '#e11d48', axis: 'x', roadCoord: -28, dir: 1, startPos: -22, speed: 8.2 },
      { kind: 'auto', color: '#facc15', axis: 'x', roadCoord: -28, dir: -1, startPos: 18, speed: 7.2 },
      { kind: 'bus', color: '#2563eb', axis: 'x', roadCoord: 28, dir: 1, startPos: -18, speed: 6.4 },
      { kind: 'car', color: '#f59e0b', axis: 'x', roadCoord: 28, dir: -1, startPos: 24, speed: 8.5 },
      { kind: 'auto', color: '#facc15', axis: 'z', roadCoord: -28, dir: 1, startPos: -16, speed: 7.0 },
      { kind: 'car', color: '#8b5cf6', axis: 'z', roadCoord: 28, dir: -1, startPos: 20, speed: 8.3 },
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

    const oldPositions = new Map<string, { x: number; z: number }>();
    for (const [id, ag] of this.citizenAgents.entries()) {
      oldPositions.set(id, { x: ag.bundle.root.position.x, z: ag.bundle.root.position.z });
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
      const prev = oldPositions.get(c.id);
      const spawnX = prev ? prev.x : workX + (Math.random() - 0.5) * 1.6;
      const spawnZ = prev ? prev.z : workZ + (Math.random() - 0.5) * 1.6;
      bundle.root.position.set(spawnX, 0.15, spawnZ);

      // Hide body if currently inside the ambulance heading to Shanti Dham
      if (
        this.ambulanceTargetCitizenId === c.id &&
        (this.ambulancePhase === 'to_cremation' || this.ambulancePhase === 'cremating')
      ) {
        bundle.root.visible = false;
      }

      this.dynamicCitizensGroup.add(bundle.root);

      bundle.root.traverse((child) => {
        if (child instanceof THREE.Mesh && child.userData?.pickType === 'citizen') {
          this.dynamicPickables.unshift(child);
        }
      });

      const firstTarget = this.pickNextWalkTarget(plot.workX, plot.workZ, job.category);
      this.citizenAgents.set(c.id, {
        id: c.id,
        bundle,
        homeX: plot.workX,
        homeZ: plot.workZ,
        workX,
        workZ,
        targetX: firstTarget.x,
        targetZ: firstTarget.z,
        state: c.isDead ? 'idle' : 'walk',
        stateTimer: 2 + Math.random() * 3,
        walkPhase: Math.random() * Math.PI * 2,
        speed: 2.4 + Math.random() * 0.9,
        mateId: c.mateId,
        isDead: c.isDead,
        activity: c.isDead
          ? `Deceased (${c.causeOfDeath ?? 'Unknown'}) — Awaiting Ambulance`
          : c.brain.activity || firstTarget.activity,
      });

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

  private pickNextWalkTarget(
    homeX: number,
    homeZ: number,
    jobCategory?: string
  ): { x: number; z: number; activity: string } {
    const roll = Math.random();
    if (jobCategory === 'Police & Law Force' && roll < 0.35) {
      const lm = LANDMARK_MAP.police_station;
      return { x: lm.visitX + (Math.random() - 0.5) * 4, z: lm.visitZ, activity: 'Patrolling near City Police Station' };
    }
    if (jobCategory === 'Underworld & Evil Roles' && roll < 0.35) {
      const lm = LANDMARK_MAP.bank;
      return { x: lm.visitX, z: lm.visitZ + (Math.random() - 0.5) * 4, activity: 'Scouting Live City Central Bank' };
    }
    if (roll < 0.28) {
      return {
        x: homeX + (Math.random() - 0.5) * 2.4,
        z: homeZ + (Math.random() - 0.5) * 2.4,
        activity: 'Heading back home / workplace',
      };
    }
    if (roll < 0.48) {
      return {
        x: 18.5 + (Math.random() - 0.5) * 6.0,
        z: -9.2 + (Math.random() - 0.5) * 6.0,
        activity: 'Relaxing at Central Park Fountain',
      };
    }
    if (roll < 0.68) {
      const landmarks: LandmarkId[] = ['police_station', 'hospital', 'bank', 'media_house', 'mansion'];
      const chosen = LANDMARK_MAP[landmarks[Math.floor(Math.random() * landmarks.length)]];
      return {
        x: chosen.visitX + (Math.random() - 0.5) * 2.2,
        z: chosen.visitZ + (Math.random() - 0.5) * 2.2,
        activity: `Visiting ${chosen.name}`,
      };
    }
    const node = SIDEWALK_RING_POINTS[Math.floor(Math.random() * SIDEWALK_RING_POINTS.length)];
    return {
      x: node.x + (Math.random() - 0.5) * 1.4,
      z: node.z + (Math.random() - 0.5) * 1.4,
      activity: 'Strolling along City Avenue',
    };
  }

  public setSimSpeed(speed: SimSpeed): void {
    this.simSpeed = speed;
  }

  public setFollowCitizen(citizenId: string | null): void {
    this.followCitizenId = citizenId;
    if (citizenId) {
      this.trackedCitizenId = citizenId;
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

  public flyToCitizen(citizenId: string, withConfetti = true): void {
    const agent = this.citizenAgents.get(citizenId);
    if (!agent) return;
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
    this.flyTargetPos = new THREE.Vector3(lm.x, 2.5, lm.z);
    this.flyCamPos = new THREE.Vector3(lm.x + 25, 22, lm.z + 25);
    if (landmarkId !== 'cremation_ground') {
      this.triggerConfetti(lm.x, 3.0, lm.z);
    }
  }

  public flyToAmbulance(): void {
    if (!this.ambulanceBundle) return;
    this.followCitizenId = null;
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
    ag.activity = activity;
    ag.state = 'walk';
    ag.stateTimer = 4;

    if (destination === 'home') {
      ag.targetX = ag.homeX;
      ag.targetZ = ag.homeZ;
    } else if (destination === 'work') {
      ag.targetX = ag.workX;
      ag.targetZ = ag.workZ;
    } else if (destination === 'park') {
      ag.targetX = 18.5 + (Math.random() - 0.5) * 4.5;
      ag.targetZ = -9.2 + (Math.random() - 0.5) * 4.5;
    } else if (destination === 'avenue') {
      const node = SIDEWALK_RING_POINTS[Math.floor(Math.random() * SIDEWALK_RING_POINTS.length)];
      ag.targetX = node.x;
      ag.targetZ = node.z;
    } else {
      const lm = LANDMARK_MAP[destination];
      if (lm) {
        ag.targetX = lm.visitX + (Math.random() - 0.5) * 2.0;
        ag.targetZ = lm.visitZ + (Math.random() - 0.5) * 2.0;
      }
    }
  }

  public launchFestivalConfetti(): void {
    this.triggerConfetti(0, 6, 0);
  }

  public resetCamera(): void {
    this.followCitizenId = null;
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
    // 1. Drifting Clouds
    for (const c of this.clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 75) c.mesh.position.x = -75;
    }

    // 2. River Sailboats gliding gently
    for (const b of this.boats) {
      b.mesh.position.z += b.zDir * b.speed * dt;
      b.mesh.position.y = -0.04 + Math.sin(nowSec * 2.5 + b.baseX) * 0.04;
      b.mesh.rotation.y = b.zDir > 0 ? 0 : Math.PI;
      if (b.mesh.position.z > 36) b.zDir = -1;
      if (b.mesh.position.z < -36) b.zDir = 1;
    }

    // 3. Soaring Birds
    for (const bird of this.birds) {
      bird.angle += bird.speed * dt;
      bird.mesh.position.set(
        Math.cos(bird.angle) * bird.radius,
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

    // 5. Twinkling Night Stars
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

      // Vehicles stop cleanly before crosswalk on both RED and YELLOW
      if (myPhase !== 'green') {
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

      if (v.pos > 44) v.pos = -44;
      if (v.pos < -44) v.pos = 44;
    }

    this.positionVehicles();
  }

  private updateTrain(dt: number): void {
    this.trainProgress = (this.trainProgress + dt * 0.022) % 1;
    const spacing = 0.0175;
    for (let i = 0; i < this.trainCars.length; i++) {
      const t = (this.trainProgress - i * spacing + 1) % 1;
      const pt = getRailwayPointAt(t);
      const car = this.trainCars[i];
      car.position.set(pt.x, 3.92, pt.z);
      car.rotation.y = pt.angle;
    }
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
    for (const ag of this.citizenAgents.values()) {
      if (ag.isDead) continue;

      if (ag.mateId && ag.id > ag.mateId) {
        const leader = this.citizenAgents.get(ag.mateId);
        if (leader && !leader.isDead) {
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

      if (ag.state === 'walk' && dist > 0.35) {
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
      } else {
        ag.bundle.leftLeg.rotation.x = THREE.MathUtils.damp(ag.bundle.leftLeg.rotation.x, 0, 8, dt);
        ag.bundle.rightLeg.rotation.x = THREE.MathUtils.damp(ag.bundle.rightLeg.rotation.x, 0, 8, dt);
        ag.bundle.leftArm.rotation.x = THREE.MathUtils.damp(ag.bundle.leftArm.rotation.x, 0, 8, dt);
        ag.bundle.rightArm.rotation.x = THREE.MathUtils.damp(ag.bundle.rightArm.rotation.x, 0, 8, dt);
        ag.bundle.bodyPivot.position.y = THREE.MathUtils.damp(ag.bundle.bodyPivot.position.y, 0, 8, dt);

        if (!(ag.mateId && ag.id > ag.mateId)) {
          ag.stateTimer -= dt;
          if (ag.stateTimer <= 0) {
            const next = this.pickNextWalkTarget(ag.homeX, ag.homeZ);
            ag.targetX = next.x;
            ag.targetZ = next.z;
            ag.activity = next.activity;
            ag.state = 'walk';
            ag.stateTimer = 2.0 + Math.random() * 3.5;
          }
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
    // Live Citizen Follow Camera
    if (this.followCitizenId) {
      const ag = this.citizenAgents.get(this.followCitizenId);
      if (ag) {
        const p = ag.bundle.root.position;
        this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, p.x, 5.5, realDt);
        this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, 1.3, 5.5, realDt);
        this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, p.z, 5.5, realDt);

        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, p.x + 16, 5.0, realDt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 14.5, 5.0, realDt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, p.z + 16, 5.0, realDt);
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

    const panSpeed = 28 * realDt;
    let moveX = 0;
    let moveZ = 0;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp')) moveZ -= 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) moveZ += 1;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft')) moveX -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) moveX += 1;

    if (moveX !== 0 || moveZ !== 0) {
      this.flyTargetPos = null;
      this.flyCamPos = null;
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
    if (!id || now - this.lastTelemetryAt < 450) return;
    this.lastTelemetryAt = now;
    const ag = this.citizenAgents.get(id);
    if (!ag) return;
    const pos = ag.bundle.root.position;
    this.callbacks.onTelemetry({
      citizenId: id,
      activity: ag.activity,
      zone: getZoneNameAt(pos.x, pos.z),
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
