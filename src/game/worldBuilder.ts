import * as THREE from 'three';
import { MAP_DICT } from './catalog';
import { ColliderBox, RampCollider, getGroundHeight, riverDistance } from './terrain';
import { TextureBundle } from './textures';
import { GameMode, MapDef, MapId } from './types';

export interface TrainingTarget {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  baseX: number;
  moving: boolean;
  speed: number;
  range: number;
  hp: number;
  maxHp: number;
  respawnTimer: number;
}

export interface WorldBuildResult {
  group: THREE.Group;
  colliders: ColliderBox[];
  ramps: RampCollider[];
  lootAnchors: { x: number; y: number; z: number; highTier: boolean }[];
  vehicleAnchors: { x: number; y: number; z: number; rot: number }[];
  trainingTargets: TrainingTarget[];
  supplyStations: { x: number; y: number; z: number }[];
  vendingMachines: { x: number; y: number; z: number }[];
  revivalPoints: { x: number; y: number; z: number }[];
  ziplines: { ax: number; ay: number; az: number; bx: number; by: number; bz: number }[];
  launchPads: { x: number; y: number; z: number; dirX: number; dirZ: number }[];
  arsenals: { x: number; y: number; z: number }[];
  waterMesh: THREE.Mesh | null;
  cloudGroup: THREE.Group;
}

/** Build a procedural gradient sky dome with glowing atmospheric sun disc */
export function buildSkyDome(mapDef: MapDef, radius = 920): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(radius, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(mapDef.skyColor) },
      horizonColor: { value: new THREE.Color(mapDef.horizonColor) },
      bottomColor: { value: new THREE.Color(mapDef.fogColor).multiplyScalar(0.75) },
      sunDir: { value: new THREE.Vector3(0.48, 0.56, 0.38).normalize() },
      sunColor: { value: new THREE.Color(mapDef.sunColor) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col;
        if (h >= 0.0) {
          float t = pow(h, 0.55);
          col = mix(horizonColor, topColor, t);
        } else {
          col = mix(horizonColor, bottomColor, clamp(-h * 4.0, 0.0, 1.0));
        }
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += sunColor * pow(sunAmt, 14.0) * 0.24;
        col += sunColor * smoothstep(0.996, 0.9992, sunAmt) * 0.95;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

/** Build drifting soft cloud layer puffs across the sky */
export function buildCloudLayer(textures: TextureBundle, radius = 420, height = 135): THREE.Group {
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    map: textures.clouds,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
  });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const r = radius * (0.28 + Math.random() * 0.85);
    const w = 95 + Math.random() * 110;
    const d = 55 + Math.random() * 65;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), cloudMat);
    plane.rotation.x = Math.PI / 2;
    plane.rotation.z = Math.random() * Math.PI;
    plane.position.set(Math.cos(a) * r, height + (Math.random() - 0.5) * 28, Math.sin(a) * r);
    cloudGroup.add(plane);
  }
  return cloudGroup;
}

