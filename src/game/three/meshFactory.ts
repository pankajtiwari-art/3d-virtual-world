import * as THREE from 'three';
import { getJobById } from '../../data/jobs';
import {
  BuildingRecord,
  CitizenRecord,
  HatStyle,
  LandmarkId,
  PropStyle,
} from '../types';

export interface NightAwareMaterials {
  windowMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterials: THREE.MeshStandardMaterial[];
  lampGlowMaterials: THREE.MeshBasicMaterial[];
  headlightMaterials: THREE.MeshStandardMaterial[];
}

export interface TrafficSignalLights {
  nsRed: THREE.MeshBasicMaterial;
  nsYellow: THREE.MeshBasicMaterial;
  nsGreen: THREE.MeshBasicMaterial;
  ewRed: THREE.MeshBasicMaterial;
  ewYellow: THREE.MeshBasicMaterial;
  ewGreen: THREE.MeshBasicMaterial;
}

export function createRoadTexture(maxAnisotropy: number, vertical: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#363d49';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(10, 0, 5, 512);
  ctx.fillRect(241, 0, 5, 512);

  ctx.fillStyle = '#f8fafc';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(124, y, 8, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 18);
  tex.anisotropy = maxAnisotropy;
  if (!vertical) {
    tex.center.set(0.5, 0.5);
    tex.rotation = Math.PI / 2;
  }
  return tex;
}

export function createPlotSignTexture(plotId: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d9e7c5';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#65a30d';
  ctx.lineWidth = 8;
  ctx.setLineDash([18, 12]);
  ctx.strokeRect(14, 14, 228, 228);

  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.roundRect(48, 72, 160, 112, 20);
  ctx.fill();

  ctx.fillStyle = '#365314';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PLOT', 128, 112);

  ctx.fillStyle = '#15803d';
  ctx.font = '800 54px "JetBrains Mono", monospace';
  ctx.fillText(`#${plotId}`, 128, 166);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSignboardTexture(
  line1: string,
  line2: string,
  bgHex: string,
  textHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = textHex;
  ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, 256, 62);

  ctx.fillStyle = accentHex;
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(line2, 256, 116);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.48)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLampGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
  grad.addColorStop(0.45, 'rgba(251, 191, 36, 0.28)');
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCitizenLabelSprite(
  citizen: CitizenRecord,
  jobTitle: string,
  isEvil: boolean
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 416;
  canvas.height = 116;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = citizen.isDead
    ? 'rgba(30, 15, 20, 0.92)'
    : citizen.isVip
      ? 'rgba(24, 18, 8, 0.94)'
      : 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 392, 92, 22);
  ctx.fill();

  ctx.strokeStyle = citizen.isDead
    ? '#ef4444'
    : citizen.isVip
      ? '#facc15'
      : isEvil
        ? '#f43f5e'
        : citizen.mateId
          ? '#fb7185'
          : 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = citizen.isVip ? 6 : 4;
  ctx.stroke();

  const baseName = citizen.displayName
    ? `${citizen.displayName} ★`
    : citizen.isDead
      ? `R.I.P. ${citizen.username}`
      : citizen.mateId
        ? `${citizen.username} ♥`
        : citizen.username;

  ctx.fillStyle = citizen.isDead ? '#fca5a5' : citizen.isVip ? '#fef08a' : '#ffffff';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(baseName.slice(0, 23), 208, 44);

  const subText = citizen.isDead
    ? citizen.causeOfDeath ?? 'Deceased'
    : citizen.isVip
      ? citizen.username
      : jobTitle;

  ctx.fillStyle = citizen.isDead ? '#f87171' : isEvil ? '#fda4af' : '#93c5fd';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  const shortSub = subText.length > 29 ? `${subText.slice(0, 28)}…` : subText;
  ctx.fillText(shortSub, 208, 80);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.45, 0.96, 1);
  return sprite;
}

/**
 * 3-Lamp Traffic Signal Pole (Red / Yellow / Green for N-S and E-W)
 */
export function buildTrafficLightMast(): { group: THREE.Group; lights: TrafficSignalLights } {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.65 });
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.4, 8), poleMat);
  pole.position.y = 2.2;
  pole.castShadow = true;
  group.add(pole);

  // Horizontal arm overhanging slightly toward road
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), poleMat);
  arm.position.set(-0.45, 4.15, 0);
  group.add(arm);

  // Dual-face Signal Box
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.42, 0.56), housingMat);
  box.position.set(0, 3.7, 0);
  group.add(box);

  const bulbGeo = new THREE.SphereGeometry(0.14, 8, 8);

  const nsRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const nsYellow = new THREE.MeshBasicMaterial({ color: 0x3b2f06 });
  const nsGreen = new THREE.MeshBasicMaterial({ color: 0x0a381d });

  const ewRed = new THREE.MeshBasicMaterial({ color: 0x3f1010 });
  const ewYellow = new THREE.MeshBasicMaterial({ color: 0x3b2f06 });
  const ewGreen = new THREE.MeshBasicMaterial({ color: 0x22c55e });

  // N-S lamps (+Z and -Z faces)
  const nsPairs: [THREE.MeshBasicMaterial, number][] = [
    [nsRed, 4.12],
    [nsYellow, 3.7],
    [nsGreen, 3.28],
  ];
  for (const [mat, y] of nsPairs) {
    const f = new THREE.Mesh(bulbGeo, mat);
    f.position.set(0, y, 0.29);
    const b = new THREE.Mesh(bulbGeo, mat);
    b.position.set(0, y, -0.29);
    group.add(f, b);
  }

  // E-W lamps (+X and -X faces)
  const ewPairs: [THREE.MeshBasicMaterial, number][] = [
    [ewRed, 4.12],
    [ewYellow, 3.7],
    [ewGreen, 3.28],
  ];
  for (const [mat, y] of ewPairs) {
    const r = new THREE.Mesh(bulbGeo, mat);
    r.position.set(0.29, y, 0);
    const l = new THREE.Mesh(bulbGeo, mat);
    l.position.set(-0.29, y, 0);
    group.add(r, l);
  }

  return {
    group,
    lights: { nsRed, nsYellow, nsGreen, ewRed, ewYellow, ewGreen },
  };
}

/**
 * Iconic City Landmarks: Police Station, Hospital, Bank, Media House
 */
