import * as THREE from 'three';
import {
  CHARACTERS,
  PETS,
  SKINS,
  VEHICLE_SPECS,
  WEAPON_MAP,
} from './catalog';
import { TextureBundle } from './textures';
import {
  CharacterDef,
  EmoteId,
  LoadoutSelection,
  PetId,
  VehicleType,
} from './types';

export interface RiggedCharacter {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  weaponMount: THREE.Group;
  parachuteGroup: THREE.Group;
  shieldMesh: THREE.Mesh;
  updateWeapon: (weaponId: string, skinId?: string) => void;
  setParachuteVisible: (visible: boolean, skinId?: string) => void;
  setShieldActive: (active: boolean) => void;
  setHighlighted: (highlighted: boolean) => void;
  animate: (
    dt: number,
    time: number,
    opts: {
      speed: number;
      grounded: boolean;
      crouch: boolean;
      prone: boolean;
      ads: boolean;
      shootKick: number;
      reloadFrac: number;
      freefall: boolean;
      parachuting: boolean;
      knocked: boolean;
      dead: boolean;
      inVehicle: boolean;
      idleLobby?: boolean;
      emote?: EmoteId;
    }
  ) => void;
}

/** Build a sculpted anatomical limb segment using LatheGeometry (zero primitive boxes!) */
function makeSculptedLimb(radii: [number, number][], mat: THREE.Material, radialSegs = 12): THREE.Mesh {
  const pts = radii.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Build a realistic sculpted hand with palm + 5 individual articulated fingers */
function makeDetailedHand(skinMat: THREE.Material, gloveMat: THREE.Material, isRight: boolean): THREE.Group {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), gloveMat);
  palm.scale.set(0.82, 1.05, 0.56);
  palm.position.set(0, -0.04, 0);
  hand.add(palm);

  // 4 curled fingers (index, middle, ring, pinky)
  const fingerLens = [0.068, 0.075, 0.068, 0.054];
  const fingerXs = isRight ? [0.032, 0.011, -0.011, -0.032] : [-0.032, -0.011, 0.011, 0.032];
  for (let i = 0; i < 4; i++) {
    const fGroup = new THREE.Group();
    fGroup.position.set(fingerXs[i], -0.078, 0.008);
    fGroup.rotation.x = 0.52;
    const fSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.011, fingerLens[i] * 0.55, 6), gloveMat);
    fSeg1.position.y = -fingerLens[i] * 0.25;
    const fSeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, fingerLens[i] * 0.45, 6), skinMat);
    fSeg2.position.set(0, -fingerLens[i] * 0.55, 0.012);
    fSeg2.rotation.x = 0.45;
    fGroup.add(fSeg1, fSeg2);
    hand.add(fGroup);
  }

  // Opposable thumb
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.058, 6), skinMat);
  thumb.position.set(isRight ? 0.042 : -0.042, -0.036, 0.025);
  thumb.rotation.set(0.35, 0, isRight ? -0.65 : 0.65);
  hand.add(thumb);

  return hand;
}

