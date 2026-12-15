import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getJobById } from '../../data/jobs';
import {
  CITY_PLOTS,
  LANE_OFFSET,
  PLOT_MAP,
  ROAD_COORDS,
  ROAD_WIDTH,
  SIDEWALK_RING_POINTS,
  getRailwayPointAt,
} from '../cityLayout';
import {
  CityState,
  InspectorSelection,
  SimSpeed,
} from '../types';
import {
  CitizenMeshBundle,
  NightAwareMaterials,
  buildCitizenMesh,
  buildJobPropMesh,
  buildStreetLamp,
  buildStructureMesh,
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

export interface CityEngineCallbacks {
  onSelect: (sel: InspectorSelection) => void;
}

const _tmpVec3 = new THREE.Vector3();
const _tmpMat4 = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();

const DAY_SKY = new THREE.Color(0x93cdf5);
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

  private dynamicBuildingsGroup = new THREE.Group();
  private dynamicCitizensGroup = new THREE.Group();
  private dynamicPropsGroup = new THREE.Group();
  private emptyPlotsGroup = new THREE.Group();

  private pickables: THREE.Object3D[] = [];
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
  private trafficLights: { nsMat: THREE.MeshBasicMaterial; ewMat: THREE.MeshBasicMaterial }[] = [];
  private trafficPhaseTime = 0;
  private waterMesh!: THREE.Mesh;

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

    // Mandatory studio environment map on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Low-FOV Isometric-style Perspective Camera
    this.camera = new THREE.PerspectiveCamera(34, width / height, 1, 450);
    this.camera.position.set(62, 54, 62);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2.22;
    this.controls.minPolarAngle = Math.PI / 7;
    this.controls.minDistance = 18;
    this.controls.maxDistance = 155;
    this.controls.target.set(0, 0, 0);
    this.controls.addEventListener('start', () => {
      // Cancel scripted fly-to so user camera control never fights automation
      this.flyTargetPos = null;
      this.flyCamPos = null;
    });

    this.shadowTex = createContactShadowTexture();
    this.glowTex = createLampGlowTexture();

    this.setupLighting();
    this.buildStaticWorld();
    this.buildTraffic();
    this.buildTrain();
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
    this.keyLight.shadow.camera.left = -62;
    this.keyLight.shadow.camera.right = 62;
    this.keyLight.shadow.camera.top = 62;
    this.keyLight.shadow.camera.bottom = -62;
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
    // 1. Expansive green countryside ground extending to fog horizon (no floating box edges)
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x65b85c, roughness: 0.92 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // City turf inner plateau
    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(118, 118),
      new THREE.MeshStandardMaterial({ color: 0x76c86a, roughness: 0.88 })
    );
    turf.rotation.x = -Math.PI / 2;
    turf.position.y = -0.02;
    turf.receiveShadow = true;
    this.scene.add(turf);

    // 2. River Channel along East side (X ~ 36.5) with gentle animated shimmer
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

    // Stone riverbanks
    const bankMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 });
    for (const bx of [31.5, 41.5]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.25, 118), bankMat);
      bank.position.set(bx, 0.1, 0);
      this.scene.add(bank);
    }

    // 3. Sidewalks framing every city block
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

    // 4. Asphalt Roads with dashed lane markings (Vertical & Horizontal)
    const vRoadTex = createRoadTexture(this.maxAnisotropy, true);
    const hRoadTex = createRoadTexture(this.maxAnisotropy, false);
    const vRoadMat = new THREE.MeshStandardMaterial({ map: vRoadTex, roughness: 0.82 });
    const hRoadMat = new THREE.MeshStandardMaterial({ map: hRoadTex, roughness: 0.82 });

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

    // Clean asphalt intersection squares (offset +0.065 to avoid Z-fighting)
    const interMat = new THREE.MeshStandardMaterial({ color: 0x363d49, roughness: 0.82 });
    const zebraMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
    for (const ix of ROAD_COORDS) {
      for (const iz of ROAD_COORDS) {
        const sq = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_WIDTH), interMat);
        sq.rotation.x = -Math.PI / 2;
        sq.position.set(ix, 0.065, iz);
        sq.receiveShadow = true;
        this.scene.add(sq);

        // Crosswalk stripes on central intersection
        if (ix === 0 || iz === 0) {
          for (let s = -2.4; s <= 2.4; s += 1.2) {
            const stripeN = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.3), zebraMat);
            stripeN.rotation.x = -Math.PI / 2;
            stripeN.position.set(ix + s, 0.075, iz - 4.2);
            this.scene.add(stripeN);

            const stripeS = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.3), zebraMat);
            stripeS.rotation.x = -Math.PI / 2;
            stripeS.position.set(ix + s, 0.075, iz + 4.2);
            this.scene.add(stripeS);
          }
        }
      }
    }

    // River Bridges where Z = -28, 0, 28 cross the river at X = 36.5
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 });
    for (const bz of ROAD_COORDS) {
      for (const side of [-ROAD_WIDTH / 2 - 0.35, ROAD_WIDTH / 2 + 0.35]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.75, 0.45), bridgeMat);
        rail.position.set(36.5, 0.42, bz + side);
        rail.castShadow = true;
        this.scene.add(rail);
      }
    }

    // 5. Traffic Light Signals at Central Intersections
    const signalLocations: [number, number][] = [
      [4.2, 4.2],
      [-4.2, -4.2],
      [4.2, -23.8],
      [-23.8, 4.2],
    ];
    for (const [sx, sz] of signalLocations) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.12, 3.6, 6),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 })
      );
      pole.position.set(sx, 1.8, sz);
      this.scene.add(pole);

      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.95, 0.45),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
      );
      box.position.set(sx, 3.4, sz);
      this.scene.add(box);

      const nsMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const ewMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const nsLamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), nsMat);
      nsLamp.position.set(sx, 3.55, sz + 0.24);
      const ewLamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), ewMat);
      ewLamp.position.set(sx + 0.24, 3.25, sz);
      this.scene.add(nsLamp, ewLamp);
      this.trafficLights.push({ nsMat, ewMat });
    }

    // 6. Central Park Vignette in NE Quadrant (around x = 19, z = -9)
    this.buildCentralPark(18.5, -9.2);

    // 7. Street Lamps along Avenues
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

    // 8. Elevated Perimeter Railway Viaduct, Sleepers & Steel Rails
    this.buildElevatedRailway();

    // 9. Perimeter & Park Trees (varied silhouettes & greens)
    const treeGreens = [0x22c55e, 0x16a34a, 0x4ade80, 0x15803d, 0x65a30d];
    const treeCoords: [number, number, number][] = [
      // Around Central Park
      [15.2, -12.6, 1.05],
      [21.8, -12.4, 0.95],
      [22.0, -6.2, 1.1],
      [15.4, -6.4, 0.9],
      // Outer natural groves around the city perimeter
      [-54, -42, 1.35],
      [-55, -24, 1.2],
      [-53, -5, 1.4],
      [-56, 18, 1.25],
      [-52, 38, 1.3],
      [-34, -55, 1.35],
      [-12, -54, 1.2],
      [14, -56, 1.4],
      [30, -54, 1.15],
      [53, -38, 1.35],
      [55, -14, 1.25],
      [54, 12, 1.3],
      [56, 36, 1.2],
      [28, 54, 1.35],
      [6, 55, 1.25],
      [-18, 54, 1.3],
      [-38, 53, 1.2],
      // Cozy roadside trees near river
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

  private buildCentralPark(cx: number, cz: number): void {
    const parkGroup = new THREE.Group();
    parkGroup.position.set(cx, 0.16, cz);

    // Fountain plaza
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.3, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.78 })
    );
    plaza.position.y = 0.06;
    parkGroup.add(plaza);

    // Fountain basin + sparkling water
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.9, 0.45, 14),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 })
    );
    basin.position.y = 0.28;
    basin.castShadow = true;
    parkGroup.add(basin);

    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 0.12, 14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.4 })
    );
    water.position.y = 0.48;
    parkGroup.add(water);

    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.32, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 })
    );
    spout.position.y = 0.72;
    parkGroup.add(spout);

    // Park benches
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
    const segments = 140;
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
      const t = i / segments;
      const pt = getRailwayPointAt(t);
      _tmpQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), pt.angle);
      _tmpScale.set(1, 1, 1);

      // Deck
      _tmpVec3.set(pt.x, deckH, pt.z);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      deckInst.setMatrixAt(i, _tmpMat4);

      // Sleeper
      _tmpVec3.set(pt.x, deckH + 0.28, pt.z);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      sleeperInst.setMatrixAt(i, _tmpMat4);

      // Left & Right Steel Rails
      const rx = Math.cos(pt.angle) * 0.72;
      const rz = -Math.sin(pt.angle) * 0.72;
      _tmpVec3.set(pt.x + rx, deckH + 0.38, pt.z + rz);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      leftRailInst.setMatrixAt(i, _tmpMat4);

      _tmpVec3.set(pt.x - rx, deckH + 0.38, pt.z - rz);
      _tmpMat4.compose(_tmpVec3, _tmpQuat, _tmpScale);
      rightRailInst.setMatrixAt(i, _tmpMat4);

      // Support pillar every 5 segments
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
      // Central Boulevards (Z = 0, X = 0)
      { kind: 'bus', color: '#dc2626', axis: 'x', roadCoord: 0, dir: 1, startPos: -32, speed: 6.2 },
      { kind: 'auto', color: '#facc15', axis: 'x', roadCoord: 0, dir: 1, startPos: 12, speed: 7.4 },
      { kind: 'car', color: '#0284c7', axis: 'x', roadCoord: 0, dir: -1, startPos: 26, speed: 8.6 },
      { kind: 'auto', color: '#facc15', axis: 'x', roadCoord: 0, dir: -1, startPos: -14, speed: 7.1 },
      { kind: 'bus', color: '#ea580c', axis: 'z', roadCoord: 0, dir: 1, startPos: -26, speed: 6.0 },
      { kind: 'car', color: '#f8fafc', axis: 'z', roadCoord: 0, dir: 1, startPos: 16, speed: 8.4 },
      { kind: 'auto', color: '#facc15', axis: 'z', roadCoord: 0, dir: -1, startPos: 32, speed: 7.3 },
      { kind: 'car', color: '#10b981', axis: 'z', roadCoord: 0, dir: -1, startPos: -10, speed: 8.8 },

      // Outer Avenues (-28 and +28)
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
    const carCount = 5; // 1 Engine + 4 Passenger Coaches
    for (let i = 0; i < carCount; i++) {
      const car = buildTrainCarMesh(i === 0, this.nightRegistry);
      this.scene.add(car);
      this.trainCars.push(car);
    }
    this.updateTrain(0);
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

    // Clear previous dynamic meshes & rebuild cleanly (keeping existing citizen positions where possible)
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
    this.pickables = [];
    this.dynamicWindowMaterials = [];

    const dynamicNightProxy: NightAwareMaterials = {
      windowMaterials: this.dynamicWindowMaterials,
      lampBulbMaterials: this.nightRegistry.lampBulbMaterials,
      lampGlowMaterials: this.nightRegistry.lampGlowMaterials,
      headlightMaterials: this.nightRegistry.headlightMaterials,
    };

    const occupiedPlots = new Set(state.buildings.map((b) => b.plotId));

    // 1. Render numbered empty plots (clickable!)
    for (const plot of CITY_PLOTS) {
      if (occupiedPlots.has(plot.id)) continue;
      const signTex = createPlotSignTexture(plot.id, this.maxAnisotropy);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(6.4, 0.12, 6.4),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85 })
      );
      pad.position.set(plot.x, 0.16, plot.z);
      pad.receiveShadow = true;
      pad.userData = { pickType: 'plot', plotId: plot.id };
      this.emptyPlotsGroup.add(pad);
      this.pickables.push(pad);
    }

    // 2. Render Buildings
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

      // Building click hitbox
      const hitH = b.type === 'tower' ? 14 : b.type === 'house' ? 6.5 : 4.5;
      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, hitH, 6.2),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(plot.x, hitH / 2, plot.z);
      hit.userData = { pickType: 'building', id: b.id, plotId: b.plotId };
      this.dynamicBuildingsGroup.add(hit);
      this.pickables.push(hit);
    }

    // 3. Render Citizens & Job Props
    const propSlotOffsetByPlot = new Map<number, number>();
    for (const c of state.citizens) {
      const building = state.buildings.find((b) => b.id === c.buildingId);
      const plot = building ? PLOT_MAP[building.plotId] : CITY_PLOTS[0];
      const slotIdx = propSlotOffsetByPlot.get(plot.id) ?? 0;
      propSlotOffsetByPlot.set(plot.id, slotIdx + 1);

      // Spawn citizen's visual job prop near their work area (offset slightly if multiple residents share a tower)
      const job = getJobById(c.jobId);
      const propAngle = slotIdx * 1.45;
      const propDist = slotIdx === 0 ? 0 : 1.7 + slotIdx * 0.55;
      const workX = plot.workX + (slotIdx === 0 ? 0 : Math.cos(propAngle) * propDist);
      const workZ = plot.workZ + (slotIdx === 0 ? 0 : Math.sin(propAngle) * propDist);

      if (slotIdx < 3) {
        const propMesh = buildJobPropMesh(job.prop, job.accentColor);
        propMesh.position.set(workX, 0.15, workZ);
        propMesh.rotation.y = plot.facingAngle;
        this.dynamicPropsGroup.add(propMesh);
      }

      const bundle = buildCitizenMesh(c, this.shadowTex);
      const prev = oldPositions.get(c.id);
      const spawnX = prev ? prev.x : workX + (Math.random() - 0.5) * 1.6;
      const spawnZ = prev ? prev.z : workZ + (Math.random() - 0.5) * 1.6;
      bundle.root.position.set(spawnX, 0.15, spawnZ);
      this.dynamicCitizensGroup.add(bundle.root);

      // Add hitbox mesh to pickables (prioritize citizens before buildings by unshifting!)
      bundle.root.traverse((child) => {
        if (child instanceof THREE.Mesh && child.userData?.pickType === 'citizen') {
          this.pickables.unshift(child);
        }
      });

      const firstTarget = this.pickNextWalkTarget(plot.workX, plot.workZ);
      this.citizenAgents.set(c.id, {
        id: c.id,
        bundle,
        homeX: plot.workX,
        homeZ: plot.workZ,
        workX,
        workZ,
        targetX: firstTarget.x,
        targetZ: firstTarget.z,
        state: 'walk',
        stateTimer: 2 + Math.random() * 3,
        walkPhase: Math.random() * Math.PI * 2,
        speed: 2.3 + Math.random() * 0.9,
        mateId: c.mateId,
      });
    }

    this.applyLightingBlend(this.currentNight);
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }

  private pickNextWalkTarget(homeX: number, homeZ: number): { x: number; z: number } {
    const roll = Math.random();
    if (roll < 0.32) {
      // Visit home/work sidewalk
      return {
        x: homeX + (Math.random() - 0.5) * 2.4,
        z: homeZ + (Math.random() - 0.5) * 2.4,
      };
    }
    if (roll < 0.55) {
      // Visit Central Park
      return {
        x: 18.5 + (Math.random() - 0.5) * 6.5,
        z: -9.2 + (Math.random() - 0.5) * 6.5,
      };
    }
    // Stroll sidewalk network
    const node = SIDEWALK_RING_POINTS[Math.floor(Math.random() * SIDEWALK_RING_POINTS.length)];
    return {
      x: node.x + (Math.random() - 0.5) * 1.4,
      z: node.z + (Math.random() - 0.5) * 1.4,
    };
  }

  public setSimSpeed(speed: SimSpeed): void {
    this.simSpeed = speed;
  }

  public flyToCitizen(citizenId: string, withConfetti = true): void {
    const agent = this.citizenAgents.get(citizenId);
    if (!agent) return;
    const p = agent.bundle.root.position;
    this.flyTargetPos = new THREE.Vector3(p.x, 1.2, p.z);
    this.flyCamPos = new THREE.Vector3(p.x + 19, 17.5, p.z + 19);
    if (withConfetti) {
      this.triggerConfetti(p.x, 1.2, p.z);
    }
  }

  public flyToPlot(plotId: number, withConfetti = true): void {
    const plot = PLOT_MAP[plotId];
    if (!plot) return;
    this.flyTargetPos = new THREE.Vector3(plot.x, 2.2, plot.z);
    this.flyCamPos = new THREE.Vector3(plot.x + 24, 22, plot.z + 24);
    if (withConfetti) {
      this.triggerConfetti(plot.x, 2.5, plot.z);
    }
  }

  public resetCamera(): void {
    this.flyTargetPos = new THREE.Vector3(0, 0, 0);
    this.flyCamPos = new THREE.Vector3(62, 54, 62);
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
    // 10-second alternating intersection traffic lights
    this.trafficPhaseTime = (this.trafficPhaseTime + dt) % 12;
    const nsGreen = this.trafficPhaseTime < 5.5;
    const ewGreen = this.trafficPhaseTime >= 6.0 && this.trafficPhaseTime < 11.5;

    for (const sig of this.trafficLights) {
      sig.nsMat.color.setHex(
        nsGreen ? 0x22c55e : this.trafficPhaseTime < 6.0 ? 0xfacc15 : 0xef4444
      );
      sig.ewMat.color.setHex(
        ewGreen ? 0x22c55e : this.trafficPhaseTime >= 11.5 ? 0xfacc15 : 0xef4444
      );
    }

    for (const v of this.vehicles) {
      let shouldStop = false;
      const myGreen = v.axis === 'z' ? nsGreen : ewGreen;

      // Stop right before intersections on red light
      if (!myGreen) {
        for (const inter of ROAD_COORDS) {
          const distToInter = (inter - v.pos) * v.dir;
          if (distToInter > 4.2 && distToInter < 7.6) {
            shouldStop = true;
            break;
          }
        }
      }

      // Avoid colliding with vehicle directly ahead in same lane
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
      v.currentSpeed = THREE.MathUtils.damp(v.currentSpeed, targetSpd, 6, dt);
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

  private updateCitizens(dt: number): void {
    for (const ag of this.citizenAgents.values()) {
      // If paired with a mate whose ID sorts smaller, follow closely beside them!
      if (ag.mateId && ag.id > ag.mateId) {
        const leader = this.citizenAgents.get(ag.mateId);
        if (leader) {
          const lp = leader.bundle.root.position;
          ag.targetX = lp.x + 1.35;
          ag.targetZ = lp.z + 0.9;
          ag.state = 'walk';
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
        // Settle limbs smoothly when idle or arrived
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
    const bg = DAY_SKY.clone().lerp(NIGHT_SKY, n);
    this.scene.background = bg;
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(bg);
    }

    // Crucially dim studio environment reflections at night so city transitions to rich twilight/night!
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.85, 0.12, n);

    this.keyLight.color.copy(DAY_SUN).lerp(NIGHT_MOON, n);
    this.keyLight.intensity = THREE.MathUtils.lerp(1.95, 0.34, n);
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
    // Smooth Fly-To camera interpolation
    if (this.flyTargetPos && this.flyCamPos) {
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

    // WASD / Arrow camera pan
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

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const realDt = Math.min(Math.max(rawDt, 0.001), 0.05);
    const simDt = realDt * this.simSpeed;

    // Day/Night smooth blend (responsive even on software WebGL)
    const nightDt = Math.min(Math.max(rawDt, 0.001), 0.25);
    if (Math.abs(this.currentNight - this.targetNight) > 0.002) {
      this.currentNight = THREE.MathUtils.damp(this.currentNight, this.targetNight, 6.5, nightDt);
      if (Math.abs(this.currentNight - this.targetNight) <= 0.008) {
        this.currentNight = this.targetNight;
      }
      this.applyLightingBlend(this.currentNight);
    }

    if (simDt > 0) {
      this.updateTraffic(simDt);
      this.updateTrain(simDt);
      this.updateCitizens(simDt);
      if (this.waterMesh) {
        const wMat = this.waterMesh.material as THREE.MeshStandardMaterial;
        wMat.roughness = 0.16 + Math.sin(now * 0.002) * 0.04;
      }
    }

    this.updateConfetti(realDt);
    this.updateCameraControls(realDt);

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
    if (dist > 7) return; // Ignore orbit drags

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);

    if (hits.length > 0) {
      const data = hits[0].object.userData;
      if (data?.pickType === 'citizen') {
        this.callbacks.onSelect({ kind: 'citizen', id: data.id });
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