export function buildLandmarkMesh(
  id: Exclude<LandmarkId, 'mansion'>,
  nightRegistry: NightAwareMaterials
): THREE.Group {
  const g = new THREE.Group();
  g.userData = { pickType: 'landmark', landmarkId: id };

  const winMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.16,
    metalness: 0.35,
    emissive: 0xfde047,
    emissiveIntensity: 0.08,
  });
  nightRegistry.windowMaterials.push(winMat);

  // Base civic plaza pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.3, 8.2),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82 })
  );
  pad.position.y = 0.15;
  pad.receiveShadow = true;
  g.add(pad);

  if (id === 'police_station') {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45 });
    const main = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.0, 5.4), wallMat);
    main.position.set(0, 2.3, -0.4);
    main.castShadow = true;
    g.add(main);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.55, 5.7), navyMat);
    trim.position.set(0, 4.45, -0.4);
    g.add(trim);

    // Police Signboard
    const signTex = createSignboardTexture('POLICE STATION', 'CITY LAW HQ', '#0f172a', '#ffffff', '#38bdf8');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.35, 0.25),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(0, 5.4, 2.1);
    g.add(sign);

    // Blue & Red Beacon Lights
    const blueLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.35, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.5 })
    );
    blueLamp.position.set(-2.9, 4.95, 2.0);
    const redLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.35, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xf87171, emissive: 0xdc2626, emissiveIntensity: 1.5 })
    );
    redLamp.position.set(2.9, 4.95, 2.0);
    g.add(blueLamp, redLamp);

    // Windows & Entry
    const entry = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.1, 0.3), navyMat);
    entry.position.set(0, 1.35, 2.35);
    g.add(entry);
    for (const wx of [-2.6, 2.6]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 0.2), winMat);
      w.position.set(wx, 2.7, 2.32);
      g.add(w);
    }

    // Parked Patrol Jeep outside
    const jeep = buildVehicleMesh('car', '#1e3a8a', nightRegistry);
    jeep.position.set(3.4, 0.25, 2.95);
    jeep.rotation.y = Math.PI / 2;
    jeep.scale.setScalar(0.82);
    g.add(jeep);
  } else if (id === 'hospital') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });

    const main = new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.2, 5.6), whiteMat);
    main.position.set(0, 2.9, -0.4);
    main.castShadow = true;
    g.add(main);

    const redBand = new THREE.Mesh(new THREE.BoxGeometry(8.75, 0.42, 5.75), redMat);
    redBand.position.set(0, 5.45, -0.4);
    g.add(redBand);

    // Bold 3D Red Cross on Front Facade
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.22), redMat);
    crossV.position.set(0, 3.85, 2.46);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.22), redMat);
    crossH.position.set(0, 3.85, 2.46);
    g.add(crossV, crossH);

    // Emergency Entrance Canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 1.8), redMat);
    canopy.position.set(0, 2.35, 3.15);
    g.add(canopy);

    // Signboard
    const signTex = createSignboardTexture('CITY HOSPITAL', '24×7 EMERGENCY · ICU', '#ffffff', '#dc2626', '#0284c7');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.35, 0.25),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(0, 6.45, 2.1);
    g.add(sign);

    // Windows
    for (const wx of [-2.8, 2.8]) {
      for (const wy of [1.8, 3.8]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.18), winMat);
        w.position.set(wx, wy, 2.42);
        g.add(w);
      }
    }

    // Parked Ambulance
    const amb = buildVehicleMesh('bus', '#f8fafc', nightRegistry);
    amb.position.set(-3.1, 0.25, 3.1);
    amb.rotation.y = Math.PI / 2;
    amb.scale.set(0.7, 0.65, 0.62);
    g.add(amb);
  } else if (id === 'bank') {
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.58 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.72, roughness: 0.25 });
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });

    const steps = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.6, 6.4), darkStone);
    steps.position.set(0, 0.45, -0.2);
    g.add(steps);

    const body = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.2, 5.0), marbleMat);
    body.position.set(0, 2.85, -0.5);
    body.castShadow = true;
    g.add(body);

    // 4 Classical Bank Pillars
    for (const px of [-3.0, -1.0, 1.0, 3.0]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.0, 10), marbleMat);
      col.position.set(px, 2.75, 2.45);
      col.castShadow = true;
      g.add(col);
    }

    // Classical Pediment Roof + Golden Vault Dome
    const roofBase = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.55, 6.2), darkStone);
    roofBase.position.set(0, 5.1, 0.0);
    g.add(roofBase);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      goldMat
    );
    dome.position.set(0, 5.35, -0.4);
    g.add(dome);

    const signTex = createSignboardTexture('CITY BANK', 'SAVINGS · VAULT · LEDGER', '#1e293b', '#fde047', '#eab308');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.35, 0.25),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(0, 6.1, 2.75);
    g.add(sign);

    // Vault Glass Windows
    for (const wx of [-2.0, 0, 2.0]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 0.2), winMat);
      w.position.set(wx, 2.4, 2.02);
      g.add(w);
    }
  } else if (id === 'media_house') {
    // Live Media House (24x7 TV Broadcast Studio)
    const studioMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.25 });
    const redAccent = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.22 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.6, 5.4), studioMat);
    body.position.set(0, 2.6, -0.4);
    body.castShadow = true;
    g.add(body);

    const screenTex = createSignboardTexture('LCB LIVE 24×7', 'BREAKING CITY BROADCAST', '#991b1b', '#ffffff', '#facc15');
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 2.1, 0.22),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    screen.position.set(0, 3.3, 2.35);
    g.add(screen);

    const redRoof = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.38, 5.7), redAccent);
    redRoof.position.set(0, 5.05, -0.4);
    g.add(redRoof);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.45, 5.8, 6), metalMat);
    tower.position.set(-2.2, 8.1, -0.5);
    g.add(tower);

    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 })
    );
    tip.position.set(-2.2, 11.1, -0.5);
    g.add(tip);

    const dishStand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.3, 8), metalMat);
    dishStand.position.set(2.1, 5.85, -0.4);
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, side: THREE.DoubleSide })
    );
    dish.position.set(2.1, 6.8, -0.4);
    dish.rotation.x = Math.PI * 0.72;
    g.add(dishStand, dish);

    for (const wx of [-2.5, 2.5]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.2), winMat);
      w.position.set(wx, 1.4, 2.35);
      g.add(w);
    }
  } else if (id === 'cremation_ground') {
    // Shanti Dham Cremation Ground (Moksha Ghat)
    const sandstone = new THREE.MeshStandardMaterial({ color: 0xe7c59c, roughness: 0.78 });
    const saffron = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.62 });
    const stoneDark = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.75, roughness: 0.25 });

    // Stepped sacred platform
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.36, 7.6), sandstone);
    step1.position.y = 0.42;
    step1.receiveShadow = true;
    g.add(step1);

    // Entrance Toran Archway
    for (const ax of [-2.8, 2.8]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.1, 0.75), sandstone);
      col.position.set(ax, 2.6, 3.1);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), saffron);
      cap.position.set(ax, 4.9, 3.1);
      g.add(col, cap);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.75, 0.9), saffron);
    lintel.position.set(0, 4.6, 3.1);
    g.add(lintel);

    const signTex = createSignboardTexture('SHANTI DHAM', 'MOKSHA GHAT · CREMATION GROUND', '#7c2d12', '#fef08a', '#f97316');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 1.35, 0.24),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(0, 5.55, 3.25);
    g.add(sign);

    // Ceremonial Covered Pyre Pavilion (4 pillars + dome canopy)
    for (const [px, pz] of [
      [-2.3, -2.1],
      [2.3, -2.1],
      [-2.3, 0.9],
      [2.3, 0.9],
    ]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.2, 8), sandstone);
      p.position.set(px, 2.2, pz);
      g.add(p);
    }
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.45, 4), saffron);
    canopy.position.set(0, 4.5, -0.6);
    canopy.rotation.y = Math.PI / 4;
    g.add(canopy);

    // Pyre Stone Hearth & Wood Logs
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.48, 1.8), stoneDark);
    hearth.position.set(0, 0.84, -0.6);
    g.add(hearth);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
    for (let i = -2; i <= 2; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.1, 6), woodMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 1.16, -0.6 + i * 0.24);
      g.add(log);
    }

    // Animated Ceremonial Pyre Flame Group (glows softly idle, flares bright during cremation)
    const flameGroup = new THREE.Group();
    flameGroup.position.set(0, 1.35, -0.6);
    flameGroup.name = 'shanti_pyre_flame';
    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.55, 7),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88 })
    );
    outerFlame.position.y = 0.72;
    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 1.05, 6),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 })
    );
    innerFlame.position.y = 0.52;
    flameGroup.add(outerFlame, innerFlame);
    flameGroup.scale.set(0.45, 0.45, 0.45);
    g.add(flameGroup);

    // Sacred Brass Temple Bell & Ash Urn Memorial Shelf
    const bellStand = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.14), brassMat);
    bellStand.position.set(-3.6, 2.5, 0.8);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.46, 8), brassMat);
    bell.position.set(-3.6, 2.15, 0.8);
    const urnShelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 0.65), sandstone);
    urnShelf.position.set(3.6, 1.15, -1.5);
    for (const ux of [3.25, 3.6, 3.95]) {
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.28, 8), brassMat);
      urn.position.set(ux, 1.85, -1.5);
      g.add(urn);
    }
    g.add(bellStand, bell, urnShelf);
  } else if (id === 'city_station' || id === 'village_station') {
    const isCity = id === 'city_station';
    const platMat = new THREE.MeshStandardMaterial({ color: isCity ? 0xcbd5e1 : 0xd6c7b2, roughness: 0.85 });
    const wallMat = new THREE.MeshStandardMaterial({ color: isCity ? 0xf8fafc : 0xfef3c7, roughness: 0.72 });
    const roofMat = new THREE.MeshStandardMaterial({ color: isCity ? 0x1d4ed8 : 0xc2410c, roughness: 0.55 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 });

    // Raised passenger boarding platform along the railway track
    const platform = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.9, 5.4), platMat);
    platform.position.set(0, 0.45, 2.2);
    platform.receiveShadow = true;
    g.add(platform);

    // Yellow tactile safety strip along platform edge
    const safetyEdge = new THREE.Mesh(new THREE.BoxGeometry(15.3, 0.06, 0.36), accentMat);
    safetyEdge.position.set(0, 0.93, 4.65);
    g.add(safetyEdge);

    // Main station building behind platform
    const hall = new THREE.Mesh(new THREE.BoxGeometry(isCity ? 12.2 : 9.2, isCity ? 4.2 : 3.2, 4.4), wallMat);
    hall.position.set(0, isCity ? 2.1 : 1.6, -2.1);
    hall.castShadow = true;
    hall.receiveShadow = true;
    g.add(hall);

    // Platform roof canopy & columns
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.32, 4.6), roofMat);
    canopy.position.set(0, isCity ? 4.45 : 3.55, 1.8);
    canopy.castShadow = true;
    g.add(canopy);

    for (const px of [-6.0, -2.0, 2.0, 6.0]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, isCity ? 3.5 : 2.7, 8), metalMat);
      col.position.set(px, isCity ? 2.65 : 2.2, 3.6);
      g.add(col);
    }

    // Iconic Indian Railways Yellow-and-Black Station Board
    const boardTex = createSignboardTexture(
      isCity ? 'LIVE CITY JN' : 'KISANPUR JN',
      isCity ? 'CENTRAL EXPRESS TERMINAL' : 'GAON FARMERS RAIL STOP',
      '#facc15',
      '#0f172a',
      '#1e293b'
    );
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.35, 0.25),
      new THREE.MeshBasicMaterial({ map: boardTex })
    );
    board.position.set(0, isCity ? 5.3 : 4.35, 4.05);
    g.add(board);

    // Waiting benches & glowing windows
    const benchMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
    for (const bx of [-4.2, 0, 4.2]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 0.65), benchMat);
      bench.position.set(bx, 1.12, 1.8);
      g.add(bench);
    }
    for (const wx of [-3.6, 0, 3.6]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.15, 0.16), winMat);
      win.position.set(wx, 2.2, 0.15);
      g.add(win);
    }

    // Railway Signal Light Mast (Green/Amber)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 6), metalMat);
    mast.position.set(7.2, 2.6, 4.2);
    const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 0.45), metalMat);
    sigBox.position.set(7.2, 4.8, 4.2);
    const sigGreen = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    sigGreen.position.set(7.2, 4.55, 4.46);
    g.add(mast, sigBox, sigGreen);
  } else if (id === 'village_chaupal') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6b88e, roughness: 0.88 });
    const terracotta = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 });
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 });

    // Raised Octagonal Sandstone Chaupal Platform
    const terrace = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.0, 0.75, 8), stoneMat);
    terrace.position.y = 0.375;
    terrace.receiveShadow = true;
    g.add(terrace);

    // Giant Sacred Banyan Tree in the middle of Gram Chaupal
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 3.8, 8), barkMat);
    trunk.position.y = 2.5;
    trunk.castShadow = true;
    g.add(trunk);

    const canopyOffsets: [number, number, number, number][] = [
      [0, 5.1, 0, 2.8],
      [-2.1, 4.6, 1.2, 1.9],
      [2.1, 4.7, -1.0, 2.0],
      [0.6, 4.5, 2.1, 1.7],
      [-1.3, 4.8, -1.9, 1.8],
    ];
    for (const [cx, cy, cz, cr] of canopyOffsets) {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 0), leafMat);
      c.position.set(cx, cy, cz);
      c.castShadow = true;
      g.add(c);
    }

    // Traditional Village Stone Well beside Chaupal
    const wellWall = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 1.2, 10), terracotta);
    wellWall.position.set(-4.6, 0.6, 3.2);
    const wellWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.15 })
    );
    wellWater.position.set(-4.6, 1.05, 3.2);
    g.add(wellWall, wellWater);

    // Panchayat Signboard
    const signTex = createSignboardTexture('KISANPUR CHAUPAL', 'GRAM PANCHAYAT · GAON SQUARE', '#7c2d12', '#fef08a', '#f97316');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.25, 0.22),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(0, 2.6, 5.2);
    g.add(sign);

    // Warm Village Bonfire Pit
    const fire = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.95, 6),
      new THREE.MeshBasicMaterial({ color: 0xf97316 })
    );
    fire.position.set(3.4, 1.15, 2.6);
    g.add(fire);
  } else if (id === 'kisan_mandi') {
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.9 });
    const shedMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.88 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });

    const pad = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.45, 8.2), floorMat);
    pad.position.y = 0.225;
    pad.receiveShadow = true;
    g.add(pad);

    for (const [px, pz] of [
      [-4.8, -3.2],
      [0, -3.2],
      [4.8, -3.2],
      [-4.8, 2.8],
      [4.8, 2.8],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.6, 6), woodMat);
      post.position.set(px, 2.0, pz);
      g.add(post);
    }

    const roof = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.32, 7.2), shedMat);
    roof.position.set(0, 3.9, -0.2);
    roof.castShadow = true;
    g.add(roof);

    // Stacked Golden Wheat Sacks
    for (let i = 0; i < 6; i++) {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 6), sackMat);
      sack.scale.set(1.2, 0.78, 0.95);
      sack.position.set(-3.2 + (i % 3) * 1.15, 0.8 + Math.floor(i / 3) * 0.65, -0.8);
      g.add(sack);
    }

    // Shiny Village Dairy Milk Cans
    for (let i = 0; i < 4; i++) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.85, 10), steelMat);
      can.position.set(2.0 + i * 0.72, 0.86, 0.8);
      g.add(can);
    }

    const signTex = createSignboardTexture('KISAN MANDI', 'GRAIN MARKET & DAIRY CO-OP', '#14532d', '#fef08a', '#22c55e');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 1.35, 0.25),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(0, 4.75, 3.4);
    g.add(sign);
  }

  return g;
}