/** Build detailed sculpted human face with jaw, cheekbones, nose, lips, ears, and layered eyes */
function makeSculptedHead(
  charDef: CharacterDef,
  skinMat: THREE.Material,
  hairMat: THREE.Material,
  headgearSkin?: (typeof SKINS)[number],
  maskSkin?: (typeof SKINS)[number]
): THREE.Group {
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);

  // Tapered anatomical neck
  const neck = makeSculptedLimb(
    [
      [0.068, -0.05],
      [0.058, 0.02],
      [0.062, 0.085],
    ],
    skinMat,
    12
  );
  head.add(neck);

  // Sculpted cranium + tapered jawline
  const skullGeo = new THREE.SphereGeometry(0.132, 20, 18);
  const pos = skullGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    // Elongate vertically into realistic oval skull
    y *= 1.18;
    // Taper jaw below cheek level
    if (y < -0.02) {
      const t = Math.min(1, (-y - 0.02) / 0.14);
      x *= 1 - t * 0.34;
      if (z > 0) z += t * 0.024; // chin forward
      else z *= 1 - t * 0.25;
    }
    // Slight brow prominence
    if (y > 0.02 && y < 0.07 && z > 0.08) {
      z += 0.012;
    }
    // Slight cheekbones
    if (y > -0.04 && y < 0.02 && z > 0.04 && Math.abs(x) > 0.06) {
      x *= 1.07;
      z += 0.008;
    }
    pos.setXYZ(i, x, y, z);
  }
  skullGeo.computeVertexNormals();
  const skull = new THREE.Mesh(skullGeo, skinMat);
  skull.position.y = 0.2;
  skull.castShadow = true;
  head.add(skull);

  // Ears
  [-0.125, 0.125].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
    ear.scale.set(0.45, 1.15, 0.72);
    ear.position.set(ex, 0.195, -0.008);
    head.add(ear);
  });

  // Molded nose bridge & tip
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.062, 6), skinMat);
  nose.rotation.x = Math.PI * 0.62;
  nose.position.set(0, 0.188, 0.132);
  head.add(nose);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), skinMat);
  noseTip.position.set(0, 0.168, 0.145);
  head.add(noseTip);

  // Sculpted lips
  const lipMat = new THREE.MeshStandardMaterial({
    color: charDef.gender === 'female' ? '#a65d57' : '#9c665b',
    roughness: 0.45,
    metalness: 0.02,
  });
  const upperLip = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 10, Math.PI), lipMat);
  upperLip.rotation.z = Math.PI;
  upperLip.position.set(0, 0.136, 0.126);
  const lowerLip = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), lipMat);
  lowerLip.scale.set(1.3, 0.42, 0.65);
  lowerLip.position.set(0, 0.124, 0.126);
  head.add(upperLip, lowerLip);

  // Realistic layered eyes (sclera + iris + pupil + specular catchlight + eyebrow)
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#f3f4f6', roughness: 0.2 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: charDef.gender === 'female' ? '#3f6212' : '#422006',
    roughness: 0.15,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#0a0a0c' });
  const browMat = new THREE.MeshStandardMaterial({ color: charDef.hairColor, roughness: 0.85 });

  [-0.044, 0.044].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), scleraMat);
    sclera.scale.set(1.18, 0.72, 0.62);
    sclera.position.set(ex, 0.214, 0.118);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 8, 8), irisMat);
    iris.position.set(ex, 0.214, 0.129);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), pupilMat);
    pupil.position.set(ex, 0.214, 0.137);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.009, 0.016), browMat);
    brow.position.set(ex, 0.242, 0.124);
    brow.rotation.z = ex < 0 ? 0.09 : -0.09;
    head.add(sclera, iris, pupil, brow);
  });

  // Detailed layered hair matching character hairstyle
  if (!headgearSkin || headgearSkin.id === 'h_none' || headgearSkin.id === 'h_cap') {
    const capHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.141, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    capHair.scale.set(1.02, 1.08, 1.06);
    capHair.position.set(0, 0.228, -0.01);
    capHair.castShadow = true;
    head.add(capHair);

    if (charDef.hairStyle === 'swept' || charDef.hairStyle === 'short') {
      for (let s = -2; s <= 2; s++) {
        const lock = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 6), hairMat);
        lock.position.set(s * 0.04, 0.315, 0.075);
        lock.rotation.set(1.05, s * 0.18, s * 0.15);
        head.add(lock);
      }
    } else if (charDef.hairStyle === 'ponytail') {
      const tail = makeSculptedLimb(
        [
          [0.018, -0.22],
          [0.044, -0.1],
          [0.032, 0],
        ],
        hairMat,
        10
      );
      tail.position.set(0, 0.28, -0.14);
      tail.rotation.x = 0.45;
      head.add(tail);
    } else if (charDef.hairStyle === 'bob') {
      [-0.125, 0.125].forEach((side) => {
        const drape = makeSculptedLimb(
          [
            [0.025, -0.16],
            [0.048, -0.05],
            [0.038, 0.04],
          ],
          hairMat,
          8
        );
        drape.position.set(side, 0.22, -0.01);
        head.add(drape);
      });
    }
  }

  // Headgear
  if (headgearSkin && headgearSkin.id === 'h_cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: headgearSkin.primaryColor, roughness: 0.78 });
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.148, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      capMat
    );
    crown.position.set(0, 0.235, 0);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.152, 0.018, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
      new THREE.MeshStandardMaterial({ color: headgearSkin.accentColor, roughness: 0.6 })
    );
    brim.position.set(0, 0.265, 0.085);
    brim.rotation.x = 0.14;
    head.add(crown, brim);
  } else if (headgearSkin && headgearSkin.id === 'h_ops') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.162, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: headgearSkin.primaryColor, roughness: 0.42, metalness: 0.35 })
    );
    shell.position.set(0, 0.232, -0.005);
    shell.castShadow = true;
    const mount = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.055, 0.03),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.7 })
    );
    mount.position.set(0, 0.295, 0.148);
    head.add(shell, mount);
  } else if (headgearSkin && headgearSkin.id === 'h_visor') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.168, 18, 14),
      new THREE.MeshStandardMaterial({ color: headgearSkin.primaryColor, roughness: 0.32, metalness: 0.55 })
    );
    helm.position.set(0, 0.22, -0.005);
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.152, 16, 10, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.28, Math.PI * 0.28),
      new THREE.MeshStandardMaterial({
        color: headgearSkin.accentColor,
        emissive: headgearSkin.accentColor,
        emissiveIntensity: 0.28,
        roughness: 0.12,
        metalness: 0.9,
      })
    );
    visor.position.set(0, 0.22, 0.025);
    visor.rotation.y = Math.PI * 0.5;
    head.add(helm, visor);
  }

  // Lower-face tactical masks
  if (maskSkin && maskSkin.id === 'm_bandana') {
    const wrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.088, 0.1, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshStandardMaterial({ color: maskSkin.primaryColor, roughness: 0.85 })
    );
    wrap.position.set(0, 0.118, 0.03);
    head.add(wrap);
  } else if (maskSkin && maskSkin.id === 'm_respirator') {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 10),
      new THREE.MeshStandardMaterial({ color: maskSkin.primaryColor, roughness: 0.45, metalness: 0.4 })
    );
    core.scale.set(1.2, 0.72, 0.9);
    core.position.set(0, 0.125, 0.095);
    [-0.068, 0.068].forEach((fx) => {
      const filter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.03, 0.038, 10),
        new THREE.MeshStandardMaterial({ color: maskSkin.accentColor, roughness: 0.3, metalness: 0.65 })
      );
      filter.rotation.z = fx < 0 ? Math.PI * 0.38 : -Math.PI * 0.38;
      filter.position.set(fx, 0.115, 0.13);
      head.add(filter);
    });
    head.add(core);
  }

  return head;
}

