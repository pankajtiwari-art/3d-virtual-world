import * as THREE from 'three';
import { getJobById } from '../../data/jobs';
import {
  BuildingRecord,
  CitizenRecord,
  HatStyle,
  PropStyle,
} from '../types';

export interface NightAwareMaterials {
  windowMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterials: THREE.MeshStandardMaterial[];
  lampGlowMaterials: THREE.MeshBasicMaterial[];
  headlightMaterials: THREE.MeshStandardMaterial[];
}

export function createRoadTexture(maxAnisotropy: number, vertical: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm slate asphalt base
  ctx.fillStyle = '#363d49';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle asphalt grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp edge lines
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(10, 0, 5, 512);
  ctx.fillRect(241, 0, 5, 512);

  // Center dashed yellow/white lane markings
  ctx.fillStyle = '#f8fafc';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(124, y, 8, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, vertical ? 18 : 18);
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

  // Dashed border
  ctx.strokeStyle = '#65a30d';
  ctx.lineWidth = 8;
  ctx.setLineDash([18, 12]);
  ctx.strokeRect(14, 14, 228, 228);

  // Center badge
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
  username: string,
  jobTitle: string,
  hasMate: boolean
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Clean high-contrast pill tag
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 360, 88, 22);
  ctx.fill();

  ctx.strokeStyle = hasMate ? '#fb7185' : 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 4;
  ctx.stroke();

  const labelText = hasMate ? `${username} ♥` : username;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText.slice(0, 20), 192, 43);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  const shortJob = jobTitle.length > 26 ? `${jobTitle.slice(0, 25)}…` : jobTitle;
  ctx.fillText(shortJob, 192, 77);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.2, 0.94, 1);
  return sprite;
}