/**
 * Composite 3D Building Builders (Cabin, Red-Roof House, High-Rise Tower, & VIP Tiwari Grand Mansion!)
 */
export function buildStructureMesh(
  building: BuildingRecord,
  residentCount: number,
  nightRegistry: NightAwareMaterials
): THREE.Group {
  const group = new THREE.Group();
  group.userData = { pickType: 'building', id: building.id, plotId: building.plotId };

  const winMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.35,
    emissive: new THREE.Color(0xfde047),
    emissiveIntensity: 0.05,
  });
  nightRegistry.windowMaterials.push(winMat);

  if (building.type === 'mansion') {
    // GRAND LUXURY MANSION FOR PANKAJ TIWARI (@pankaj_tiwari.0)
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.48 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.58 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.76, roughness: 0.22 });
    const terraceMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.72 });

    // 1. Expansive Estate Compound Terrace
    const estatePad = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.34, 10.6), terraceMat);
    estatePad.position.y = 0.17;
    estatePad.receiveShadow = true;
    group.add(estatePad);

    // 2. Luxury Swimming Pool on right patio
    const poolFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 3.2), marbleMat);
    poolFrame.position.set(4.5, 0.38, 2.4);
    const poolWater = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.16, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.12, metalness: 0.35, emissive: 0x0891b2, emissiveIntensity: 0.25 })
    );
    poolWater.position.set(4.5, 0.48, 2.4);
    group.add(poolFrame, poolWater);

    // 3. Central Palace Block + Left & Right Wings
    const centerBlock = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 5.4), marbleMat);
    centerBlock.position.set(-0.6, 2.94, -1.2);
    centerBlock.castShadow = true;
    centerBlock.receiveShadow = true;
    group.add(centerBlock);

    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 4.6), creamMat);
    leftWing.position.set(-5.0, 2.14, -1.2);
    leftWing.castShadow = true;
    group.add(leftWing);

    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 4.6), creamMat);
    rightWing.position.set(3.8, 2.14, -1.2);
    rightWing.castShadow = true;
    group.add(rightWing);

    // 4. Grand Pillared Portico + Golden Crown Dome
    for (const px of [-2.4, -0.8, 0.8, 2.0]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.9, 10), marbleMat);
      pillar.position.set(px - 0.4, 2.8, 1.95);
      pillar.castShadow = true;
      group.add(pillar);
    }

    const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.42, 6.4), goldMat);
    porticoRoof.position.set(-0.6, 5.65, -0.8);
    group.add(porticoRoof);

    const wingRoofL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.32, 5.0), goldMat);
    wingRoofL.position.set(-5.0, 4.05, -1.2);
    const wingRoofR = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.32, 5.0), goldMat);
    wingRoofR.position.set(3.8, 4.05, -1.2);
    group.add(wingRoofL, wingRoofR);

    const grandDome = new THREE.Mesh(
      new THREE.SphereGeometry(2.0, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      goldMat
    );
    grandDome.position.set(-0.6, 5.85, -1.2);
    group.add(grandDome);

    // 5. Glowing Luxury Mansion Windows (all 4 sides)
    const winPositions: [number, number, number][] = [
      [-2.1, 2.0, 1.54],
      [0.9, 2.0, 1.54],
      [-2.1, 4.1, 1.54],
      [-0.6, 4.1, 1.54],
      [0.9, 4.1, 1.54],
      [-5.0, 2.2, 1.14],
      [3.8, 2.2, 1.14],
      // Rear windows
      [-2.1, 2.2, -3.94],
      [0.9, 2.2, -3.94],
      [-2.1, 4.1, -3.94],
      [0.9, 4.1, -3.94],
    ];
    const mWinGeo = new THREE.BoxGeometry(1.1, 1.15, 0.18);
    for (const [wx, wy, wz] of winPositions) {
      const w = new THREE.Mesh(mWinGeo, winMat);
      w.position.set(wx, wy, wz);
      group.add(w);
    }

    // 6. Grand Double Gate & Perimeter Wall Pillars + Signboard
    for (const gx of [-6.8, -2.5, 1.4, 6.8]) {
      const gp = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.85, 0.65), marbleMat);
      gp.position.set(gx, 1.1, 4.95);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), goldMat);
      cap.position.set(gx, 2.15, 4.95);
      group.add(gp, cap);
    }

    const signTex = createSignboardTexture('TIWARI MANSION', 'PANKAJ TIWARI · @pankaj_tiwari.0', '#0f172a', '#fde047', '#eab308');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.35, 0.25),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    sign.position.set(-0.6, 6.6, 2.15);
    group.add(sign);

    // 7. Garden Hedges & Luxury Supercar parked in driveway
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82 });
    for (const hx of [-4.6, -3.6]) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), hedgeMat);
      bush.position.set(hx, 0.72, 3.4);
      group.add(bush);
    }
    const vipCar = buildVehicleMesh('car', '#facc15', nightRegistry);
    vipCar.position.set(-4.6, 0.34, 2.6);
    vipCar.rotation.y = Math.PI / 2;
    vipCar.scale.setScalar(0.85);
    group.add(vipCar);

    return group;
  }

  if (building.type === 'cabin') {
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.45, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 })
    );
    plinth.position.y = 0.225;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const wallMat = new THREE.MeshStandardMaterial({ color: building.wallColor, roughness: 0.82 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.3, 4.0), wallMat);
    body.position.set(0, 1.6, -0.2);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const logMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1f, roughness: 0.9 });
    for (const [cx, cz] of [
      [-2.35, -2.2],
      [2.35, -2.2],
      [-2.35, 1.8],
      [2.35, 1.8],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.4, 8), logMat);
      post.position.set(cx, 1.6, cz);
      post.castShadow = true;
      group.add(post);
    }

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-2.85, 0);
    roofShape.lineTo(0, 1.9);
    roofShape.lineTo(2.85, 0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 4.9,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
    });
    roofGeo.center();
    const roofMat = new THREE.MeshStandardMaterial({ color: building.roofColor, roughness: 0.72 });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 3.65, -0.15);
    roof.castShadow = true;
    group.add(roof);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.6, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 })
    );
    chimney.position.set(1.3, 4.1, -1.0);
    chimney.castShadow = true;
    group.add(chimney);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.55, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.75 })
    );
    door.position.set(0, 1.22, 1.82);
    group.add(door);

    const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 1.1), logMat);
    porchFloor.position.set(0, 0.52, 2.25);
    group.add(porchFloor);

    const winGeo = new THREE.BoxGeometry(0.9, 0.8, 0.14);
    for (const wx of [-1.35, 1.35]) {
      const wf = new THREE.Mesh(winGeo, winMat);
      wf.position.set(wx, 1.7, 1.82);
      group.add(wf);
      const wb = new THREE.Mesh(winGeo, winMat);
      wb.position.set(wx, 1.7, -2.22);
      group.add(wb);
    }
    const sideWinGeo = new THREE.BoxGeometry(0.14, 0.85, 1.15);
    const rightWin = new THREE.Mesh(sideWinGeo, winMat);
    rightWin.position.set(2.32, 1.7, -0.2);
    const leftWin = new THREE.Mesh(sideWinGeo, winMat);
    leftWin.position.set(-2.32, 1.7, -0.2);
    group.add(rightWin, leftWin);
  } else if (building.type === 'house') {
    const yard = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.28, 6.4),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
    );
    yard.position.y = 0.14;
    yard.receiveShadow = true;
    group.add(yard);

    const wallMat = new THREE.MeshStandardMaterial({ color: building.wallColor, roughness: 0.72 });
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.6, 4.6), wallMat);
    lowerBody.position.set(0, 1.58, -0.2);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    group.add(lowerBody);

    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.1, 3.9), wallMat);
    upperBody.position.set(-0.2, 3.85, -0.35);
    upperBody.castShadow = true;
    upperBody.receiveShadow = true;
    group.add(upperBody);

    const roofMat = new THREE.MeshStandardMaterial({ color: building.roofColor, roughness: 0.52 });
    const roofCone = new THREE.Mesh(new THREE.ConeGeometry(3.65, 2.1, 4), roofMat);
    roofCone.rotation.y = Math.PI / 4;
    roofCone.position.set(-0.2, 5.9, -0.35);
    roofCone.castShadow = true;
    group.add(roofCone);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.24, 1.25), roofMat);
    awning.position.set(0.1, 2.75, 2.35);
    awning.castShadow = true;
    group.add(awning);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.55 });
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 0.12), railMat);
    balcony.position.set(1.75, 3.2, 1.9);
    group.add(balcony);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.75, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 })
    );
    door.position.set(0.1, 1.15, 2.12);
    group.add(door);

    const winGeo = new THREE.BoxGeometry(1.05, 0.9, 0.16);
    const frontAndBackWins: [number, number, number][] = [
      [-1.55, 1.65, 2.12],
      [1.65, 1.65, 2.12],
      [-1.25, 3.95, 1.62],
      [0.85, 3.95, 1.62],
      [-1.4, 1.65, -2.52],
      [1.4, 1.65, -2.52],
      [-1.1, 3.95, -2.32],
      [0.95, 3.95, -2.32],
    ];
    for (const [wx, wy, wz] of frontAndBackWins) {
      const w = new THREE.Mesh(winGeo, winMat);
      w.position.set(wx, wy, wz);
      group.add(w);
    }
    const sideHouseWinGeo = new THREE.BoxGeometry(0.16, 0.9, 1.15);
    for (const [wx, wy, wz] of [
      [2.62, 1.65, -0.2],
      [-2.62, 1.65, -0.2],
      [2.02, 3.95, -0.35],
      [-2.42, 3.95, -0.35],
    ] as [number, number, number][]) {
      const w = new THREE.Mesh(sideHouseWinGeo, winMat);
      w.position.set(wx, wy, wz);
      group.add(w);
    }

    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.72, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 })
    );
    tank.position.set(1.9, 3.25, -1.4);
    group.add(tank);

    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
    for (const hx of [-2.4, 2.4]) {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.65), hedgeMat);
      hedge.position.set(hx, 0.58, 2.55);
      hedge.castShadow = true;
      group.add(hedge);
    }
  } else {
    const floors = Math.max(5, Math.min(11, 4 + Math.ceil(residentCount * 1.1)));
    const floorH = 1.65;
    const totalH = floors * floorH;

    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.4, 6.8),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 })
    );
    podium.position.y = 0.7;
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    const wallMat = new THREE.MeshStandardMaterial({ color: building.wallColor, roughness: 0.55 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: building.roofColor,
      roughness: 0.35,
      metalness: 0.25,
    });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(5.4, totalH, 5.4), wallMat);
    shaft.position.y = 1.4 + totalH / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    group.add(shaft);

    const ledgeGeo = new THREE.BoxGeometry(5.75, 0.16, 5.75);
    const winRowFront = new THREE.BoxGeometry(1.1, 0.82, 0.14);
    const winRowSide = new THREE.BoxGeometry(0.14, 0.82, 1.1);

    for (let f = 0; f < floors; f++) {
      const fy = 1.4 + f * floorH;
      const ledge = new THREE.Mesh(ledgeGeo, accentMat);
      ledge.position.y = fy;
      group.add(ledge);

      const wy = fy + floorH * 0.52;
      for (const offset of [-1.45, 0, 1.45]) {
        const wf = new THREE.Mesh(winRowFront, winMat);
        wf.position.set(offset, wy, 2.72);
        const wb = new THREE.Mesh(winRowFront, winMat);
        wb.position.set(offset, wy, -2.72);
        const wl = new THREE.Mesh(winRowSide, winMat);
        wl.position.set(-2.72, wy, offset);
        const wr = new THREE.Mesh(winRowSide, winMat);
        wr.position.set(2.72, wy, offset);
        group.add(wf, wb, wl, wr);
      }
    }

    const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 0.2), winMat);
    lobbyGlass.position.set(0, 0.72, 3.42);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 1.2), accentMat);
    canopy.position.set(0, 1.35, 3.7);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 5.8), accentMat);
    crown.position.y = 1.4 + totalH + 0.22;
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 2.8), wallMat);
    penthouse.position.y = 1.4 + totalH + 1.0;
    penthouse.castShadow = true;
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.14, 2.6, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.8 })
    );
    spire.position.y = 1.4 + totalH + 2.7;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 1.4,
      })
    );
    beacon.position.y = 1.4 + totalH + 4.05;
    group.add(lobbyGlass, canopy, crown, penthouse, spire, beacon);
  }

  return group;
}