/** Build detailed distinct 3D weapon models for all 59 weapons across 8 categories */
export function buildWeaponMesh(weaponId: string, skinId = 'w_standard', textures?: TextureBundle): THREE.Group {
  const def = WEAPON_MAP[weaponId] ?? WEAPON_MAP.m4a1;
  const skin = SKINS.find((s) => s.id === skinId && s.slot === 'weapon');
  const mainCol = skin && skin.id !== 'w_standard' ? skin.primaryColor : def.color;
  const accCol = skin && skin.id !== 'w_standard' ? skin.accentColor : def.accentColor;

  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: mainCol,
    map: textures?.gunMetal,
    normalMap: textures?.gunMetalNormal,
    roughness: 0.34,
    metalness: 0.78,
  });
  const polymerMat = new THREE.MeshStandardMaterial({
    color: '#181b1f',
    roughness: 0.78,
    metalness: 0.12,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#7c4e2a',
    map: textures?.wood,
    normalMap: textures?.woodNormal,
    roughness: 0.68,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accCol,
    roughness: 0.28,
    metalness: 0.58,
    emissive: accCol,
    emissiveIntensity: skin?.rarity === 'legendary' ? 0.22 : 0.03,
  });

  // Melee distinctive silhouettes
  if (def.category === 'melee') {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.16, 8), polymerMat);
    grip.rotation.x = Math.PI / 2;
    group.add(grip);
    if (def.id === 'pan') {
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.132, 0.038, 18), metalMat);
      dish.position.set(0, 0, 0.22);
      group.add(dish);
    } else if (def.id === 'katana') {
      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 12), accentMat);
      tsuba.rotation.x = Math.PI / 2;
      tsuba.position.z = 0.09;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.03, 0.72), metalMat);
      blade.position.set(0, 0.012, 0.45);
      blade.rotation.x = -0.05;
      group.add(tsuba, blade);
    } else if (def.id === 'bat') {
      const shaft = makeSculptedLimb(
        [
          [0.018, 0.08],
          [0.022, 0.28],
          [0.036, 0.62],
          [0.028, 0.68],
        ],
        metalMat,
        12
      );
      shaft.rotation.x = Math.PI / 2;
      group.add(shaft);
    } else if (def.id === 'scythe') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.85, 8), polymerMat);
      pole.rotation.x = Math.PI / 2;
      pole.position.z = 0.35;
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 6, 12, Math.PI * 0.85), accentMat);
      crescent.position.set(0, 0.14, 0.68);
      crescent.rotation.y = Math.PI / 2;
      group.add(pole, crescent);
    } else {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.02), accentMat);
      guard.position.z = 0.09;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, def.id === 'machete' || def.id === 'parang' ? 0.058 : 0.038, def.id === 'combat_knife' ? 0.26 : 0.46),
        metalMat
      );
      blade.position.z = def.id === 'combat_knife' ? 0.22 : 0.32;
      group.add(guard, blade);
    }
    return group;
  }

  // Pistols
  if (def.category === 'pistol') {
    const buildSingle = (ox: number) => {
      const g = new THREE.Group();
      g.position.x = ox;
      const slideLen = def.id === 'deagle' || def.id === 'm500' ? 0.28 : 0.22;
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.052, slideLen), metalMat);
      slide.position.set(0, 0.04, slideLen * 0.4);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.052), def.woodStock ? woodMat : polymerMat);
      grip.position.set(0, -0.035, 0);
      grip.rotation.x = 0.2;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 8), polymerMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.04, slideLen * 0.8 + 0.04);
      g.add(slide, grip, barrel);
      if (def.id === 'm500') {
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.14, 10), polymerMat);
        sc.rotation.x = Math.PI / 2;
        sc.position.set(0, 0.082, 0.09);
        g.add(sc);
      }
      if (def.id === 'mini_uzi') {
        const mag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.13, 0.04), accentMat);
        mag.position.set(0, -0.09, 0.01);
        g.add(mag);
      }
      return g;
    };
    group.add(buildSingle(0));
    if (def.dual) group.add(buildSingle(-0.24));
    return group;
  }

  // Crossbow special silhouette
  if (def.id === 'crossbow') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.62), polymerMat);
    stock.position.set(0, 0.02, 0.15);
    const prod = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.05), accentMat);
    prod.position.set(0, 0.05, 0.42);
    const stringLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.28, 0.05, 0.42),
        new THREE.Vector3(0, 0.05, 0.16),
        new THREE.Vector3(0.28, 0.05, 0.42),
      ]),
      new THREE.LineBasicMaterial({ color: '#e2e8f0' })
    );
    group.add(stock, prod, stringLine);
    return group;
  }

  // Rotary grenade launcher MGL140 / M79 / RGS50
  if (def.category === 'special') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.46), metalMat);
    body.position.set(0, 0.03, 0.14);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.42, 12), polymerMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, 0.46);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.24), def.woodStock ? woodMat : polymerMat);
    stock.position.set(0, 0, -0.18);
    group.add(body, barrel, stock);
    if (def.id === 'mgl140') {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.15, 10), accentMat);
      drum.rotation.x = Math.PI / 2;
      drum.position.set(0, 0.01, 0.22);
      group.add(drum);
    }
    return group;
  }

  // Rifles, SMGs, Shotguns, Snipers, LMGs
  const bodyLen =
    def.category === 'sniper' ? 0.68 : def.category === 'lmg' ? 0.62 : def.category === 'smg' ? 0.34 : 0.48;
  const barrelLen =
    def.category === 'sniper' ? 0.48 : def.category === 'lmg' ? 0.36 : def.category === 'shotgun' ? 0.34 : def.category === 'smg' ? 0.17 : 0.28;
  const stockMat = def.woodStock ? woodMat : polymerMat;

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.092, bodyLen), metalMat);
  receiver.position.set(0, 0.03, bodyLen * 0.22);
  receiver.castShadow = true;
  group.add(receiver);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.02, bodyLen * 0.78), accentMat);
  rail.position.set(0, 0.082, bodyLen * 0.24);
  group.add(rail);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, barrelLen, 10), polymerMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.04, bodyLen * 0.7 + barrelLen * 0.45);
  group.add(barrel);

  // Handguard
  const handguard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.034, bodyLen * 0.42, 8),
    def.woodStock ? woodMat : polymerMat
  );
  handguard.rotation.x = Math.PI / 2;
  handguard.position.set(0, 0.03, bodyLen * 0.62);
  group.add(handguard);

  // Buttstock
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.085, 0.24), stockMat);
  stock.position.set(0, 0.008, -0.18);
  stock.rotation.x = 0.06;
  group.add(stock);

  // Pistol grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.125, 0.052), stockMat);
  grip.position.set(0, -0.05, 0.0);
  grip.rotation.x = 0.24;
  group.add(grip);

  // Distinct magazines (drum, helical, curved AK, box LMG, top P90)
  if (def.id === 'thompson') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.055, 14), polymerMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, -0.05, bodyLen * 0.35);
    group.add(drum);
  } else if (def.id === 'bizon') {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.28, 10), polymerMat);
    cyl.rotation.x = Math.PI / 2;
    cyl.position.set(0, -0.025, bodyLen * 0.6);
    group.add(cyl);
  } else if (def.id === 'p90') {
    const topMag = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.032, 0.26), accentMat);
    topMag.position.set(0, 0.095, bodyLen * 0.35);
    group.add(topMag);
  } else if (def.category === 'lmg') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.12), accentMat);
    box.position.set(0, -0.07, bodyLen * 0.34);
    group.add(box);
  } else if (def.category !== 'shotgun') {
    const mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.034, def.category === 'sniper' ? 0.095 : 0.165, 0.056),
      accentMat
    );
    mag.position.set(0, -0.085, bodyLen * 0.36);
    mag.rotation.x = def.id === 'ak47' || def.id === 'an94' ? 0.32 : 0.14;
    group.add(mag);
  }

  // Sniper / DMR / VSS optic scope
  if (def.category === 'sniper' || def.id === 'vss' || def.id === 'xm8' || def.id === 'aug') {
    const scLen = def.category === 'sniper' ? 0.24 : 0.14;
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, scLen, 12), polymerMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.124, bodyLen * 0.24);
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.015, 12),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.92 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.124, bodyLen * 0.24 + scLen * 0.5);
    group.add(scope, lens);
  }

  // Silencer on VSS / MAC10 / VSK94
  if (def.id === 'vss' || def.id === 'mac10' || def.id === 'vsk94') {
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 10), polymerMat);
    sup.rotation.x = Math.PI / 2;
    sup.position.set(0, 0.04, bodyLen * 0.7 + barrelLen + 0.04);
    group.add(sup);
  }

  // Akimbo double vector visual companion
  if (def.dual) {
    const clone = group.clone();
    clone.position.x = -0.26;
    group.add(clone);
  }

  return group;
}