export function buildWorld(
  mapId: MapId,
  mode: GameMode,
  textures: TextureBundle
): WorldBuildResult {
  const mapDef: MapDef = MAP_DICT[mapId] ?? MAP_DICT.solara;
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const ramps: RampCollider[] = [];
  const lootAnchors: { x: number; y: number; z: number; highTier: boolean }[] = [];
  const vehicleAnchors: { x: number; y: number; z: number; rot: number }[] = [];
  const trainingTargets: TrainingTarget[] = [];
  const supplyStations: { x: number; y: number; z: number }[] = [];
  const vendingMachines: { x: number; y: number; z: number }[] = [];
  const revivalPoints: { x: number; y: number; z: number }[] = [];
  const ziplines: { ax: number; ay: number; az: number; bx: number; by: number; bz: number }[] = [];
  const launchPads: { x: number; y: number; z: number; dirX: number; dirZ: number }[] = [];
  const arsenals: { x: number; y: number; z: number }[] = [];
  let waterMesh: THREE.Mesh | null = null;

  const isArena =
    mode === 'clash_squad' ||
    mode === 'cs_ranked' ||
    mode === 'lone_wolf_1v1' ||
    mode === 'lone_wolf_2v2' ||
    mode === 'training';

  // Procedural Sky Dome & Clouds
  group.add(buildSkyDome(mapDef, isArena ? 520 : 940));
  const cloudGroup = buildCloudLayer(textures, isArena ? 220 : 410, isArena ? 90 : 145);
  group.add(cloudGroup);

  let idCounter = 1;
  const nextId = (prefix: string) => `${prefix}_${idCounter++}`;

  // Upgraded PBR materials with normal maps
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: mapId === 'redstone' ? '#d4b48a' : mapId === 'frostpeak' ? '#d5dde6' : '#dcdbd3',
    roughness: 0.86,
    metalness: 0.05,
  });
  const wallAccentMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    color: mapId === 'redstone' ? '#9c6644' : mapId === 'frostpeak' ? '#334155' : '#505e6e',
    roughness: 0.74,
    metalness: 0.14,
  });
  const hospitalWallMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    color: '#eef2f6',
    roughness: 0.7,
    metalness: 0.06,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.8,
    metalness: 0.04,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    map: textures.metalCorrugated,
    normalMap: textures.gunMetalNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.44,
    metalness: 0.66,
  });
  const gunMetalMat = new THREE.MeshStandardMaterial({
    map: textures.gunMetal,
    normalMap: textures.gunMetalNormal,
    color: '#39414a',
    roughness: 0.36,
    metalness: 0.78,
  });
  const crateMat = new THREE.MeshStandardMaterial({
    map: textures.crate,
    normalMap: textures.woodNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 0.78,
    metalness: 0.08,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofTiles,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    color: mapId === 'solara' ? '#b8624b' : mapId === 'frostpeak' ? '#64748b' : mapId === 'redstone' ? '#b58d6b' : '#8a725e',
    roughness: 0.78,
    metalness: 0.1,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#1b354a',
    roughness: 0.1,
    metalness: 0.25,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.86,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#2d333b',
    roughness: 0.5,
    metalness: 0.5,
  });
  const sandbagMat = new THREE.MeshStandardMaterial({
    map: textures.fabric,
    normalMap: textures.fabricNormal,
    color: '#a38d6a',
    roughness: 0.94,
    metalness: 0.0,
  });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: '#fef3c7' });

  const addBox = (
    cx: number,
    by: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    walkableTop = false,
    isBuilding = true,
    castShadow = true
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(cx, by + h * 0.5, cz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    colliders.push({
      id: nextId('box'),
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minY: by,
      maxY: by + h,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
      walkableTop,
      isBuilding,
    });
    return mesh;
  };

  /** Decorative non-colliding window frame with sill and mullions */
  const addWindow = (x: number, y: number, z: number, rotY: number, w = 1.65, h = 1.35) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.14, h - 0.14), glassMat);
    pane.position.z = 0.03;
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.12), frameMat);
    frameTop.position.set(0, h * 0.5, 0.04);
    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.12, 0.24), wallAccentMat);
    frameBot.position.set(0, -h * 0.5, 0.08);
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, 0.12), frameMat);
    frameL.position.set(-w * 0.5, 0, 0.04);
    const frameR = frameL.clone();
    frameR.position.x = w * 0.5;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, h - 0.1, 0.08), frameMat);
    mullion.position.z = 0.05;
    wg.add(pane, frameTop, frameBot, frameL, frameR, mullion);
    group.add(wg);
  };

  /** Streetlight utility pole near roads and compounds */
  const addStreetlight = (x: number, z: number, rotY = 0) => {
    const gy = getGroundHeight(mapId, x, z, isArena);
    if (gy < mapDef.waterLevel + 0.4 && !isArena) return;
    const pole = new THREE.Group();
    pole.position.set(x, gy, z);
    pole.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 6.2, 8), gunMetalMat);
    post.position.y = 3.1;
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.8), gunMetalMat);
    arm.position.set(0, 6.1, 0.85);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.55), frameMat);
    housing.position.set(0, 6.02, 1.62);
    const bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.42), lampGlowMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(0, 5.95, 1.62);
    pole.add(post, arm, housing, bulb);
    group.add(pole);
  };

  /** Sandbag tactical barricade outside military & compound zones */
  const addSandbags = (cx: number, cz: number, rotY = 0) => {
    const gy = getGroundHeight(mapId, cx, cz, isArena);
    if (gy < mapDef.waterLevel + 0.4 && !isArena) return;
    const sg = new THREE.Group();
    sg.position.set(cx, gy, cz);
    sg.rotation.y = rotY;
    const bagGeo = new THREE.CapsuleGeometry(0.22, 0.52, 4, 8);
    for (let row = 0; row < 3; row++) {
      const count = row === 2 ? 3 : 4;
      for (let i = 0; i < count; i++) {
        const bag = new THREE.Mesh(bagGeo, sandbagMat);
        bag.rotation.z = Math.PI / 2;
        bag.position.set((i - (count - 1) * 0.5) * 0.82, 0.2 + row * 0.34, (row % 2) * 0.05);
        bag.castShadow = true;
        bag.receiveShadow = true;
        sg.add(bag);
      }
    }
    group.add(sg);
    // Single bounding collider approximation
    colliders.push({
      id: nextId('sb'),
      minX: cx - (Math.abs(Math.cos(rotY)) * 1.6 + Math.abs(Math.sin(rotY)) * 0.55),
      maxX: cx + (Math.abs(Math.cos(rotY)) * 1.6 + Math.abs(Math.sin(rotY)) * 0.55),
      minY: gy,
      maxY: gy + 1.15,
      minZ: cz - (Math.abs(Math.sin(rotY)) * 1.6 + Math.abs(Math.cos(rotY)) * 0.55),
      maxZ: cz + (Math.abs(Math.sin(rotY)) * 1.6 + Math.abs(Math.cos(rotY)) * 0.55),
      walkableTop: true,
      isBuilding: false,
    });
  };

  /** Accessible building with open doorway, windows, interior furniture, rooftop details & stairs */
  const addAccessibleHouse = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    wallH: number,
    style: 'house' | 'factory' | 'military' | 'hospital' | 'clocktower'
  ) => {
    const groundY = getGroundHeight(mapId, cx, cz, isArena);
    if (groundY < mapDef.waterLevel + 0.5 && !isArena) return;

    const t = 0.45;
    const doorW = Math.min(2.8, w * 0.34);

    const floorY = groundY + 0.18;
    addBox(cx, groundY - 2.0, cz, w + 0.8, 2.18, d + 0.8, wallAccentMat, true, true, false);

    const wMat =
      style === 'factory'
        ? metalMat
        : style === 'military'
        ? wallAccentMat
        : style === 'hospital'
        ? hospitalWallMat
        : concreteMat;

    // Back wall (-Z)
    addBox(cx, floorY, cz - d * 0.5 + t * 0.5, w, wallH, t, wMat);
    // Front wall (+Z) with open doorway + lintel
    const sideW = (w - doorW) * 0.5;
    if (sideW > 0.6) {
      addBox(cx - (doorW * 0.5 + sideW * 0.5), floorY, cz + d * 0.5 - t * 0.5, sideW, wallH, t, wMat);
      addBox(cx + (doorW * 0.5 + sideW * 0.5), floorY, cz + d * 0.5 - t * 0.5, sideW, wallH, t, wMat);
      addBox(cx, floorY + 2.65, cz + d * 0.5 - t * 0.5, doorW, Math.max(0.5, wallH - 2.65), t, wMat);
      // Wood door trim frame
      const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.65, 0.54), woodMat);
      trimL.position.set(cx - doorW * 0.5, floorY + 1.32, cz + d * 0.5 - t * 0.5);
      const trimR = trimL.clone();
      trimR.position.x = cx + doorW * 0.5;
      const trimT = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.28, 0.14, 0.56), woodMat);
      trimT.position.set(cx, floorY + 2.66, cz + d * 0.5 - t * 0.5);
      group.add(trimL, trimR, trimT);
    }

    // Left wall (-X) with side doorway gap on factory/military
    if (style === 'factory' || style === 'military') {
      const gap = 2.8;
      const seg = (d - gap) * 0.5;
      addBox(cx - w * 0.5 + t * 0.5, floorY, cz - (gap * 0.5 + seg * 0.5), t, wallH, seg, wMat);
      addBox(cx - w * 0.5 + t * 0.5, floorY, cz + (gap * 0.5 + seg * 0.5), t, wallH, seg, wMat);
    } else {
      addBox(cx - w * 0.5 + t * 0.5, floorY, cz, t, wallH, d, wMat);
    }
    // Right wall (+X)
    addBox(cx + w * 0.5 - t * 0.5, floorY, cz, t, wallH, d, wMat);

    // Roof slab with subtle parapet rim (walkable!)
    addBox(cx, floorY + wallH, cz, w + 0.7, 0.35, d + 0.7, roofMat, true, true, true);
    const parapetH = 0.55;
    const pMat = wallAccentMat;
    const pFront = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, parapetH, 0.28), pMat);
    pFront.position.set(cx, floorY + wallH + 0.35 + parapetH * 0.5, cz + d * 0.5 + 0.2);
    const pBack = pFront.clone();
    pBack.position.z = cz - d * 0.5 - 0.2;
    group.add(pFront, pBack);

    // Recessed glass windows on exterior facades
    if (w >= 8) {
      addWindow(cx - w * 0.3, floorY + 1.9, cz + d * 0.5 + 0.01, 0);
      addWindow(cx + w * 0.3, floorY + 1.9, cz + d * 0.5 + 0.01, 0);
      addWindow(cx - w * 0.26, floorY + 1.9, cz - d * 0.5 - 0.01, Math.PI);
      addWindow(cx + w * 0.26, floorY + 1.9, cz - d * 0.5 - 0.01, Math.PI);
    }
    if (d >= 7) {
      addWindow(cx + w * 0.5 + 0.01, floorY + 1.9, cz, Math.PI / 2);
      if (style !== 'factory' && style !== 'military') {
        addWindow(cx - w * 0.5 - 0.01, floorY + 1.9, cz, -Math.PI / 2);
      }
    }

    // Interior furniture props (tactical table, shelving/crates, desk/bed)
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 1.0), woodMat);
    tableTop.position.set(cx - w * 0.26, floorY + 0.78, cz - d * 0.26);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    group.add(tableTop);
    for (const lx of [-0.82, 0.82]) {
      for (const lz of [-0.38, 0.38]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), gunMetalMat);
        leg.position.set(tableTop.position.x + lx, floorY + 0.38, tableTop.position.z + lz);
        group.add(leg);
      }
    }
    // Corner storage shelf / cot
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.65, 2.2), crateMat);
    shelf.position.set(cx + w * 0.34, floorY + 0.82, cz - d * 0.22);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);
    if (style === 'house' || style === 'hospital') {
      const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 2.1), woodMat);
      bedFrame.position.set(cx - w * 0.28, floorY + 0.21, cz + d * 0.12);
      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(1.08, 0.18, 1.95),
        new THREE.MeshStandardMaterial({ color: style === 'hospital' ? '#e2e8f0' : '#4b5563', roughness: 0.9 })
      );
      mattress.position.set(bedFrame.position.x, floorY + 0.5, bedFrame.position.z);
      group.add(bedFrame, mattress);
    }

    // Rooftop details (AC unit, water tank, antenna mast)
    if (style !== 'clocktower') {
      const acUnit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.85), gunMetalMat);
      acUnit.position.set(cx - w * 0.26, floorY + wallH + 0.71, cz - d * 0.2);
      acUnit.castShadow = true;
      group.add(acUnit);
      if (style === 'military' || style === 'hospital') {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 4.2, 6), gunMetalMat);
        mast.position.set(cx + w * 0.3, floorY + wallH + 2.45, cz - d * 0.26);
        group.add(mast);
        const dish = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.22, 10), hospitalWallMat);
        dish.rotation.x = Math.PI * 0.32;
        dish.position.set(cx + w * 0.3, floorY + wallH + 3.7, cz - d * 0.22);
        group.add(dish);
      }
    }

    // Exterior stairs ramp on right side for roof access
    if (style === 'house' || style === 'military' || style === 'hospital') {
      const stairW = 2.1;
      const stairLen = d * 0.9;
      const rampX = cx + w * 0.5 + stairW * 0.5 + 0.1;
      const rampGeo = new THREE.BoxGeometry(stairW, 0.24, Math.hypot(stairLen, wallH + 0.35));
      const rampMesh = new THREE.Mesh(rampGeo, woodMat);
      rampMesh.position.set(rampX, floorY + (wallH + 0.35) * 0.5, cz);
      rampMesh.rotation.x = Math.atan2(wallH + 0.35, stairLen);
      rampMesh.castShadow = true;
      rampMesh.receiveShadow = true;
      group.add(rampMesh);
      // Handrail along outside edge of ramp
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, Math.hypot(stairLen, wallH + 0.35)), gunMetalMat);
      rail.position.set(rampX + stairW * 0.46, floorY + (wallH + 0.35) * 0.5 + 0.88, cz);
      rail.rotation.x = rampMesh.rotation.x;
      group.add(rail);

      ramps.push({
        minX: rampX - stairW * 0.5,
        maxX: rampX + stairW * 0.5,
        minZ: cz - stairLen * 0.5,
        maxZ: cz + stairLen * 0.5,
        startY: floorY,
        endY: floorY + wallH + 0.35,
        axis: 'z',
        dir: -1,
      });
    }

    // Landmark embellishments
    if (style === 'clocktower') {
      const spireH = 12;
      addBox(cx, floorY + wallH + 0.35, cz, 4.6, spireH, 4.6, wallAccentMat, true, true);
      const faceMat = new THREE.MeshBasicMaterial({ color: '#fef3c7' });
      const dial = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), faceMat);
      dial.position.set(cx, floorY + wallH + spireH - 3.2, cz + 2.34);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.14, 8, 20), gunMetalMat);
      rim.position.copy(dial.position);
      const handH = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.04), frameMat);
      handH.position.set(cx, dial.position.y + 0.32, cz + 2.38);
      const handM = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.18, 0.04), frameMat);
      handM.rotation.z = -0.7;
      handM.position.set(cx + 0.32, dial.position.y + 0.38, cz + 2.39);
      const dialBack = dial.clone();
      dialBack.position.z = cz - 2.34;
      dialBack.rotation.y = Math.PI;
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(3.4, 5.2, 4),
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.36, metalness: 0.62 })
      );
      tip.position.set(cx, floorY + wallH + spireH + 2.6, cz);
      tip.rotation.y = Math.PI / 4;
      tip.castShadow = true;
      group.add(dial, rim, handH, handM, dialBack, tip);
    } else if (style === 'hospital') {
      const crossMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 0.25), crossMat);
      hBar.position.set(cx, floorY + wallH - 1.1, cz + d * 0.5 + 0.2);
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.25), crossMat);
      vBar.position.copy(hBar.position);
      group.add(hBar, vBar);
    }

    // Interior loot & rooftop high-tier loot
    lootAnchors.push({ x: cx, y: floorY + 0.05, z: cz, highTier: style !== 'house' });
    lootAnchors.push({
      x: cx + (Math.random() - 0.5) * (w * 0.35),
      y: floorY + 0.05,
      z: cz - d * 0.14,
      highTier: style === 'military' || style === 'clocktower',
    });
    if (style !== 'factory') {
      lootAnchors.push({ x: cx, y: floorY + wallH + 0.4, z: cz, highTier: true });
    }
  };

  /** Add realistic instanced alpha-cutout multi-branch trees around the scene */
  const addRealisticTrees = (count: number, minR: number, maxR: number, avoidPois: boolean) => {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.36, 4.4, 8);
    const branchGeo = new THREE.CylinderGeometry(0.06, 0.14, 2.2, 6);
    // Crossed alpha-cutout foliage leaf-cluster cards
    const cardGeo = new THREE.PlaneGeometry(3.8, 3.4);

    const trunkMat = new THREE.MeshStandardMaterial({
      map: textures.bark,
      normalMap: textures.barkNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      color: '#a89684',
      roughness: 0.94,
      metalness: 0.0,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      map: textures.leafCluster,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.86,
      metalness: 0.0,
    });

    const cardsPerTree = 5;
    const branchesPerTree = 3;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const branches = new THREE.InstancedMesh(branchGeo, trunkMat, count * branchesPerTree);
    const leaves = new THREE.InstancedMesh(cardGeo, leafMat, count * cardsPerTree);
    trunks.castShadow = true;
    trunks.receiveShadow = true;
    leaves.castShadow = true;
    leaves.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const baseTreeColor = new THREE.Color(mapDef.treeColor).lerp(new THREE.Color('#ffffff'), 0.45);
    let placed = 0;

    for (let attempt = 0; attempt < count * 6 && placed < count; attempt++) {
      const a = Math.random() * Math.PI * 2;
      const r = minR + Math.random() * (maxR - minR);
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      const ty = getGroundHeight(mapId, tx, tz, isArena);
      if (!isArena) {
        if (ty < mapDef.waterLevel + 1.2) continue;
        if (mapId === 'ironbridge' && riverDistance(tx, tz) < 28) continue;
        if (avoidPois) {
          let blocked = false;
          for (const poi of mapDef.pois) {
            if (Math.hypot(tx - poi.x, tz - poi.z) < 25) {
              blocked = true;
              break;
            }
          }
          if (blocked) continue;
        }
      }

      const sc = 0.85 + Math.random() * 0.55;
      const treeRot = Math.random() * Math.PI * 2;

      dummy.position.set(tx, ty + 2.05 * sc, tz);
      dummy.rotation.set((Math.random() - 0.5) * 0.08, treeRot, (Math.random() - 0.5) * 0.08);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);

      // Angled secondary limbs branching outward
      for (let b = 0; b < branchesPerTree; b++) {
        const ba = treeRot + (b / branchesPerTree) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        dummy.position.set(tx + Math.cos(ba) * 0.65 * sc, ty + (3.2 + b * 0.35) * sc, tz + Math.sin(ba) * 0.65 * sc);
        dummy.rotation.set(Math.sin(ba) * 0.72, 0, -Math.cos(ba) * 0.72);
        dummy.scale.set(sc * 0.9, sc * (0.75 + Math.random() * 0.35), sc * 0.9);
        dummy.updateMatrix();
        branches.setMatrixAt(placed * branchesPerTree + b, dummy.matrix);
      }

      // Layered crossed foliage leaf cards
      const tint = baseTreeColor.clone().offsetHSL(
        (Math.random() - 0.5) * 0.04,
        (Math.random() - 0.5) * 0.12,
        (Math.random() - 0.5) * 0.12
      );
      for (let c = 0; c < cardsPerTree; c++) {
        const idx = placed * cardsPerTree + c;
        if (c < 3) {
          const ca = treeRot + (c / 3) * Math.PI * 1.0;
          dummy.position.set(
            tx + Math.cos(ca * 2) * 0.38 * sc,
            ty + (4.3 + (c % 2) * 0.65) * sc,
            tz + Math.sin(ca * 2) * 0.38 * sc
          );
          dummy.rotation.set((Math.random() - 0.5) * 0.35, ca, (Math.random() - 0.5) * 0.25);
          dummy.scale.set(sc * (1.0 + Math.random() * 0.25), sc * (0.9 + Math.random() * 0.25), sc);
        } else {
          const ca = treeRot + (c - 3) * 1.6;
          dummy.position.set(
            tx + Math.cos(ca) * 1.1 * sc,
            ty + (3.65 + (c - 3) * 1.15) * sc,
            tz + Math.sin(ca) * 1.1 * sc
          );
          dummy.rotation.set(-0.55 + Math.random() * 0.4, ca, (Math.random() - 0.5) * 0.4);
          dummy.scale.set(sc * 0.85, sc * 0.82, sc);
        }
        dummy.updateMatrix();
        leaves.setMatrixAt(idx, dummy.matrix);
        leaves.setColorAt(idx, tint.clone().offsetHSL(0, 0, c >= 4 ? 0.06 : -0.02));
      }
      placed++;
    }
    trunks.count = placed;
    branches.count = placed * branchesPerTree;
    leaves.count = placed * cardsPerTree;
    trunks.computeBoundingSphere();
    branches.computeBoundingSphere();
    leaves.computeBoundingSphere();
    group.add(trunks, branches, leaves);
  };

  // --- GROUND & WATER ---
  if (isArena) {
    const arenaSize = mode === 'training' ? 160 : mode === 'clash_squad' || mode === 'cs_ranked' ? 96 : 62;
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(arenaSize * 1.4, arenaSize * 1.4),
      new THREE.MeshStandardMaterial({
        map: textures.terrainDetail,
        normalMap: textures.terrainNormal,
        color: mapDef.groundBase,
        roughness: 0.9,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    const half = arenaSize * 0.5;
    const wH = 4.2;
    addBox(0, 0, -half, arenaSize, wH, 1.4, wallAccentMat, false, true, true);
    addBox(0, 0, half, arenaSize, wH, 1.4, wallAccentMat, false, true, true);
    addBox(-half, 0, 0, 1.4, wH, arenaSize, wallAccentMat, false, true, true);
    addBox(half, 0, 0, 1.4, wH, arenaSize, wallAccentMat, false, true, true);

    // Subtle background trees outside the arena perimeter wall for realism
    addRealisticTrees(26, half + 8, half + 28, false);

    if (mode === 'clash_squad' || mode === 'cs_ranked') {
      addBox(0, 0, 0, 10, 2.2, 10, crateMat, true, false);
      [-18, 18].forEach((x) => {
        addBox(x, 0, 0, 6, 2.0, 12, concreteMat, true, true);
        addBox(x, 0, -18, 4.5, 1.8, 3.2, crateMat, true, false);
        addBox(x, 0, 18, 4.5, 1.8, 3.2, crateMat, true, false);
        addSandbags(x * 0.5, -10, 0);
        addSandbags(x * 0.5, 10, 0);
      });
      [-28, 28].forEach((z) => {
        addBox(0, 0, z, 14, 3.2, 3.5, wallAccentMat, true, true);
        addStreetlight(-14, z, z > 0 ? Math.PI : 0);
        addStreetlight(14, z, z > 0 ? Math.PI : 0);
      });
      addAccessibleHouse(-28, 0, 9, 9, 3.6, 'military');
      addAccessibleHouse(28, 0, 9, 9, 3.6, 'military');
    } else if (mode === 'lone_wolf_1v1' || mode === 'lone_wolf_2v2') {
      addBox(0, 0, 0, 6.5, 2.3, 6.5, crateMat, true, false);
      [-14, 14].forEach((x) => {
        addBox(x, 0, -8, 2.2, 2.4, 7.5, concreteMat, false, true);
        addBox(x, 0, 8, 2.2, 2.4, 7.5, concreteMat, false, true);
      });
      [-14, 14].forEach((z) => {
        addBox(0, 0, z, 9, 1.8, 1.8, wallAccentMat, true, false);
        addSandbags(-9, z, 0);
        addSandbags(9, z, 0);
      });
      addStreetlight(-22, -22, Math.PI * 0.25);
      addStreetlight(22, 22, -Math.PI * 0.75);
    } else if (mode === 'training') {
      addBox(0, 0, 28, 26, 0.25, 10, concreteMat, true, true, false);
      [-8, 0, 8].forEach((sx) => {
        const station = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, 1.5, 1.2),
          new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.38, metalness: 0.56 })
        );
        station.position.set(sx, 0.9, 30);
        station.castShadow = true;
        group.add(station);
        supplyStations.push({ x: sx, y: 0.25, z: 28.5 });
      });

      addBox(-24, 0, 0, 8, 3.5, 1.0, concreteMat, false, true);
      addBox(24, 0, 0, 6, 1.8, 2.2, crateMat, true, false);
      addSandbags(-10, 18, 0);
      addSandbags(10, 18, 0);
      addStreetlight(-18, 32, Math.PI);
      addStreetlight(18, 32, Math.PI);

      const makeTarget = (x: number, z: number, moving: boolean, range = 6, speed = 3.2) => {
        const tg = new THREE.Group();
        tg.position.set(x, 0, z);
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.6, 0.24), gunMetalMat);
        stand.position.y = 0.8;
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 1.5, 0.16),
          new THREE.MeshStandardMaterial({ map: textures.targetRing, roughness: 0.55 })
        );
        board.position.y = 1.65;
        board.castShadow = true;
        tg.add(stand, board);
        group.add(tg);
        trainingTargets.push({
          mesh: tg,
          x,
          y: 1.65,
          z,
          baseX: x,
          moving,
          speed,
          range,
          hp: 100,
          maxHp: 100,
          respawnTimer: 0,
        });
      };

      [-14, -7, 0, 7, 14].forEach((x) => makeTarget(x, 8, false));
      [-10, 0, 10].forEach((x, idx) => makeTarget(x, -12 - idx * 5, true, 9, 2.8 + idx * 1.1));
      [-16, -6, 6, 16].forEach((x) => makeTarget(x, -52, x < 0, 10, 2.2));

      vehicleAnchors.push(
        { x: 38, y: 0.1, z: 24, rot: 0 },
        { x: 46, y: 0.1, z: 24, rot: 0 },
        { x: -40, y: 0.1, z: 24, rot: 0 }
      );
    }

    return {
      group,
      colliders,
      ramps,
      lootAnchors,
      vehicleAnchors,
      trainingTargets,
      supplyStations,
      vendingMachines,
      revivalPoints,
      ziplines,
      launchPads,
      arsenals,
      waterMesh,
      cloudGroup,
    };
  }

  // --- FULL 3D BATTLE ROYALE ISLAND ---
  const terrainSize = 560;
  const segs = 120;
  const geo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cBase = new THREE.Color(mapDef.groundBase);
  const cAlt = new THREE.Color(mapDef.groundAlt);
  const cPeak = new THREE.Color(mapDef.groundPeak);
  const cSand = new THREE.Color(mapDef.sandColor);
  const cTmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getGroundHeight(mapId, x, z, false);
    posAttr.setY(i, y);

    if (y < mapDef.waterLevel + 1.25) {
      cTmp.copy(cSand);
    } else if (y > 9.5) {
      cTmp.copy(cAlt).lerp(cPeak, Math.min(1, (y - 9.5) / 10));
    } else {
      const n = 0.5 + 0.5 * Math.sin(x * 0.045) * Math.cos(z * 0.045);
      cTmp.copy(cBase).lerp(cAlt, n * 0.65);
    }
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    map: textures.terrainDetail,
    normalMap: textures.terrainNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Realistic animated normal-mapped ocean & river water
  const waterMat = new THREE.MeshStandardMaterial({
    color: mapDef.waterColor,
    normalMap: textures.waterNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughness: mapId === 'frostpeak' ? 0.22 : 0.14,
    metalness: 0.68,
    transparent: true,
    opacity: mapId === 'frostpeak' ? 0.92 : 0.84,
  });
  waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = mapDef.waterLevel;
  group.add(waterMesh);

  // Asphalt roads with normal maps & subtle curbs
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    normalMap: textures.asphaltNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const addRoadSegment = (ax: number, az: number, bx: number, bz: number, width = 7.4) => {
    const len = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(4, Math.ceil(len / 14));
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const mx = ax + (bx - ax) * (t0 + t1) * 0.5;
      const mz = az + (bz - az) * (t0 + t1) * 0.5;
      const gy = Math.max(mapDef.waterLevel + 0.35, getGroundHeight(mapId, mx, mz, false) + 0.14);
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(width, len / steps + 0.45), roadMat);
      seg.rotation.x = -Math.PI / 2;
      seg.rotation.z = -Math.atan2(bx - ax, bz - az);
      seg.position.set(mx, gy, mz);
      seg.receiveShadow = true;
      group.add(seg);
      if (s % 4 === 1) {
        addStreetlight(mx + 4.4, mz, Math.atan2(bx - ax, bz - az));
      }
    }
  };
  addRoadSegment(-128, -92, 92, -96);
  addRoadSegment(-95, 72, 88, 42);
  addRoadSegment(-58, -28, -24, 98);
  addRoadSegment(92, -96, 88, 42);

  if (mapId === 'ironbridge') {
    const bridgeCenters = [
      { x: -62, z: -56 },
      { x: 0, z: 0 },
      { x: 64, z: 62 },
    ];
    for (const bc of bridgeCenters) {
      addBox(bc.x, 1.3, bc.z, 44, 0.5, 11.5, metalMat, true, false, true);
      addBox(bc.x, 1.8, bc.z - 5.4, 44, 1.15, 0.4, wallAccentMat, false, false);
      addBox(bc.x, 1.8, bc.z + 5.4, 44, 1.15, 0.4, wallAccentMat, false, false);
      [-16, 16].forEach((ox) => {
        addBox(bc.x + ox, -4, bc.z - 5, 1.2, 10, 1.2, wallAccentMat, false, false);
        addBox(bc.x + ox, -4, bc.z + 5, 1.2, 10, 1.2, wallAccentMat, false, false);
      });
      addStreetlight(bc.x - 10, bc.z - 5.2, 0);
      addStreetlight(bc.x + 10, bc.z + 5.2, Math.PI);
      lootAnchors.push({ x: bc.x, y: 1.9, z: bc.z, highTier: true });
    }
  }

  // Place POIs & upgraded accessible buildings
  for (const poi of mapDef.pois) {
    if (poi.kind === 'clocktower') {
      addAccessibleHouse(poi.x, poi.z, 10, 10, 4.2, 'clocktower');
      addAccessibleHouse(poi.x + 17, poi.z + 8, 8.5, 7, 3.4, 'house');
      addAccessibleHouse(poi.x - 16, poi.z + 10, 8, 7.5, 3.4, 'house');
      addSandbags(poi.x, poi.z + 9, 0);
    } else if (poi.kind === 'factory' || poi.kind === 'refinery') {
      addAccessibleHouse(poi.x, poi.z, 18, 12, 5.2, 'factory');
      addAccessibleHouse(poi.x - 18, poi.z + 14, 11, 9, 4.0, 'factory');
      const gy = getGroundHeight(mapId, poi.x + 18, poi.z - 8, false);
      for (let i = 0; i < 2; i++) {
        const tank = new THREE.Mesh(
          new THREE.CylinderGeometry(3.2, 3.2, 8.5, 18),
          metalMat
        );
        tank.position.set(poi.x + 16 + i * 8, gy + 4.25, poi.z - 8);
        tank.castShadow = true;
        tank.receiveShadow = true;
        group.add(tank);
        colliders.push({
          id: nextId('tank'),
          minX: tank.position.x - 3.2,
          maxX: tank.position.x + 3.2,
          minY: gy,
          maxY: gy + 8.5,
          minZ: tank.position.z - 3.2,
          maxZ: tank.position.z + 3.2,
          walkableTop: true,
        });
      }
    } else if (poi.kind === 'city' || poi.kind === 'shop') {
      addAccessibleHouse(poi.x - 12, poi.z - 10, 10, 8, 3.8, 'house');
      addAccessibleHouse(poi.x + 12, poi.z - 8, 9.5, 9, 4.2, 'house');
      addAccessibleHouse(poi.x - 8, poi.z + 13, 11, 8, 3.8, 'house');
      addAccessibleHouse(poi.x + 14, poi.z + 14, 9, 8, 3.6, 'house');
      addStreetlight(poi.x, poi.z, 0);
    } else if (poi.kind === 'military' || poi.kind === 'bunker') {
      addAccessibleHouse(poi.x, poi.z, 13, 9, 4.0, 'military');
      addAccessibleHouse(poi.x - 16, poi.z - 6, 10, 7.5, 3.6, 'military');
      addAccessibleHouse(poi.x + 16, poi.z + 10, 10, 7.5, 3.6, 'military');
      addSandbags(poi.x, poi.z + 8.5, 0);
      addSandbags(poi.x - 10, poi.z + 6, Math.PI * 0.25);
    } else if (poi.kind === 'hospital' || poi.kind === 'school' || poi.kind === 'police') {
      addAccessibleHouse(poi.x, poi.z, 16, 10, 4.4, poi.kind === 'hospital' ? 'hospital' : 'military');
      addAccessibleHouse(poi.x + 17, poi.z - 9, 9, 8, 3.6, 'house');
      addStreetlight(poi.x - 10, poi.z + 9, 0);
    } else if (poi.kind === 'village' || poi.kind === 'ruins') {
      addAccessibleHouse(poi.x - 9, poi.z - 8, 8.5, 7, 3.4, 'house');
      addAccessibleHouse(poi.x + 10, poi.z + 6, 8, 7, 3.4, 'house');
      addAccessibleHouse(poi.x - 4, poi.z + 14, 7.5, 6.5, 3.2, 'house');
    } else if (poi.kind === 'peak') {
      addAccessibleHouse(poi.x, poi.z, 9.5, 9.5, 3.6, 'military');
      addSandbags(poi.x + 8, poi.z + 6, -0.4);
      lootAnchors.push({ x: poi.x + 11, y: getGroundHeight(mapId, poi.x + 11, poi.z, false) + 0.1, z: poi.z, highTier: true });
    }

    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 + 0.5;
      const cx = poi.x + Math.cos(ang) * 20;
      const cz = poi.z + Math.sin(ang) * 20;
      const gy = getGroundHeight(mapId, cx, cz, false);
      if (gy > mapDef.waterLevel + 0.6) {
        addBox(cx, gy - 0.3, cz, 2.2, 1.8, 2.2, crateMat, true, false);
      }
    }

    const vx = poi.x + 24;
    const vz = poi.z + 6;
    const vy = getGroundHeight(mapId, vx, vz, false);
    if (vy > mapDef.waterLevel + 0.8) {
      vehicleAnchors.push({ x: vx, y: vy + 0.1, z: vz, rot: Math.random() * Math.PI * 2 });
    }
  }

  for (let i = 0; i < 48; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 18 + Math.random() * 145;
    const lx = Math.cos(a) * r;
    const lz = Math.sin(a) * r;
    const ly = getGroundHeight(mapId, lx, lz, false);
    if (ly > mapDef.waterLevel + 0.8) {
      lootAnchors.push({ x: lx, y: ly + 0.05, z: lz, highTier: Math.random() < 0.25 });
    }
  }

  // --- REALISTIC MULTI-BRANCH ALPHA-CUTOUT TREES ---
  addRealisticTrees(185, 14, 182, true);

  // --- WEATHERED BOULDERS ---
  const rockCount = 78;
  const rockGeo = new THREE.DodecahedronGeometry(1.6, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    color: mapDef.rockColor,
    normalMap: textures.concreteNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.94,
    metalness: 0.04,
  });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let placedRocks = 0;
  for (let i = 0; i < 320 && placedRocks < rockCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 18 + Math.random() * 176;
    const rx = Math.cos(a) * r;
    const rz = Math.sin(a) * r;
    const ry = getGroundHeight(mapId, rx, rz, false);
    if (ry < mapDef.waterLevel + 0.5) continue;
    const sc = 0.7 + Math.random() * 1.15;
    dummy.position.set(rx, ry + sc * 0.62, rz);
    dummy.rotation.set(Math.random(), Math.random() * Math.PI, Math.random());
    dummy.scale.set(sc * 1.25, sc * 0.82, sc);
    dummy.updateMatrix();
    rocks.setMatrixAt(placedRocks, dummy.matrix);
    placedRocks++;
  }
  rocks.count = placedRocks;
  rocks.computeBoundingSphere();
  group.add(rocks);

  // --- OFFSHORE SPAWN ISLAND (atmospheric BR staging island) ---
  const spawnX = -215;
  const spawnZ = 185;
  const spawnBase = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 30, 5.5, 18),
    new THREE.MeshStandardMaterial({ color: mapDef.sandColor, roughness: 0.94 })
  );
  spawnBase.position.set(spawnX, mapDef.waterLevel + 1.2, spawnZ);
  spawnBase.receiveShadow = true;
  group.add(spawnBase);
  const spawnDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(17, 19, 1.2, 18),
    concreteMat
  );
  spawnDeck.position.set(spawnX, mapDef.waterLevel + 4.3, spawnZ);
  spawnDeck.receiveShadow = true;
  group.add(spawnDeck);
  const spawnTower = new THREE.Mesh(new THREE.BoxGeometry(4, 9, 4), wallAccentMat);
  spawnTower.position.set(spawnX - 8, mapDef.waterLevel + 8.8, spawnZ - 6);
  spawnTower.castShadow = true;
  group.add(spawnTower);
  const spawnBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 22, 8),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.35 })
  );
  spawnBeacon.position.set(spawnX, mapDef.waterLevel + 15, spawnZ);
  group.add(spawnBeacon);

  // --- FUTURISTIC BLUE GLOWING VENDING MACHINES (FF Coins) ---
  const vendingScreenTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#0284c7');
      grad.addColorStop(0.5, '#0ea5e9');
      grad.addColorStop(1, '#0369a1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      // Subtle digital scanlines
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let y = 0; y < 256; y += 12) ctx.fillRect(0, y, 256, 2);

      // Outer glowing frame
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 8;
      ctx.strokeRect(14, 14, 228, 228);

      // Shopping cart icon
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(56, 76);
      ctx.lineTo(78, 76);
      ctx.lineTo(96, 152);
      ctx.lineTo(188, 152);
      ctx.lineTo(202, 98);
      ctx.lineTo(86, 98);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(108, 174, 12, 0, Math.PI * 2);
      ctx.arc(176, 174, 12, 0, Math.PI * 2);
      ctx.fill();

      // Golden coin badge inside cart
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(146, 122, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#713f12';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FF', 146, 123);

      // SHOP label
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '900 32px sans-serif';
      ctx.fillText('SHOP', 128, 218);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  })();

  const vmBodyMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.25,
    metalness: 0.78,
  });
  const vmTrimMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const vmScreenMat = new THREE.MeshBasicMaterial({ map: vendingScreenTex });
  const vmRingMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
  });
  const vmBeamMat = new THREE.MeshBasicMaterial({
    color: '#0ea5e9',
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const addVendingMachine = (x: number, z: number, rotY = 0) => {
    const gy = getGroundHeight(mapId, x, z, false);
    if (gy < mapDef.waterLevel + 0.6) return;
    const vg = new THREE.Group();
    vg.position.set(x, gy, z);
    vg.rotation.y = rotY;

    // Larger futuristic chassis
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.26, 1.55), vmBodyMat);
    base.position.y = 0.13;
    base.receiveShadow = true;

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.15, 1.28), vmBodyMat);
    body.position.y = 1.72;
    body.castShadow = true;
    body.receiveShadow = true;

    // Glowing front & back shopping-cart digital screens
    const frontScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.85), vmScreenMat);
    frontScreen.position.set(0, 1.98, 0.66);
    const backScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), vmScreenMat);
    backScreen.rotation.y = Math.PI;
    backScreen.position.set(0, 2.0, -0.66);

    // Side cyan glowing strips
    const leftStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.9, 1.34), vmTrimMat);
    leftStrip.position.set(-1.04, 1.75, 0);
    const rightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.9, 1.34), vmTrimMat);
    rightStrip.position.set(1.04, 1.75, 0);

    // Top illuminated sign bar
    const topper = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.34, 1.42), vmTrimMat);
    topper.position.y = 3.44;

    // Ground glowing beacon ring + vertical light column for long-range visibility
    const lightRing = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.85, 32), vmRingMat);
    lightRing.rotation.x = -Math.PI / 2;
    lightRing.position.y = 0.09;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.45, 14, 12, 1, true), vmBeamMat);
    beam.position.y = 7.4;

    vg.add(base, body, frontScreen, backScreen, leftStrip, rightStrip, topper, lightRing, beam);
    group.add(vg);
    vendingMachines.push({ x, y: gy, z });
  };

  // --- REVIVAL POINTS ---
  const addRevivalPoint = (x: number, z: number) => {
    const gy = getGroundHeight(mapId, x, z, false);
    if (gy < mapDef.waterLevel + 0.6) return;
    const rg = new THREE.Group();
    rg.position.set(x, gy, z);
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.6, 0.28, 24),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5, metalness: 0.5 })
    );
    pad.position.y = 0.14;
    pad.receiveShadow = true;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.16, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#10b981' })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.3;
    const heart = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45),
      new THREE.MeshBasicMaterial({ color: '#34d399' })
    );
    heart.position.y = 2.1;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.55, 16, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 8.2;
    rg.add(pad, ring, heart, beam);
    group.add(rg);
    revivalPoints.push({ x, y: gy, z });
  };

  // --- LAUNCH PADS ---
  const addLaunchPad = (x: number, z: number, dirX: number, dirZ: number) => {
    const gy = getGroundHeight(mapId, x, z, false);
    if (gy < mapDef.waterLevel + 0.6) return;
    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const lg = new THREE.Group();
    lg.position.set(x, gy, z);
    lg.rotation.y = Math.atan2(nx, nz);
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.28, 3.4),
      new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.65, roughness: 0.35 })
    );
    base.position.y = 0.14;
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.16, 2.8),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.45, roughness: 0.3 })
    );
    plate.position.set(0, 0.55, 0);
    plate.rotation.x = -0.35;
    lg.add(base, plate);
    group.add(lg);
    launchPads.push({ x, y: gy, z, dirX: nx, dirZ: nz });
  };

  // --- ZIPLINES ---
  const addZipline = (ax: number, az: number, bx: number, bz: number) => {
    const gay = getGroundHeight(mapId, ax, az, false);
    const gby = getGroundHeight(mapId, bx, bz, false);
    if (gay < mapDef.waterLevel + 0.5 || gby < mapDef.waterLevel + 0.5) return;
    const ay = gay + 5.2;
    const by = gby + 5.2;
    const postGeo = new THREE.CylinderGeometry(0.18, 0.26, 5.6, 8);
    const pA = new THREE.Mesh(postGeo, gunMetalMat);
    pA.position.set(ax, gay + 2.8, az);
    pA.castShadow = true;
    const pB = new THREE.Mesh(postGeo, gunMetalMat);
    pB.position.set(bx, gby + 2.8, bz);
    pB.castShadow = true;
    const barGeo = new THREE.BoxGeometry(1.1, 0.22, 0.3);
    const bA = new THREE.Mesh(barGeo, new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 }));
    bA.position.set(ax, ay, az);
    const bB = bA.clone();
    bB.position.set(bx, by, bz);
    const cableGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(ax, ay, az),
      new THREE.Vector3(bx, by, bz),
    ]);
    const cable = new THREE.Line(cableGeo, new THREE.LineBasicMaterial({ color: '#e2e8f0' }));
    group.add(pA, pB, bA, bB, cable);
    ziplines.push({ ax, ay: gay, az, bx, by: gby, bz });
  };

  // --- ARSENAL VAULTS ---
  const addArsenal = (x: number, z: number) => {
    const gy = getGroundHeight(mapId, x, z, false);
    if (gy < mapDef.waterLevel + 0.7) return;
    const ag = new THREE.Group();
    ag.position.set(x, gy, z);
    const vault = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 3.2, 4.4),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.32, metalness: 0.78 })
    );
    vault.position.y = 1.6;
    vault.castShadow = true;
    vault.receiveShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(5.72, 0.35, 4.52),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#b91c1c', emissiveIntensity: 0.55 })
    );
    stripe.position.y = 2.85;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.35, 0.25),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.75, roughness: 0.25 })
    );
    door.position.set(0, 1.18, 2.24);
    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.35, 18, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    marker.position.y = 12;
    ag.add(vault, stripe, door, marker);
    group.add(ag);
    colliders.push({
      id: nextId('arsenal'),
      minX: x - 2.8,
      maxX: x + 2.8,
      minY: gy,
      maxY: gy + 3.2,
      minZ: z - 2.2,
      maxZ: z + 2.2,
      walkableTop: true,
      isBuilding: true,
    });
    arsenals.push({ x, y: gy, z: z + 3.1 });
    lootAnchors.push({ x, y: gy + 0.15, z: z + 3.4, highTier: true });
    lootAnchors.push({ x: x - 1.3, y: gy + 0.15, z: z + 3.6, highTier: true });
    lootAnchors.push({ x: x + 1.3, y: gy + 0.15, z: z + 3.6, highTier: true });
  };

  // Populate tactical map structures from POIs
  mapDef.pois.forEach((poi, idx) => {
    if (idx % 2 === 0) addVendingMachine(poi.x + 11, poi.z - 12, Math.PI * 0.25);
    if (idx % 3 === 1) addRevivalPoint(poi.x - 14, poi.z + 18);
    if (idx === 0 || idx === 3 || idx === 6) addArsenal(poi.x - 20, poi.z - 16);
    if (idx === 1 || idx === 4) {
      addLaunchPad(poi.x + 18, poi.z + 18, -poi.x, -poi.z);
    }
  });
  if (mapDef.pois.length >= 4) {
    addZipline(mapDef.pois[0].x + 8, mapDef.pois[0].z + 8, mapDef.pois[1].x - 8, mapDef.pois[1].z - 8);
    addZipline(mapDef.pois[2].x + 8, mapDef.pois[2].z - 8, mapDef.pois[3].x - 8, mapDef.pois[3].z + 8);
  }
  if (mapDef.pois.length >= 6) {
    addZipline(mapDef.pois[4].x + 6, mapDef.pois[4].z + 6, mapDef.pois[5].x - 6, mapDef.pois[5].z - 6);
  }

  return {
    group,
    colliders,
    ramps,
    lootAnchors,
    vehicleAnchors,
    trainingTargets,
    supplyStations,
    vendingMachines,
    revivalPoints,
    ziplines,
    launchPads,
    arsenals,
    waterMesh,
    cloudGroup,
  };
}