export interface CitizenMeshBundle {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  bodyPivot: THREE.Group;
}

export function buildCitizenMesh(
  citizen: CitizenRecord,
  shadowTex: THREE.CanvasTexture
): CitizenMeshBundle {
  const job = getJobById(citizen.jobId);
  const root = new THREE.Group();
  root.userData = { pickType: 'citizen', id: citizen.id };

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 16),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const outfitMat = new THREE.MeshStandardMaterial({
    color: citizen.isDead ? 0x64748b : job.outfitColor,
    roughness: 0.68,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: job.accentColor, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: citizen.gender === 'Female' ? job.accentColor : 0x1e293b,
    roughness: 0.78,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: citizen.skinTone, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: citizen.hairColor, roughness: 0.8 });

  const legGeo = new THREE.BoxGeometry(0.22, 0.62, 0.22);
  legGeo.translate(0, -0.31, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.14, 0.62, 0);
  leftLeg.castShadow = true;
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.14, 0.62, 0);
  rightLeg.castShadow = true;
  bodyPivot.add(rightLeg);

  if (citizen.gender === 'Female') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.55, 8), outfitMat);
    skirt.position.y = 0.72;
    skirt.castShadow = true;
    const upperTorso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.28), outfitMat);
    upperTorso.position.y = 1.14;
    upperTorso.castShadow = true;
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.31), accentMat);
    scarf.position.y = 1.3;
    bodyPivot.add(skirt, upperTorso, scarf);
  } else {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.3), outfitMat);
    torso.position.y = 0.96;
    torso.castShadow = true;
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.33), accentMat);
    tie.position.set(0, 1.05, 0.01);
    bodyPivot.add(torso, tie);
  }

  const armGeo = new THREE.BoxGeometry(0.16, 0.54, 0.16);
  armGeo.translate(0, -0.24, 0);
  const leftArm = new THREE.Mesh(armGeo, outfitMat);
  leftArm.position.set(-0.35, 1.24, 0);
  leftArm.castShadow = true;
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, outfitMat);
  rightArm.position.set(0.35, 1.24, 0);
  rightArm.castShadow = true;
  bodyPivot.add(rightArm);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), skinMat);
  head.position.y = 1.58;
  head.castShadow = true;
  bodyPivot.add(head);

  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.14, 0.47), hairMat);
  hairTop.position.y = 1.81;
  bodyPivot.add(hairTop);

  if (citizen.gender === 'Female') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), hairMat);
    bun.position.set(0, 1.68, -0.26);
    bodyPivot.add(bun);
  }

  addJobHat(bodyPivot, job.hat, job.accentColor);

  // If Deceased: lay character gently down + golden halo + flower wreath
  if (citizen.isDead) {
    bodyPivot.rotation.x = -Math.PI / 2;
    bodyPivot.position.y = 0.25;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.06, 8, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.25;
    root.add(halo);
  }

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 2.4, 1.3),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.y = 1.2;
  hitbox.userData = { pickType: 'citizen', id: citizen.id };
  root.add(hitbox);

  const label = createCitizenLabelSprite(citizen, job.title, Boolean(job.isEvil));
  const isFollowerMate = citizen.mateId !== null && citizen.id > citizen.mateId;
  label.position.y = citizen.isDead ? 2.0 : isFollowerMate ? 3.25 : 2.6;
  root.add(label);

  return { root, leftLeg, rightLeg, leftArm, rightArm, bodyPivot };
}