export function buildParachute(skinId = 'p_std'): THREE.Group {
  const skin = SKINS.find((s) => s.id === skinId && s.slot === 'parachute') ?? SKINS.find((s) => s.id === 'p_std')!;
  const group = new THREE.Group();

  const canopyMat = new THREE.MeshStandardMaterial({
    color: skin.primaryColor,
    roughness: 0.68,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: skin.accentColor,
    roughness: 0.68,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const arch = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.3, 2.2, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    canopyMat
  );
  arch.rotation.z = Math.PI / 2;
  arch.position.y = 2.6;
  arch.scale.set(0.65, 1, 1);
  arch.castShadow = true;
  group.add(arch);

  const centerBand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.32, 2.32, 0.65, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    stripeMat
  );
  centerBand.rotation.z = Math.PI / 2;
  centerBand.position.y = 2.6;
  centerBand.scale.set(0.65, 1, 1);
  group.add(centerBand);

  const lineMat = new THREE.LineBasicMaterial({ color: '#e2e8f0' });
  [
    [-1.0, 3.85, -1.5],
    [1.0, 3.85, -1.5],
    [-1.0, 3.85, 1.5],
    [1.0, 3.85, 1.5],
  ].forEach(([ax, ay, az]) => {
    group.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(ax > 0 ? 0.22 : -0.22, 1.4, 0),
          new THREE.Vector3(ax, ay, az),
        ]),
        lineMat
      )
    );
  });
  return group;
}