/**
 * Composite 3D Building Builders (Grounded at y = 0)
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

  if (building.type === 'cabin') {
    // 1. Stone foundation plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.45, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 })
    );
    plinth.position.y = 0.225;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // 2. Main timber body
    const wallMat = new THREE.MeshStandardMaterial({ color: building.wallColor, roughness: 0.82 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.3, 4.0), wallMat);
    body.position.set(0, 1.6, -0.2);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 3. Corner log beams
    const logMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1f, roughness: 0.9 });
    const cornerOffsets = [
      [-2.35, -2.2],
      [2.35, -2.2],
      [-2.35, 1.8],
      [2.35, 1.8],
    ];
    for (const [cx, cz] of cornerOffsets) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.4, 8), logMat);
      post.position.set(cx, 1.6, cz);
      post.castShadow = true;
      group.add(post);
    }

    // 4. Pitched cabin roof (Extruded gable)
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

    // 5. Chimney
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.6, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 })
    );
    chimney.position.set(1.3, 4.1, -1.0);
    chimney.castShadow = true;
    group.add(chimney);

    // 6. Front wooden door + frame + porch posts
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.55, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.75 })
    );
    door.position.set(0, 1.22, 1.82);
    group.add(door);

    const porchFloor = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.25, 1.1),
      logMat
    );
    porchFloor.position.set(0, 0.52, 2.25);
    group.add(porchFloor);

    // 7. Glowing cabin windows on all 4 facades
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
    // Red-Roof Modern Indian-Style Villa (Comment Tier)
    // 1. Compound yard slab
    const yard = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.28, 6.4),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 })
    );
    yard.position.y = 0.14;
    yard.receiveShadow = true;
    group.add(yard);

    // 2. Main 2-story stucco volume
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

    // 3. Signature Red Pitched Roof
    const roofMat = new THREE.MeshStandardMaterial({ color: building.roofColor, roughness: 0.52 });
    const roofCone = new THREE.Mesh(new THREE.ConeGeometry(3.65, 2.1, 4), roofMat);
    roofCone.rotation.y = Math.PI / 4;
    roofCone.position.set(-0.2, 5.9, -0.35);
    roofCone.castShadow = true;
    group.add(roofCone);

    // Porch awning in red
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.24, 1.25), roofMat);
    awning.position.set(0.1, 2.75, 2.35);
    awning.castShadow = true;
    group.add(awning);

    // 4. Balcony railing on upper floor
    const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.55 });
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 0.12), railMat);
    balcony.position.set(1.75, 3.2, 1.9);
    group.add(balcony);

    // 5. Door & Windows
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
      // Rear facade windows so houses glow from every isometric angle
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
    const sideHouseWins: [number, number, number][] = [
      [2.62, 1.65, -0.2],
      [-2.62, 1.65, -0.2],
      [2.02, 3.95, -0.35],
      [-2.42, 3.95, -0.35],
    ];
    for (const [wx, wy, wz] of sideHouseWins) {
      const w = new THREE.Mesh(sideHouseWinGeo, winMat);
      w.position.set(wx, wy, wz);
      group.add(w);
    }

    // 6. Authentic rooftop water tank & garden hedges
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
    // High-Rise Tower Flat (Like + Comment + Share Tier — supports multiple flat owners!)
    const floors = Math.max(5, Math.min(11, 4 + Math.ceil(residentCount * 1.1)));
    const floorH = 1.65;
    const totalH = floors * floorH;

    // 1. Podium Plaza
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.4, 6.8),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 })
    );
    podium.position.y = 0.7;
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    // 2. Main Tower Shaft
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

    // 3. Floor ledges & Lit Apartment Windows on all 4 faces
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
        group.add(wf);

        const wb = new THREE.Mesh(winRowFront, winMat);
        wb.position.set(offset, wy, -2.72);
        group.add(wb);

        const wl = new THREE.Mesh(winRowSide, winMat);
        wl.position.set(-2.72, wy, offset);
        group.add(wl);

        const wr = new THREE.Mesh(winRowSide, winMat);
        wr.position.set(2.72, wy, offset);
        group.add(wr);
      }
    }

    // 4. Entrance Canopy & Glass Lobby
    const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 0.2), winMat);
    lobbyGlass.position.set(0, 0.72, 3.42);
    group.add(lobbyGlass);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 1.2), accentMat);
    canopy.position.set(0, 1.35, 3.7);
    group.add(canopy);

    // 5. Crown Parapet, Penthouse & Spire
    const crown = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 5.8), accentMat);
    crown.position.y = 1.4 + totalH + 0.22;
    group.add(crown);

    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 2.8), wallMat);
    penthouse.position.y = 1.4 + totalH + 1.0;
    penthouse.castShadow = true;
    group.add(penthouse);

    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.14, 2.6, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.8 })
    );
    spire.position.y = 1.4 + totalH + 2.7;
    group.add(spire);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 1.4,
      })
    );
    beacon.position.y = 1.4 + totalH + 4.05;
    group.add(beacon);
  }

  return group;
}

/**
 * Composite 3D Citizen Avatar (Male/Female outfits, Job colors, Hat, Articulated Limbs, Name Tag)
 */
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

  // Contact shadow disc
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

  const outfitMat = new THREE.MeshStandardMaterial({ color: job.outfitColor, roughness: 0.68 });
  const accentMat = new THREE.MeshStandardMaterial({ color: job.accentColor, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: citizen.gender === 'Female' ? job.accentColor : 0x1e293b,
    roughness: 0.78,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: citizen.skinTone, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: citizen.hairColor, roughness: 0.8 });

  // Legs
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

  // Torso (Kurta/Dress silhouette for Female, Shirt/Jacket for Male)
  if (citizen.gender === 'Female') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.55, 8), outfitMat);
    skirt.position.y = 0.72;
    skirt.castShadow = true;
    bodyPivot.add(skirt);

    const upperTorso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.28), outfitMat);
    upperTorso.position.y = 1.14;
    upperTorso.castShadow = true;
    bodyPivot.add(upperTorso);

    // Dupatta / Scarf accent
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.31), accentMat);
    scarf.position.y = 1.3;
    bodyPivot.add(scarf);
  } else {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.3), outfitMat);
    torso.position.y = 0.96;
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Collar / badge accent
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.33), accentMat);
    tie.position.set(0, 1.05, 0.01);
    bodyPivot.add(tie);
  }

  // Arms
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

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.44), skinMat);
  head.position.y = 1.58;
  head.castShadow = true;
  bodyPivot.add(head);

  // Hair
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.14, 0.47), hairMat);
  hairTop.position.y = 1.81;
  bodyPivot.add(hairTop);

  if (citizen.gender === 'Female') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), hairMat);
    bun.position.set(0, 1.68, -0.26);
    bodyPivot.add(bun);
  }

  // Job-specific Headgear
  addJobHat(bodyPivot, job.hat, job.accentColor);

  // Invisible generous raycast hitbox for easy clicking
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.3, 1.15),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.y = 1.15;
  hitbox.userData = { pickType: 'citizen', id: citizen.id };
  root.add(hitbox);

  // Floating Username + Job Sprite (stagger height slightly for follower mate to avoid overlap)
  const label = createCitizenLabelSprite(
    citizen.username,
    job.title,
    citizen.mateId !== null
  );
  const isFollowerMate = citizen.mateId !== null && citizen.id > citizen.mateId;
  label.position.y = isFollowerMate ? 3.25 : 2.55;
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
      new THREE.CylinderGeometry(0.24, 0.22, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.2 })
    );
    ring.position.y = 1.92;
    parent.add(ring);
  }
}