function addJobHat(parent: THREE.Group, hat: HatStyle, accentHex: string): void {
  if (hat === 'none') return;
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.45 });

  if (hat === 'cap') {
    const dome = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.15, 0.48), accentMat);
    dome.position.y = 1.88;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.05, 0.25), accentMat);
    visor.position.set(0, 1.82, 0.28);
    parent.add(dome, visor);
  } else if (hat === 'police') {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.24, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    crown.position.y = 1.92;
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.1, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.2 })
    );
    badge.position.set(0, 1.92, 0.28);
    parent.add(crown, badge);
  } else if (hat === 'bandana') {
    // Evil / Robber mask bandana across lower face + dark beanie
    const mask = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.2, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 })
    );
    mask.position.y = 1.5;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.12, 0.49), accentMat);
    band.position.y = 1.84;
    parent.add(mask, band);
  } else if (hat === 'farmer') {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.5, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.85 })
    );
    brim.position.y = 1.84;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.85 })
    );
    cone.position.y = 1.98;
    parent.add(brim, cone);
  } else if (hat === 'chef') {
    const puff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 })
    );
    puff.position.y = 2.0;
    parent.add(puff);
  } else if (hat === 'hardhat') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 })
    );
    shell.position.y = 1.82;
    parent.add(shell);
  } else if (hat === 'turban') {
    const wrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.12, 8, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 })
    );
    wrap.rotation.x = Math.PI / 2;
    wrap.position.y = 1.88;
    parent.add(wrap);
  } else if (hat === 'doctor') {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.07, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 })
    );
    band.position.y = 1.82;
    const mirror = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.1 })
    );
    mirror.rotation.x = Math.PI / 2;
    mirror.position.set(0, 1.82, 0.26);
    parent.add(band, mirror);
  } else if (hat === 'beanie') {
    const knit = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      accentMat
    );
    knit.position.y = 1.82;
    parent.add(knit);
  } else if (hat === 'crown') {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.22, 0.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.18 })
    );
    ring.position.y = 1.94;
    parent.add(ring);
  }
}