/** Realistic Anatomically Sculpted Human Character Builder */
export function buildCharacter(
  charDef: CharacterDef,
  loadout?: Partial<LoadoutSelection>,
  textures?: TextureBundle,
  isEnemy = false,
  isAlly = false
): RiggedCharacter {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  if (textures) {
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 1.22),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.56,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.025;
    group.add(shadowPlane);
  }

  const outfitSkin = SKINS.find((s) => s.id === loadout?.outfitSkinId && (s.slot === 'outfit' || s.slot === 'bundle'));
  const headgearSkin = SKINS.find((s) => s.id === loadout?.headgearSkinId && s.slot === 'headgear');
  const maskSkin = SKINS.find((s) => s.id === loadout?.maskSkinId && s.slot === 'mask');
  const packSkin = SKINS.find((s) => s.id === loadout?.backpackSkinId && s.slot === 'backpack');
  const shoeSkin = SKINS.find((s) => s.id === loadout?.shoesSkinId && s.slot === 'shoes');

  const suitCol = outfitSkin && outfitSkin.id !== 'o_standard' ? outfitSkin.primaryColor : charDef.primaryColor;
  const trimCol = isEnemy
    ? '#dc2626'
    : isAlly
    ? '#0ea5e9'
    : outfitSkin && outfitSkin.id !== 'o_standard'
    ? outfitSkin.accentColor
    : charDef.secondaryColor;

  const suitMat = new THREE.MeshStandardMaterial({
    color: suitCol,
    map: textures?.fabric,
    normalMap: textures?.fabricNormal,
    roughness: 0.82,
    metalness: 0.06,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: '#1b2026',
    map: textures?.fabric,
    normalMap: textures?.fabricNormal,
    roughness: 0.62,
    metalness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimCol,
    roughness: 0.38,
    metalness: 0.48,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: charDef.skinTone,
    map: textures?.skin,
    normalMap: textures?.skinNormal,
    roughness: 0.58,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: charDef.hairColor,
    roughness: 0.78,
    metalness: 0.05,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: '#1c1f24',
    roughness: 0.72,
    metalness: 0.14,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: shoeSkin && shoeSkin.id !== 's_std' ? shoeSkin.primaryColor : '#1f1c19',
    roughness: 0.76,
    metalness: 0.12,
  });

  // Sculpted articulated legs (thigh + knee + calf + laced boot)
  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.92, 0);

    const thigh = makeSculptedLimb(
      [
        [0.068, -0.44],
        [0.095, -0.24],
        [0.104, -0.06],
        [0.09, 0.02],
      ],
      suitMat,
      14
    );
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.44, 0);
    leg.add(shin);

    // Sculpted knee pad
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), vestMat);
    kneePad.scale.set(0.95, 0.9, 0.75);
    kneePad.position.set(0, 0.0, 0.032);
    shin.add(kneePad);

    const calf = makeSculptedLimb(
      [
        [0.048, -0.36],
        [0.072, -0.16],
        [0.066, 0],
      ],
      suitMat,
      14
    );
    shin.add(calf);

    // Sculpted boot with rubber tread sole
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.11, 10), bootMat);
    ankle.position.set(0, -0.37, 0);
    const vamp = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 8), bootMat);
    vamp.scale.set(0.92, 0.65, 1.85);
    vamp.position.set(0, -0.435, 0.055);
    vamp.castShadow = true;
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.024, 0.24),
      new THREE.MeshStandardMaterial({ color: '#0f1115', roughness: 0.92 })
    );
    sole.position.set(0, -0.47, 0.055);
    shin.add(ankle, vamp, sole);

    return { leg, shin };
  };
  const { leg: leftLeg, shin: leftShin } = makeLeg(-0.115);
  const { leg: rightLeg, shin: rightShin } = makeLeg(0.115);
  bodyPivot.add(leftLeg, rightLeg);

  // Drop-leg tactical holster on right thigh
  const holster = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.095), vestMat);
  holster.position.set(0.1, -0.2, 0.01);
  rightLeg.add(holster);

  // Sculpted Torso (pelvis, tapered athletic waist, broad chest, plate carrier)
  const torso = new THREE.Group();
  torso.position.set(0, 0.92, 0);
  bodyPivot.add(torso);

  const isFemale = charDef.gender === 'female';
  const chestShape = makeSculptedLimb(
    [
      [0.145, -0.02], // hips
      [isFemale ? 0.12 : 0.14, 0.12], // waist
      [isFemale ? 0.155 : 0.185, 0.36], // ribs / lats
      [isFemale ? 0.168 : 0.2, 0.5], // upper chest
      [0.095, 0.62], // collarbone
    ],
    suitMat,
    18
  );
  chestShape.scale.set(1.12, 1.0, 0.72);
  torso.add(chestShape);

  // Tactical belt + brass buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.166, 0.068, 16), vestMat);
  belt.scale.set(1.12, 1, 0.76);
  belt.position.y = 0.04;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.048, 0.024), trimMat);
  buckle.position.set(0, 0.04, 0.126);
  torso.add(belt, buckle);

  // Contoured Plate Carrier Armor Vest with MOLLE magazine pouches
  const plateF = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.055), vestMat);
  plateF.position.set(0, 0.36, 0.125);
  plateF.castShadow = true;
  const plateB = plateF.clone();
  plateB.position.z = -0.125;
  torso.add(plateF, plateB);

  [-0.085, 0, 0.085].forEach((px) => {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.105, 0.036), suitMat);
    pouch.position.set(px, 0.24, 0.162);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.024, 0.038), trimMat);
    flap.position.set(px, 0.292, 0.164);
    torso.add(pouch, flap);
  });

  // Shoulder straps connecting vest front & back
  [-0.12, 0.12].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.06, 0.27), vestMat);
    strap.position.set(sx, 0.54, 0);
    torso.add(strap);
  });

  // Rounded tactical backpack with sleeping roll
  const packMat = new THREE.MeshStandardMaterial({
    color: packSkin && packSkin.id !== 'b_std' ? packSkin.primaryColor : '#363d44',
    map: textures?.fabric,
    roughness: 0.78,
  });
  const backpack = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), packMat);
  backpack.scale.set(0.86, 1.15, 0.56);
  backpack.position.set(0, 0.36, -0.185);
  backpack.castShadow = true;
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 10), trimMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.52, -0.2);
  torso.add(backpack, bedroll);

  // Sculpted Realistic Human Head
  const head = makeSculptedHead(charDef, skinMat, hairMat, headgearSkin, maskSkin);
  torso.add(head);

  // Sculpted Articulated Arms + Forearms + 5-finger hands
  const makeArm = (xOffset: number, isRight: boolean) => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 0.51, 0);

    // Rounded deltoid shoulder cap
    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), suitMat);
    deltoid.position.set(0, -0.02, 0);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), trimMat);
    pad.position.set(xOffset > 0 ? 0.01 : -0.01, -0.005, 0);
    pad.rotation.z = xOffset > 0 ? -0.45 : 0.45;
    arm.add(deltoid, pad);

    const bicep = makeSculptedLimb(
      [
        [0.05, -0.28],
        [0.064, -0.14],
        [0.066, -0.02],
      ],
      suitMat,
      12
    );
    arm.add(bicep);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.28, 0);
    arm.add(forearm);

    const foreMesh = makeSculptedLimb(
      [
        [0.036, -0.25],
        [0.048, -0.09],
        [0.05, 0],
      ],
      skinMat,
      12
    );
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.06, 10), gloveMat);
    cuff.position.y = -0.23;
    forearm.add(foreMesh, cuff);

    const hand = makeDetailedHand(skinMat, gloveMat, isRight);
    hand.position.y = -0.25;
    forearm.add(hand);

    return { arm, forearm };
  };
  const { arm: leftArm, forearm: leftForearm } = makeArm(-0.245, false);
  const { arm: rightArm, forearm: rightForearm } = makeArm(0.245, true);
  torso.add(leftArm, rightArm);

  // Weapon mount right in the right hand
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.31, 0.06);
  weaponMount.rotation.x = Math.PI / 2;
  rightForearm.add(weaponMount);

  let currentWeaponId = loadout?.lobbyWeaponId ?? 'm4a1';
  let currentWeaponSkin = loadout?.weaponSkinId ?? 'w_standard';
  let weaponObj = buildWeaponMesh(currentWeaponId, currentWeaponSkin, textures);
  weaponMount.add(weaponObj);

  let currentChuteSkin = loadout?.parachuteSkinId ?? 'p_std';
  let parachuteGroup = buildParachute(currentChuteSkin);
  parachuteGroup.visible = false;
  group.add(parachuteGroup);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 18, 14),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.2,
      wireframe: true,
      depthWrite: false,
    })
  );
  shieldMesh.position.y = 1.0;
  shieldMesh.visible = false;
  group.add(shieldMesh);

  let highlightActive = false;

  return {
    group,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    weaponMount,
    parachuteGroup,
    shieldMesh,
    updateWeapon(weaponId: string, skinId?: string) {
      const targetSkin = skinId ?? currentWeaponSkin;
      if (weaponId === currentWeaponId && targetSkin === currentWeaponSkin) return;
      currentWeaponId = weaponId;
      currentWeaponSkin = targetSkin;
      weaponMount.remove(weaponObj);
      weaponObj = buildWeaponMesh(weaponId, targetSkin, textures);
      weaponMount.add(weaponObj);
    },
    setParachuteVisible(visible: boolean, skinId?: string) {
      if (skinId && skinId !== currentChuteSkin) {
        currentChuteSkin = skinId;
        group.remove(parachuteGroup);
        parachuteGroup = buildParachute(skinId);
        group.add(parachuteGroup);
      }
      parachuteGroup.visible = visible;
    },
    setShieldActive(active: boolean) {
      shieldMesh.visible = active;
    },
    setHighlighted(highlighted: boolean) {
      if (highlightActive === highlighted) return;
      highlightActive = highlighted;
      if (highlighted) {
        suitMat.emissive.set('#ef4444');
        suitMat.emissiveIntensity = 0.55;
      } else {
        suitMat.emissive.set('#000000');
        suitMat.emissiveIntensity = 0;
      }
    },
    animate(dt, time, opts) {
      if (shieldMesh.visible) shieldMesh.rotation.y += dt * 1.4;

      if (opts.dead) {
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, -Math.PI / 2, 10, dt);
        bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 0.14, 10, dt);
        return;
      }

      if (opts.knocked) {
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0.52, 8, dt);
        bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, -0.34, 8, dt);
        leftLeg.rotation.x = 0.8; leftShin.rotation.x = 0.7;
        rightLeg.rotation.x = 0.9; rightShin.rotation.x = 0.55;
        return;
      }

      if (opts.freefall) {
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 1.15, 6, dt);
        bodyPivot.position.y = 0.35;
        leftArm.rotation.set(-0.5, 0, 0.85); rightArm.rotation.set(-0.5, 0, -0.85);
        leftForearm.rotation.x = -0.3; rightForearm.rotation.x = -0.3;
        leftLeg.rotation.x = 0.25 + Math.sin(time * 12) * 0.1;
        rightLeg.rotation.x = 0.25 - Math.sin(time * 12) * 0.1;
        return;
      }

      if (opts.parachuting) {
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0.1, 6, dt);
        bodyPivot.position.y = 0;
        leftArm.rotation.set(-2.3, 0, 0.32); rightArm.rotation.set(-2.3, 0, -0.32);
        leftForearm.rotation.x = -0.5; rightForearm.rotation.x = -0.5;
        leftLeg.rotation.x = 0.18; rightLeg.rotation.x = 0.24;
        parachuteGroup.rotation.z = Math.sin(time * 1.8) * 0.05;
        return;
      }

      if (opts.inVehicle) {
        bodyPivot.rotation.x = 0;
        bodyPivot.position.y = -0.35;
        leftLeg.rotation.x = -1.25; leftShin.rotation.x = 1.15;
        rightLeg.rotation.x = -1.25; rightShin.rotation.x = 1.15;
        leftArm.rotation.set(-0.9, 0, 0.22); rightArm.rotation.set(-0.9, 0, -0.22);
        return;
      }

      // === Lobby idle & playable Emotes ===
      if (opts.idleLobby) {
        bodyPivot.rotation.x = 0;
        bodyPivot.position.y = 0;
        torso.position.y = 0.92 + Math.sin(time * 2.1) * 0.012;
        head.rotation.y = Math.sin(time * 0.65) * 0.08;
        leftLeg.rotation.set(0, -0.05, 0.03);
        rightLeg.rotation.set(0, 0.05, -0.03);
        leftShin.rotation.x = 0; rightShin.rotation.x = 0;

        if (opts.emote === 'wave') {
          leftArm.rotation.set(-2.45, 0.2, 0.28 + Math.sin(time * 9) * 0.28);
          leftForearm.rotation.set(-0.5, 0, Math.sin(time * 9) * 0.35);
          rightArm.rotation.set(-0.5, -0.15, -0.1);
          rightForearm.rotation.set(-0.6, 0, 0);
        } else if (opts.emote === 'salute') {
          leftArm.rotation.set(-0.18, 0, 0.14);
          leftForearm.rotation.set(-0.2, 0, 0);
          rightArm.rotation.set(-1.75, -0.2, -0.45);
          rightForearm.rotation.set(-1.35, 0.2, 0.3);
        } else if (opts.emote === 'victory') {
          torso.position.y = 0.94 + Math.abs(Math.sin(time * 4)) * 0.035;
          leftArm.rotation.set(-2.2, 0, 0.45);
          rightArm.rotation.set(-2.2, 0, -0.45);
          leftForearm.rotation.set(-0.65, 0, -0.25);
          rightForearm.rotation.set(-0.65, 0, 0.25);
        } else if (opts.emote === 'inspect') {
          torso.rotation.y = Math.sin(time * 1.4) * 0.14;
          rightArm.rotation.set(-1.25, -0.25 + Math.sin(time * 2.2) * 0.16, 0.05);
          rightForearm.rotation.set(-0.75, 0.35, 0);
          leftArm.rotation.set(-1.15, 0.42, -0.15);
          leftForearm.rotation.set(-0.65, 0, 0);
        } else {
          torso.rotation.y = Math.sin(time * 0.85) * 0.05;
          rightArm.rotation.set(-0.55, -0.22, -0.14);
          rightForearm.rotation.set(-0.78, 0.15, 0);
          leftArm.rotation.set(-0.48, 0.38, 0.1);
          leftForearm.rotation.set(-0.82, -0.25, 0);
        }
        return;
      }

      // Grounded combat locomotion
      let targetBodyX = 0;
      let targetBodyY = 0;
      if (opts.prone) {
        targetBodyX = Math.PI * 0.46;
        targetBodyY = 0.16;
      } else if (opts.crouch) {
        targetBodyY = -0.26;
      }
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, targetBodyX, 12, dt);
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, targetBodyY, 12, dt);

      const moveFactor = Math.min(1, opts.speed / 6.5);
      const runFreq = opts.speed > 7 ? 12.2 : 9.4;
      const swing = Math.sin(time * runFreq) * 0.65 * moveFactor;

      if (!opts.grounded) {
        leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, -0.45, 10, dt);
        leftShin.rotation.x = 0.55;
        rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, 0.32, 10, dt);
        rightShin.rotation.x = 0.3;
      } else if (opts.crouch) {
        leftLeg.rotation.x = swing * 0.52 - 0.55;
        leftShin.rotation.x = 0.85;
        rightLeg.rotation.x = -swing * 0.52 - 0.55;
        rightShin.rotation.x = 0.85;
      } else {
        leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, swing, 14, dt);
        leftShin.rotation.x = Math.max(0, -swing * 0.9);
        rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, -swing, 14, dt);
        rightShin.rotation.x = Math.max(0, swing * 0.9);
      }

      torso.position.y = 0.92 + Math.abs(Math.sin(time * runFreq)) * 0.04 * moveFactor;
      torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, opts.crouch ? 0.25 : 0.07 * moveFactor, 10, dt);

      const aimPitch = opts.ads ? -1.18 : -0.96;
      const reloadDip = opts.reloadFrac > 0 ? Math.sin(opts.reloadFrac * Math.PI) * 0.52 : 0;
      rightArm.rotation.set(aimPitch + opts.shootKick * 0.48 + reloadDip, -0.1, 0.05);
      rightForearm.rotation.set(-0.42 + opts.shootKick * 0.16, 0.12, 0);
      leftArm.rotation.set(aimPitch + 0.06 + reloadDip * 0.5, 0.52, -0.15);
      leftForearm.rotation.set(-0.52, -0.2, 0);
    },
  };
}