/**
 * Visual Job Props / Stalls placed near the citizen's workplace
 */
export function buildJobPropMesh(propStyle: PropStyle, accentColor: string): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.55 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  if (propStyle === 'tea-stall' || propStyle === 'kirana-stall' || propStyle === 'bakery-stand' || propStyle === 'flower-stall') {
    // Authentic Desi Stall with Counter, Poles, Striped Canopy & Goods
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
      const colors = [0xf97316, 0xec4899, 0xfacc15];
      colors.forEach((c, idx) => {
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
    // 4-wheel Indian pushcart (Thela)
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
      // Folded clothes stack + heavy iron box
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
      // Sun umbrella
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
    g.add(booth);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.55, 4), accentMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.12;
    g.add(roof);

    const light = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({
        color: propStyle === 'clinic-tent' ? 0xef4444 : 0x38bdf8,
        emissive: propStyle === 'clinic-tent' ? 0xef4444 : 0x38bdf8,
        emissiveIntensity: 0.9,
      })
    );
    light.position.y = 2.45;
    g.add(light);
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
    // Workshop Bench / Kiosk Desk / Barber Stand / Music Stage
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

/**
 * Composite 3D Vehicles: Car, Indian Auto-Rickshaw, City Bus
 */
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
    g.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.54, 1.55), bodyMat);
    cabin.position.set(0, 1.04, -0.1);
    cabin.castShadow = true;
    g.add(cabin);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.38, 1.32), glassMat);
    glass.position.set(0, 1.02, -0.1);
    g.add(glass);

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
    // Iconic Yellow-Green Indian Auto-Rickshaw!
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.42 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.36 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.55, 2.05), greenMat);
    base.position.y = 0.52;
    base.castShadow = true;
    g.add(base);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.28, 2.08), yellowMat);
    stripe.position.y = 0.72;
    g.add(stripe);

    const frontNose = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.45), yellowMat);
    frontNose.position.set(0, 0.78, 0.95);
    g.add(frontNose);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.1), glassMat);
    windshield.position.set(0, 1.24, 0.96);
    g.add(windshield);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 1.85), canopyMat);
    canopy.position.set(0, 1.52, -0.05);
    canopy.castShadow = true;
    g.add(canopy);

    // 3 Wheels (1 front center, 2 rear)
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
    // City Bus
    const busBody = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.65, 5.2), bodyMat);
    busBody.position.y = 1.2;
    busBody.castShadow = true;
    g.add(busBody);

    const creamStripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.34, 5.22),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 })
    );
    creamStripe.position.y = 0.85;
    g.add(creamStripe);

    const windows = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 4.55), glassMat);
    windows.position.set(0, 1.48, 0.1);
    g.add(windows);

    const acPod = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.26, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
    );
    acPod.position.set(0, 2.15, -0.2);
    g.add(acPod);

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

/**
 * Elevated Train Engine & Coaches
 */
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
  g.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.36, length + 0.04), stripeMat);
  stripe.position.y = 0.85;
  g.add(stripe);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, length - 0.2), roofMat);
  roof.position.y = 2.4;
  g.add(roof);

  const winStrip = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.65, length - 0.9), winMat);
  winStrip.position.y = 1.55;
  g.add(winStrip);

  // Bogies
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
    g.add(frontLamp);

    // Pantograph frame on engine roof
    const panto = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.45, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 })
    );
    panto.position.set(0, 2.7, -0.4);
    g.add(panto);
  }

  return g;
}

/**
 * Low-Poly Stylized Composite Tree
 */
export function buildTreeMesh(scale = 1, tint = 0x22c55e): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 1.4, 7),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 })
  );
  trunk.position.y = 0.7;
  trunk.castShadow = true;
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.8 });
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), foliageMat);
  c1.position.y = 1.95;
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), foliageMat);
  c2.position.set(0.45, 2.55, 0.2);
  c2.castShadow = true;
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), foliageMat);
  c3.position.set(-0.42, 2.35, -0.25);
  g.add(c1, c2, c3);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Street Lamp with Night Glow Orb + Ground Pool
 */
export function buildStreetLamp(
  glowTex: THREE.CanvasTexture,
  nightRegistry: NightAwareMaterials
): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.8, 6), poleMat);
  pole.position.y = 1.9;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), poleMat);
  arm.position.set(0.42, 3.72, 0);
  g.add(arm);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.1,
    roughness: 0.2,
  });
  nightRegistry.lampBulbMaterials.push(bulbMat);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), bulbMat);
  bulb.position.set(0.82, 3.6, 0);
  g.add(bulb);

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
  g.add(pool);

  return g;
}