export function buildJobPropMesh(propStyle: PropStyle, accentColor: string): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.55 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  if (propStyle === 'loot-stash') {
    // Underworld crate + money sack prop
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.8), darkMat);
    crate.position.set(-0.2, 0.36, 0);
    const sack = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 })
    );
    sack.position.set(0.45, 0.34, 0.15);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), accentMat);
    tag.position.set(-0.2, 0.82, 0);
    g.add(crate, sack, tag);
    return g;
  }

  if (propStyle === 'tea-stall' || propStyle === 'kirana-stall' || propStyle === 'bakery-stand' || propStyle === 'flower-stall') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.92, 0.95), woodMat);
    counter.position.y = 0.46;
    counter.castShadow = true;
    g.add(counter);

    for (const px of [-0.75, 0.75]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.95, 6), darkMat);
      pole.position.set(px, 0.975, -0.35);
      g.add(pole);
    }

    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 1.25), accentMat);
    awning.position.set(0, 1.95, 0);
    awning.rotation.x = 0.14;
    awning.castShadow = true;
    g.add(awning);

    if (propStyle === 'tea-stall') {
      const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.28, 10), metalMat);
      kettle.position.set(-0.35, 1.06, 0);
      const cups = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.16, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })
      );
      cups.position.set(0.35, 1.0, 0.1);
      g.add(kettle, cups);
    } else if (propStyle === 'flower-stall') {
      [0xf97316, 0xec4899, 0xfacc15].forEach((c, idx) => {
        const basket = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 8, 6),
          new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 })
        );
        basket.position.set(-0.5 + idx * 0.5, 1.02, 0.05);
        g.add(basket);
      });
    } else {
      const display = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.3, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 })
      );
      display.position.set(0, 1.07, 0);
      g.add(display);
    }
  } else if (propStyle === 'veg-cart' || propStyle === 'food-cart' || propStyle === 'iron-cart') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 1.05), woodMat);
    deck.position.y = 0.78;
    deck.castShadow = true;
    g.add(deck);

    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.1, 10);
    wheelGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.65, 0.52],
      [0.65, 0.52],
      [-0.65, -0.52],
      [0.65, -0.52],
    ]) {
      const wheel = new THREE.Mesh(wheelGeo, darkMat);
      wheel.position.set(wx, 0.28, wz);
      g.add(wheel);
    }

    if (propStyle === 'iron-cart') {
      const clothes = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.36, 0.6),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.85 })
      );
      clothes.position.set(-0.35, 1.08, 0);
      const iron = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 4), darkMat);
      iron.rotation.z = -Math.PI / 2;
      iron.position.set(0.45, 1.0, 0);
      g.add(clothes, iron);
    } else {
      const produceColors = propStyle === 'veg-cart' ? [0x22c55e, 0xef4444, 0xf97316] : [0xfacc15, 0xdc2626, 0xfef3c7];
      produceColors.forEach((c, idx) => {
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.28, 0.72),
          new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })
        );
        crate.position.set(-0.55 + idx * 0.55, 1.04, 0);
        g.add(crate);
      });
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), metalMat);
      stick.position.set(0, 1.5, 0);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.35, 8), accentMat);
      umb.position.set(0, 2.2, 0);
      g.add(stick, umb);
    }
  } else if (propStyle === 'police-booth' || propStyle === 'clinic-tent') {
    const baseColor = propStyle === 'clinic-tent' ? 0xf8fafc : 0x1e3a8a;
    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.85, 1.3),
      new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.6 })
    );
    booth.position.y = 0.925;
    booth.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.55, 4), accentMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.12;
    const light = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({
        color: propStyle === 'clinic-tent' ? 0xef4444 : 0x38bdf8,
        emissive: propStyle === 'clinic-tent' ? 0xef4444 : 0x38bdf8,
        emissiveIntensity: 0.9,
      })
    );
    light.position.y = 2.45;
    g.add(booth, roof, light);
  } else if (propStyle === 'farm-patch') {
    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.16, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.95 })
    );
    soil.position.y = 0.08;
    g.add(soil);
    const cropMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
    for (let i = -2; i <= 2; i++) {
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 6), cropMat);
      sprout.position.set(i * 0.38, 0.36, (i % 2) * 0.25);
      g.add(sprout);
    }
  } else {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.85), woodMat);
    desk.position.y = 0.425;
    desk.castShadow = true;
    const topPad = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.55), accentMat);
    topPad.position.y = 0.91;
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.08), darkMat);
    signBoard.position.set(0, 1.45, -0.35);
    g.add(desk, topPad, signBoard);
  }

  return g;
}