export interface PetRig {
  group: THREE.Group;
  animate: (time: number, moving: boolean) => void;
}

export function buildPet(petId: PetId, skinId = 'pet_std'): PetRig {
  const def = PETS.find((p) => p.id === petId) ?? PETS[0];
  const skin = SKINS.find((s) => s.id === skinId && s.slot === 'pet');
  const bodyCol = skin && skin.id !== 'pet_std' ? skin.primaryColor : def.bodyColor;
  const accCol = skin && skin.id !== 'pet_std' ? skin.accentColor : def.accentColor;

  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.72, metalness: 0.06 });
  const accMat = new THREE.MeshStandardMaterial({ color: accCol, roughness: 0.35, metalness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: def.eyeColor, emissive: def.eyeColor, emissiveIntensity: 0.25 });

  if (petId === 'falcon') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bodyMat);
    body.scale.set(0.85, 0.78, 1.45);
    body.position.y = 1.65;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), accMat);
    head.position.set(0, 1.72, 0.22);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 8), new THREE.MeshStandardMaterial({ color: '#f59e0b' }));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.7, 0.34);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.24), bodyMat);
    wingL.position.set(-0.35, 1.68, 0.02);
    const wingR = wingL.clone(); wingR.position.x = 0.35;
    group.add(body, head, beak, wingL, wingR);
    return {
      group,
      animate(time, moving) {
        const flap = Math.sin(time * (moving ? 11 : 5)) * 0.42;
        wingL.rotation.z = flap; wingR.rotation.z = -flap;
        group.position.y = Math.sin(time * 2.5) * 0.14;
      },
    };
  }

  if (petId === 'robot') {
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), bodyMat);
    core.position.y = 1.25;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 10, 24), accMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.25;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.06), eyeMat);
    eye.position.set(0, 1.28, 0.19);
    group.add(core, ring, eye);
    return {
      group,
      animate(time) {
        core.position.y = 1.25 + Math.sin(time * 3.5) * 0.08;
        ring.position.y = core.position.y;
        ring.rotation.z = time * 1.8;
        eye.position.y = core.position.y + 0.02;
      },
    };
  }

  // Sculpted organic Dog / Cat quadruped
  const h = petId === 'cat' ? 0.34 : 0.44;
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bodyMat);
  torso.scale.set(0.85, 0.78, 1.55);
  torso.position.y = h;
  torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), bodyMat);
  head.position.set(0, h + 0.16, 0.25);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), accMat);
  snout.scale.set(0.85, 0.72, 1.2);
  snout.position.set(0, h + 0.12, 0.36);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.12, 8), accMat);
  earL.position.set(-0.075, h + 0.28, 0.23);
  const earR = earL.clone(); earR.position.x = 0.075;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 16), accMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, h + 0.08, 0.18);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.038, 0.28, 8), accMat);
  tail.position.set(0, h + 0.1, -0.32);
  tail.rotation.x = 0.65;
  const legGeo = new THREE.CylinderGeometry(0.036, 0.028, h - 0.06, 8);
  const legs = [
    [-0.095, 0.15],
    [0.095, 0.15],
    [-0.095, -0.15],
    [0.095, -0.15],
  ].map(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, bodyMat);
    leg.position.set(lx, (h - 0.06) * 0.5, lz);
    group.add(leg);
    return leg;
  });
  group.add(torso, head, snout, earL, earR, collar, tail);
  return {
    group,
    animate(time, moving) {
      tail.rotation.y = Math.sin(time * 9) * 0.42;
      const swing = moving ? Math.sin(time * 13) * 0.4 : 0;
      legs[0].rotation.x = swing; legs[3].rotation.x = swing;
      legs[1].rotation.x = -swing; legs[2].rotation.x = -swing;
    },
  };
}

export function buildVehicle(type: VehicleType): { group: THREE.Group; wheels: THREE.Object3D[] } {
  const spec = VEHICLE_SPECS[type];
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: spec.color,
    roughness: type === 'sports' ? 0.18 : 0.42,
    metalness: type === 'sports' ? 0.68 : 0.35,
    clearcoat: type === 'sports' ? 0.9 : 0.3,
    clearcoatRoughness: 0.15,
  });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.08, metalness: 0.92 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.92, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.88 });
  const lightMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#facc15', emissiveIntensity: 0.65 });

  const makeWheel = (x: number, y: number, z: number, r = 0.46, w = 0.32) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), tireMat);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, hub);
    group.add(wg);
    wheels.push(wg);
  };

  if (type === 'motorcycle') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 1.85), bodyMat);
    frame.position.y = 0.78; frame.castShadow = true;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.8), tireMat);
    seat.position.set(0, 1.06, -0.2);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.07), rimMat);
    handle.position.set(0, 1.24, 0.62);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.1, 10), lightMat);
    lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 1.02, 0.96);
    group.add(frame, seat, handle, lamp);
    makeWheel(0, 0.42, 0.84, 0.42, 0.22);
    makeWheel(0, 0.42, -0.84, 0.42, 0.24);
    return { group, wheels };
  }

  const width = type === 'military' ? 2.6 : type === 'sports' ? 2.1 : 2.2;
  const length = type === 'military' ? 5.6 : type === 'pickup' ? 4.8 : 4.2;
  const chassisH = type === 'sports' ? 0.64 : type === 'military' ? 1.15 : 0.9;
  const clearance = type === 'sports' ? 0.32 : 0.55;

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, chassisH, length), bodyMat);
  chassis.position.y = clearance + chassisH * 0.5;
  chassis.castShadow = true; chassis.receiveShadow = true;
  group.add(chassis);

  const cabLen = type === 'pickup' ? length * 0.44 : length * 0.58;
  const cabH = type === 'sports' ? 0.48 : 0.84;
  const cabZ = type === 'pickup' ? 0.55 : -0.15;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, cabH, cabLen), bodyMat);
  cabin.position.set(0, clearance + chassisH + cabH * 0.5, cabZ);
  cabin.castShadow = true;
  group.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.8, cabH * 0.72, cabLen * 0.94), glassMat);
  windshield.position.set(0, clearance + chassisH + cabH * 0.48, cabZ + 0.05);
  group.add(windshield);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.22, 0.24), tireMat);
  bumper.position.set(0, clearance + 0.14, length * 0.5);
  group.add(bumper);

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.1), lightMat);
  hlL.position.set(-width * 0.32, clearance + chassisH * 0.6, length * 0.5 + 0.02);
  const hlR = hlL.clone(); hlR.position.x = width * 0.32;
  group.add(hlL, hlR);

  const wr = type === 'sports' ? 0.42 : type === 'military' ? 0.62 : 0.5;
  makeWheel(-width * 0.5, wr, length * 0.32, wr, 0.35);
  makeWheel(width * 0.5, wr, length * 0.32, wr, 0.35);
  makeWheel(-width * 0.5, wr, -length * 0.32, wr, 0.35);
  makeWheel(width * 0.5, wr, -length * 0.32, wr, 0.35);
  return { group, wheels };
}