export function buildVehicleMesh(
  kind: 'car' | 'auto' | 'bus',
  colorHex: string,
  nightRegistry: NightAwareMaterials
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.38, metalness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 0.25,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
  });
  nightRegistry.headlightMaterials.push(headMat);

  if (kind === 'car') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 3.0), bodyMat);
    chassis.position.y = 0.54;
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.54, 1.55), bodyMat);
    cabin.position.set(0, 1.04, -0.1);
    cabin.castShadow = true;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.38, 1.32), glassMat);
    glass.position.set(0, 1.02, -0.1);
    g.add(chassis, cabin, glass);

    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.75, 0.95],
      [0.75, 0.95],
      [-0.75, -0.95],
      [0.75, -0.95],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.28, wz);
      g.add(w);
    }

    for (const lx of [-0.46, 0.46]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), headMat);
      hl.position.set(lx, 0.56, 1.52);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.08), tailMat);
      tl.position.set(lx, 0.56, -1.52);
      g.add(hl, tl);
    }
  } else if (kind === 'auto') {
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.42 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.36 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.55, 2.05), greenMat);
    base.position.y = 0.52;
    base.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.28, 2.08), yellowMat);
    stripe.position.y = 0.72;
    const frontNose = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.45), yellowMat);
    frontNose.position.set(0, 0.78, 0.95);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.1), glassMat);
    windshield.position.set(0, 1.24, 0.96);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 1.85), canopyMat);
    canopy.position.set(0, 1.52, -0.05);
    canopy.castShadow = true;
    g.add(base, stripe, frontNose, windshield, canopy);

    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.18, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [0, 0.95],
      [-0.6, -0.68],
      [0.6, -0.68],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.22, wz);
      g.add(w);
    }

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 8), headMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.65, 1.2);
    g.add(head);
  } else {
    const busBody = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.65, 5.2), bodyMat);
    busBody.position.y = 1.2;
    busBody.castShadow = true;
    const creamStripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.34, 5.22),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 })
    );
    creamStripe.position.y = 0.85;
    const windows = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 4.55), glassMat);
    windows.position.set(0, 1.48, 0.1);
    const acPod = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.26, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
    );
    acPod.position.set(0, 2.15, -0.2);
    g.add(busBody, creamStripe, windows, acPod);

    const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.26, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.92, 1.65],
      [0.92, 1.65],
      [-0.92, -1.65],
      [0.92, -1.65],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.38, wz);
      g.add(w);
    }

    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.1), headMat);
      hl.position.set(lx, 0.68, 2.62);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.1), tailMat);
      tl.position.set(lx, 0.68, -2.62);
      g.add(hl, tl);
    }
  }

  return g;
}

export function buildTrainCarMesh(
  isEngine: boolean,
  nightRegistry: NightAwareMaterials
): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: isEngine ? 0x1d4ed8 : 0x2563eb,
    roughness: 0.35,
    metalness: 0.25,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.18,
    metalness: 0.4,
    emissive: 0xfef08a,
    emissiveIntensity: 0.1,
  });
  nightRegistry.windowMaterials.push(winMat);

  const length = isEngine ? 5.6 : 5.2;
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.0, length), hullMat);
  body.position.y = 1.3;
  body.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.36, length + 0.04), stripeMat);
  stripe.position.y = 0.85;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, length - 0.2), roofMat);
  roof.position.y = 2.4;
  const winStrip = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.65, length - 0.9), winMat);
  winStrip.position.y = 1.55;
  g.add(body, stripe, roof, winStrip);

  const bogieMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  for (const bz of [-1.6, 1.6]) {
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.38, 1.2), bogieMat);
    bogie.position.set(0, 0.22, bz);
    g.add(bogie);
  }

  if (isEngine) {
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.85,
    });
    nightRegistry.headlightMaterials.push(headMat);
    const frontLamp = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 0.12), headMat);
    frontLamp.position.set(0, 1.0, length / 2 + 0.06);
    const panto = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.45, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
    );
    panto.position.set(0, 2.7, -0.4);
    g.add(frontLamp, panto);
  }

  return g;
}

export function buildTreeMesh(scale = 1, tint = 0x22c55e): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 1.4, 7),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 })
  );
  trunk.position.y = 0.7;
  trunk.castShadow = true;
  const foliageMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.8 });
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), foliageMat);
  c1.position.y = 1.95;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), foliageMat);
  c2.position.set(0.45, 2.55, 0.2);
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), foliageMat);
  c3.position.set(-0.42, 2.35, -0.25);
  g.add(trunk, c1, c2, c3);
  g.scale.setScalar(scale);
  return g;
}

export function buildStreetLamp(
  glowTex: THREE.CanvasTexture,
  nightRegistry: NightAwareMaterials
): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.8, 6), poleMat);
  pole.position.y = 1.9;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), poleMat);
  arm.position.set(0.42, 3.72, 0);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.1,
    roughness: 0.2,
  });
  nightRegistry.lampBulbMaterials.push(bulbMat);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbMat);
  bulb.position.set(0.82, 3.6, 0);
  const glowMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  nightRegistry.lampGlowMaterials.push(glowMat);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.4, 16), glowMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0.8, 0.05, 0);
  g.add(pole, arm, bulb, pool);
  return g;
}

export interface DispatchAmbulanceBundle {
  root: THREE.Group;
  redBeacon: THREE.MeshBasicMaterial;
  blueBeacon: THREE.MeshBasicMaterial;
}