export function buildGlooWall(
  textures: TextureBundle,
  skinId = 'g_std',
  isPreview = false
): THREE.Group {
  const skin = SKINS.find((s) => s.id === skinId && s.slot === 'gloo_wall') ?? SKINS.find((s) => s.id === 'g_std')!;
  const group = new THREE.Group();

  const panelMat = new THREE.MeshStandardMaterial({
    color: skin.primaryColor,
    map: textures.glooHex,
    emissive: skin.primaryColor,
    emissiveIntensity: isPreview ? 0.35 : 0.18,
    roughness: 0.22,
    metalness: 0.24,
    transparent: true,
    opacity: isPreview ? 0.42 : 0.88,
  });
  const strutMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.38,
    metalness: 0.72,
    transparent: isPreview,
    opacity: isPreview ? 0.45 : 1,
  });

  const center = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.35, 0.34), panelMat);
  center.position.y = 1.175; center.castShadow = !isPreview;
  group.add(center);

  const sideL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.2, 0.32), panelMat);
  sideL.position.set(-1.75, 1.1, 0.32); sideL.rotation.y = 0.42; sideL.castShadow = !isPreview;
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.2, 0.32), panelMat);
  sideR.position.set(1.75, 1.1, 0.32); sideR.rotation.y = -0.42; sideR.castShadow = !isPreview;
  group.add(sideL, sideR);

  [-1.25, 0, 1.25].forEach((x) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 0.42), strutMat);
    rib.position.set(x, 1.22, 0);
    group.add(rib);
  });

  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(2.68, 0.12, 0.4),
    new THREE.MeshStandardMaterial({
      color: skin.accentColor,
      emissive: skin.primaryColor,
      emissiveIntensity: 0.45,
      transparent: isPreview,
      opacity: isPreview ? 0.5 : 1,
    })
  );
  rim.position.y = 2.36;
  group.add(rim);
  return group;
}

export function buildTransportPlane(): THREE.Group {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.68 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35, metalness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.5 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.1, 20, 16), hullMat);
  body.rotation.x = Math.PI / 2; group.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.4, 5.5, 16), hullMat);
  nose.rotation.x = Math.PI / 2; nose.position.z = 12.75; group.add(nose);
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 2.4), darkMat);
  cockpit.position.set(0, 1.5, 10.6); group.add(cockpit);
  const wings = new THREE.Mesh(new THREE.BoxGeometry(28, 0.55, 4.6), hullMat);
  wings.position.set(0, 1.6, 0.5); group.add(wings);
  [-12.8, 12.8].forEach((x) => {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.6, 4.6), stripeMat);
    tip.position.set(x, 1.62, 0.5); group.add(tip);
  });
  [-6.5, 6.5].forEach((x) => {
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.8, 3.2, 12), darkMat);
    eng.rotation.x = Math.PI / 2; eng.position.set(x, 0.9, 2.6); group.add(eng);
  });
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.2, 4.2), stripeMat);
  tailFin.position.set(0, 3.8, -8.8);
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.4, 2.6), hullMat);
  hTail.position.set(0, 1.2, -9.2);
  group.add(tailFin, hTail);
  return group;
}

export function buildLootBox(
  kind: string,
  rarity: string,
  textures: TextureBundle
): THREE.Group {
  const group = new THREE.Group();
  const rCol =
    rarity === 'legendary' ? '#f59e0b' : rarity === 'epic' ? '#c084fc' : rarity === 'rare' ? '#38bdf8' : rarity === 'uncommon' ? '#22c55e' : '#94a3b8';

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.68, 20),
    new THREE.MeshBasicMaterial({ color: rCol, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  if (kind.startsWith('weapon:')) {
    const wid = kind.split(':')[1];
    const wMesh = buildWeaponMesh(wid, 'w_standard', textures);
    wMesh.position.y = 0.52;
    wMesh.scale.setScalar(1.3);
    group.add(wMesh);
  } else if (kind === 'medkit' || kind === 'firstaid') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.32, 0.4),
      new THREE.MeshStandardMaterial({ color: kind === 'medkit' ? '#dc2626' : '#f1f5f9', roughness: 0.45 })
    );
    box.position.y = 0.36;
    const cross = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.34, 0.08),
      new THREE.MeshBasicMaterial({ color: kind === 'medkit' ? '#f8fafc' : '#16a34a' })
    );
    cross.position.y = 0.36;
    group.add(box, cross);
  } else if (kind === 'gloo') {
    const dev = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.42, 0.22),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.3, roughness: 0.25 })
    );
    dev.position.y = 0.4;
    group.add(dev);
  } else {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.36, 0.42),
      new THREE.MeshStandardMaterial({ map: textures.crate, color: rCol, roughness: 0.72 })
    );
    crate.position.y = 0.3;
    group.add(crate);
  }
  return group;
}

export function buildCharacterDef(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}