/**
 * High-visibility Dispatched Emergency Ambulance (108) with strobing Red/Blue beacons
 */
export function buildDispatchAmbulanceMesh(
  nightRegistry: NightAwareMaterials
): DispatchAmbulanceBundle {
  const root = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.5 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

  // Main ambulance van body
  const van = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.35, 3.85), whiteMat);
  van.position.set(0, 1.02, 0);
  van.castShadow = true;
  root.add(van);

  // Red side emergency stripes
  const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 3.65), redMat);
  stripeL.position.set(-0.94, 0.85, 0);
  const stripeR = stripeL.clone();
  stripeR.position.x = 0.94;
  root.add(stripeL, stripeR);

  // Red medical crosses on both sides & roof
  for (const sx of [-0.95, 0.95]) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.62), redMat);
    ch.position.set(sx, 1.32, -0.3);
    const cv = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.16), redMat);
    cv.position.set(sx, 1.32, -0.3);
    root.add(ch, cv);
  }
  const roofH = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.22), redMat);
  roofH.position.set(0, 1.72, -0.3);
  const roofV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.8), redMat);
  roofV.position.set(0, 1.72, -0.3);
  root.add(roofH, roofV);

  // Windshield + Headlights
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.56, 0.12), glassMat);
  wind.position.set(0, 1.25, 1.92);
  root.add(wind);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 0.8,
  });
  nightRegistry.headlightMaterials.push(headMat);
  for (const hx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), headMat);
    hl.position.set(hx, 0.66, 1.94);
    root.add(hl);
  }

  // Flashing Red & Blue Siren Light Bar on roof
  const barBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.12, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x334155 })
  );
  barBase.position.set(0, 1.75, 1.15);
  const redBeacon = new THREE.MeshBasicMaterial({ color: 0x551111 });
  const blueBeacon = new THREE.MeshBasicMaterial({ color: 0x112255 });
  const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.28), redBeacon);
  redLamp.position.set(-0.28, 1.9, 1.15);
  const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.28), blueBeacon);
  blueLamp.position.set(0.28, 1.9, 1.15);
  root.add(barBase, redLamp, blueLamp);

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.92, 1.2],
    [0.92, 1.2],
    [-0.92, -1.2],
    [0.92, -1.2],
  ]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, 0.34, wz);
    root.add(w);
  }

  return { root, redBeacon, blueBeacon };
}

export function buildBusStopShelterMesh(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 0.08), glass);
  back.position.set(0, 0.95, -0.45);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.14, 1.25), roof);
  top.position.set(0, 1.92, 0);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.42), benchMat);
  bench.position.set(0, 0.48, -0.18);
  for (const px of [-1.25, 1.25]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), metal);
    p.position.set(px, 0.95, -0.45);
    g.add(p);
  }
  g.add(back, top, bench);
  return g;
}

export function buildCloudMesh(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
  const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 0), mat);
  const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), mat);
  p2.position.set(1.4, -0.25, 0.2);
  const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), mat);
  p3.position.set(-1.35, -0.2, -0.15);
  g.add(p1, p2, p3);
  g.scale.set(scale * 1.45, scale * 0.62, scale * 1.0);
  return g;
}

export function buildBoatMesh(hullHex: number): THREE.Group {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.34, 2.3),
    new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.75 })
  );
  hull.position.y = 0.17;
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.1, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })
  );
  seat.position.set(0, 0.36, 0);
  const sail = new THREE.Mesh(
    new THREE.ConeGeometry(0.48, 1.25, 3),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
  );
  sail.position.set(0, 0.98, 0.15);
  g.add(hull, seat, sail);
  return g;
}

export function buildTractorMesh(colorHex = 0xdc2626): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88 });
  const cropMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.85 });

  // Engine hood + rear cab
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 1.85), bodyMat);
  hood.position.set(0, 0.95, 0.75);
  hood.castShadow = true;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 1.05), bodyMat);
  seat.position.set(0, 1.15, -0.55);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), tireMat);
  exhaust.position.set(0.48, 1.65, 1.25);
  g.add(hood, seat, exhaust);

  // Big rear wheels + small front wheels
  const bigW = new THREE.CylinderGeometry(0.62, 0.62, 0.34, 12);
  bigW.rotateZ(Math.PI / 2);
  const smallW = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10);
  smallW.rotateZ(Math.PI / 2);
  for (const sx of [-0.72, 0.72]) {
    const rw = new THREE.Mesh(bigW, tireMat);
    rw.position.set(sx, 0.62, -0.55);
    const fw = new THREE.Mesh(smallW, tireMat);
    fw.position.set(sx * 0.85, 0.32, 1.35);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.38, 8).rotateZ(Math.PI / 2), rimMat);
    hub.position.set(sx, 0.62, -0.55);
    g.add(rw, fw, hub);
  }

  // Attached harvest trolley loaded with golden wheat
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.78, 2.55), woodMat);
  trolley.position.set(0, 0.85, -2.85);
  const load = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.45, 2.3), cropMat);
  load.position.set(0, 1.38, -2.85);
  for (const sx of [-0.9, 0.9]) {
    const tw = new THREE.Mesh(smallW, tireMat);
    tw.position.set(sx, 0.32, -2.85);
    g.add(tw);
  }
  g.add(trolley, load);
  return g;
}

export function buildCowMesh(brown = false): THREE.Group {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: brown ? 0x92400e : 0xf8fafc, roughness: 0.85 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.68, 1.45), coatMat);
  body.position.set(0, 0.78, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.55), coatMat);
  head.position.set(0, 1.0, 0.88);
  const spot = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.34, 0.55), spotMat);
  spot.position.set(0, 0.85, -0.1);
  for (const [lx, lz] of [[-0.25, 0.52], [0.25, 0.52], [-0.25, -0.52], [0.25, -0.52]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), coatMat);
    leg.position.set(lx, 0.26, lz);
    g.add(leg);
  }
  g.add(body, head, spot);
  return g;
}

export function buildWindmillMesh(): THREE.Group {
  const g = new THREE.Group();
  const towerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.62, 11.5, 8), towerMat);
  tower.position.y = 5.75;
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), towerMat);
  hub.position.set(0, 11.5, 0.4);
  const rotor = new THREE.Group();
  rotor.name = 'windmill_rotor';
  rotor.position.set(0, 11.5, 0.55);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.4, 0.08), bladeMat);
    blade.position.y = 2.2;
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI * 2) / 3;
    arm.add(blade);
    rotor.add(arm);
  }
  g.add(tower, hub, rotor);
  return g;
}

export function buildTollArchMesh(): THREE.Group {
  const g = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
  for (const pz of [-4.6, 4.6]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.4, 1.2), pillarMat);
    p.position.set(0, 2.7, pz);
    g.add(p);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 10.6), accentMat);
  beam.position.set(0, 5.5, 0);
  const signTex = createSignboardTexture('NH-1 EXPRESSWAY', 'LIVE CITY (SHAHAR)  ↔  KISANPUR GAON', '#0f172a', '#fde047', '#38bdf8');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.45, 7.6),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(0.82, 5.55, 0);
  const signBack = sign.clone();
  signBack.position.x = -0.82;
  g.add(beam, sign, signBack);
  return g;
}


