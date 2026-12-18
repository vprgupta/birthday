import * as THREE from 'three';
import { BIRTHDAY_CONFIG } from '../config/birthdayConfig';
import { createFloralArrangement, createScatteredPetals } from './botanicals';
import { addBalloonConfettiInside, createRealisticBalloonGeometry } from './models';
import {
  createBackdropSignTexture,
  createGardenWindowTexture,
  createGiftWrapTexture,
  createGlowSpriteTexture,
  createPlasterWallTexture,
} from './textures';

export interface PartyRoomBundle {
  group: THREE.Group;
  curtains: THREE.Object3D[];
  dispose: () => void;
}

function createChandelier(
  scale: number,
  brassMat: THREE.Material,
  crystalMat: THREE.Material,
  bulbMat: THREE.Material,
  glowTex: THREE.Texture,
  tierCount: number,
): THREE.Group {
  const ch = new THREE.Group();

  // Suspension brass chain rod rising toward ceiling cornice
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 10), brassMat);
  chain.position.y = 1.45;
  ch.add(chain);

  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.16, 20), brassMat);
  canopy.position.y = 2.38;
  canopy.rotation.x = Math.PI;
  ch.add(canopy);

  // Turned brass center spindle
  const spindlePts = [
    new THREE.Vector2(0, -0.58),
    new THREE.Vector2(0.08, -0.45),
    new THREE.Vector2(0.14, -0.25),
    new THREE.Vector2(0.06, -0.05),
    new THREE.Vector2(0.11, 0.15),
    new THREE.Vector2(0.05, 0.42),
    new THREE.Vector2(0.12, 0.56),
    new THREE.Vector2(0, 0.62),
  ];
  ch.add(new THREE.Mesh(new THREE.LatheGeometry(spindlePts, 24), brassMat));

  // Bottom crystal finial drop
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), crystalMat);
  finial.position.y = -0.68;
  finial.scale.set(0.85, 1.5, 0.85);
  ch.add(finial);

  const armCount = tierCount === 2 ? 8 : 6;
  const rMain = tierCount === 2 ? 1.15 : 0.78;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(rMain * 0.78, 0.022, 10, 40), brassMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.06;
  ch.add(ring);

  const crystalDropGeo = new THREE.OctahedronGeometry(0.055, 0);
  crystalDropGeo.scale(0.68, 1.55, 0.68);

  for (let i = 0; i < armCount; i++) {
    const a = (i / armCount) * Math.PI * 2;
    const endX = Math.cos(a) * rMain;
    const endZ = Math.sin(a) * rMain;

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.1, -0.22, Math.sin(a) * 0.1),
      new THREE.Vector3(Math.cos(a) * rMain * 0.52, -0.34, Math.sin(a) * rMain * 0.52),
      new THREE.Vector3(endX, -0.04, endZ),
    ]);
    ch.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.018, 6, false), brassMat));

    // Bobeche cup & tapered candle bulb
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.045, 0.04, 14), brassMat);
    cup.position.set(endX, -0.02, endZ);
    ch.add(cup);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), bulbMat);
    bulb.scale.set(0.75, 1.35, 0.75);
    bulb.position.set(endX, 0.14, endZ);
    ch.add(bulb);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.set(endX, 0.15, endZ);
    halo.scale.set(0.32, 0.32, 1);
    ch.add(halo);

    // Hanging faceted crystal teardrop below arm
    const drop = new THREE.Mesh(crystalDropGeo, crystalMat);
    drop.position.set(endX * 0.92, -0.22, endZ * 0.92);
    ch.add(drop);
  }

  // Draped crystal bead festoons around the main hoop
  for (let i = 0; i < armCount * 2; i++) {
    const a = (i / (armCount * 2)) * Math.PI * 2;
    const drop = new THREE.Mesh(crystalDropGeo, crystalMat);
    drop.position.set(Math.cos(a) * rMain * 0.78, -0.18 - Math.sin(i * 1.57) * 0.05, Math.sin(a) * rMain * 0.78);
    drop.scale.setScalar(0.8);
    ch.add(drop);
  }

  ch.scale.setScalar(scale);
  return ch;
}

/**
 * Builds the "Enchanted Luxury Birthday Garden" conservatory salon:
 * - Curved warm sage-taupe plaster rear wall with brushed-gold pilasters & wainscoting
 * - Tall arched conservatory windows looking onto a twilight lavender-peach enchanted garden
 * - Layered flowing ivory sheer + dusty-rose velvet curtains (animated!)
 * - Sculpted centerpiece botanical arch with lush 3D roses, eucalyptus, lavender & "HAPPY BIRTHDAY Arti" crest
 * - Vaulted ceiling moldings with 3 crystal-and-champagne-gold chandeliers
 * - Coordinated balloon arch garland (incl. transparent confetti balloons!) + twin luxury balloon columns
 * - Brass inlaid marble floor medallion, scattered blush/ivory rose petals & wrapped gift stacks
 */
export function createPartyRoomBackdrop(maxAnisotropy: number): PartyRoomBundle {
  const group = new THREE.Group();
  const curtains: THREE.Object3D[] = [];
  const textures: THREE.Texture[] = [];

  const dispose = () => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry && !obj.geometry.userData?.shared) geos.add(obj.geometry);
        if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m));
        else if (obj.material) mats.add(obj.material);
      } else if (obj instanceof THREE.Sprite) {
        const m = obj.material as THREE.SpriteMaterial;
        m.map?.dispose();
        mats.add(m);
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  // --- Shared Architectural Materials ---
  const plasterTex = createPlasterWallTexture(maxAnisotropy);
  const windowTex = createGardenWindowTexture(maxAnisotropy);
  const glowTex = createGlowSpriteTexture('#FFF8E4', '#EBC172');
  const wrapTex = createGiftWrapTexture(maxAnisotropy);
  textures.push(plasterTex, windowTex, glowTex, wrapTex);

  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterTex,
    roughness: 0.9,
    metalness: 0.02,
  });
  const sideWallMat = new THREE.MeshStandardMaterial({
    color: '#2B2428',
    roughness: 0.92,
    metalness: 0.02,
  });
  const wainscotMat = new THREE.MeshStandardMaterial({
    color: '#251F23',
    roughness: 0.78,
    metalness: 0.04,
  });
  const moldingMat = new THREE.MeshStandardMaterial({
    color: '#4F4442',
    roughness: 0.68,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: '#C49A4B',
    roughness: 0.28,
    metalness: 0.88,
    clearcoat: 0.3,
  });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: '#EAE0D2',
    roughness: 0.14,
    metalness: 0.08,
    transparent: true,
    opacity: 0.56,
    clearcoat: 0.7,
    reflectivity: 0.75,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#FFF4DC',
    emissive: new THREE.Color('#FFCA70'),
    emissiveIntensity: 0.82,
    roughness: 0.25,
  });

  const wallZ = -6.4;
  const wallH = 9.2;

  // --- 1. Curved Architectural Rear Wall & Side Salon Walls ---
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(26, wallH), wallMat);
  backWall.position.set(0, wallH * 0.5 - 0.02, wallZ);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Winged angled side salon walls for rich enclosed conservatory depth
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(18, wallH), sideWallMat);
    sw.position.set(side * 10.6, wallH * 0.5 - 0.02, wallZ + 7.2);
    sw.rotation.y = side * -Math.PI * 0.42;
    sw.receiveShadow = true;
    group.add(sw);
  }

  // Subtle architectural vaulted ceiling soffit framing the top edge
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 22),
    new THREE.MeshStandardMaterial({ color: '#241E22', roughness: 0.94 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 8.2, wallZ + 8);
  group.add(ceiling);

  // Decorative ceiling crown molding beam along upper rear wall
  const crown = new THREE.Mesh(new THREE.BoxGeometry(26, 0.34, 0.42), moldingMat);
  crown.position.set(0, 8.02, wallZ + 0.2);
  group.add(crown);
  const crownGold = new THREE.Mesh(new THREE.BoxGeometry(26, 0.055, 0.48), brassMat);
  crownGold.position.set(0, 7.86, wallZ + 0.22);
  group.add(crownGold);

  // Lower architectural wainscoting band + chair rail + baseboard
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(26, 1.9, 0.1), wainscotMat);
  wainscot.position.set(0, 0.94, wallZ + 0.05);
  wainscot.receiveShadow = true;
  group.add(wainscot);

  const chairRail = new THREE.Mesh(new THREE.BoxGeometry(26, 0.12, 0.18), moldingMat);
  chairRail.position.set(0, 1.9, wallZ + 0.09);
  group.add(chairRail);
  const chairGold = new THREE.Mesh(new THREE.BoxGeometry(26, 0.032, 0.2), brassMat);
  chairGold.position.set(0, 1.94, wallZ + 0.1);
  group.add(chairGold);

  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(26, 0.26, 0.18), moldingMat);
  baseboard.position.set(0, 0.11, wallZ + 0.09);
  group.add(baseboard);

  // Recessed wainscoting molding panels
  const panelFrameMat = new THREE.MeshStandardMaterial({ color: '#463C40', roughness: 0.72 });
  for (let i = -5; i <= 5; i++) {
    if (Math.abs(i) <= 1) continue;
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.18, 0.035), panelFrameMat);
    p.position.set(i * 2.1, 1.0, wallZ + 0.11);
    group.add(p);
  }

  // Sculpted classical pilasters with champagne-gold capitals framing the bays
  for (const px of [-7.8, -3.55, 3.55, 7.8]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.46, 7.8, 0.26), moldingMat);
    pil.position.set(px, 3.9, wallZ + 0.14);
    pil.receiveShadow = true;
    group.add(pil);

    const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.06, 6.2, 0.29), brassMat);
    inlay.position.set(px, 3.9, wallZ + 0.16);
    group.add(inlay);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.36), brassMat);
    cap.position.set(px, 7.62, wallZ + 0.18);
    group.add(cap);
  }

  // --- 2. Tall Arched Conservatory Windows Showing Twilight Enchanted Garden ---
  const winW = 2.6;
  const winH = 4.6;
  const winR = winW * 0.5;
  const winShape = new THREE.Shape();
  winShape.moveTo(-winR, 0);
  winShape.lineTo(-winR, winH);
  winShape.absarc(0, winH, winR, Math.PI, 0, true);
  winShape.lineTo(winR, 0);
  winShape.closePath();

  const winGeo = new THREE.ShapeGeometry(winShape, 24);
  // Normalize UVs cleanly to [0..1] for the garden twilight sky texture
  const posAttr = winGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    uvArr[i * 2] = (posAttr.getX(i) + winR) / winW;
    uvArr[i * 2 + 1] = posAttr.getY(i) / (winH + winR);
  }
  winGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

  const winMat = new THREE.MeshBasicMaterial({ map: windowTex });
  for (const wx of [-5.68, 5.68]) {
    const winMesh = new THREE.Mesh(winGeo, winMat);
    winMesh.position.set(wx, 1.9, wallZ + 0.12);
    group.add(winMesh);

    // Champagne-gold arched window mullions
    const framePts: THREE.Vector3[] = [new THREE.Vector3(-winR, 0, 0), new THREE.Vector3(-winR, winH, 0)];
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI - (i / 20) * Math.PI;
      framePts.push(new THREE.Vector3(Math.cos(a) * winR, winH + Math.sin(a) * winR, 0));
    }
    framePts.push(new THREE.Vector3(winR, 0, 0));
    const frame = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(framePts), 48, 0.06, 8, false),
      brassMat,
    );
    frame.position.set(wx, 1.9, wallZ + 0.18);
    group.add(frame);

    // Vertical & horizontal slender mullions
    const vBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, winH + winR - 0.1, 8), brassMat);
    vBar.position.set(wx, 1.9 + (winH + winR) * 0.5 - 0.05, wallZ + 0.18);
    group.add(vBar);
    for (const hy of [3.5, 5.1]) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(winW, 0.04, 0.05), brassMat);
      hBar.position.set(wx, hy, wallZ + 0.18);
      group.add(hBar);
    }
  }

  // Warm decorative brass wall sconces flanking the centerpiece arch
  for (const sx of [-3.55, 3.55]) {
    const sconce = new THREE.Group();
    sconce.position.set(sx, 4.15, wallZ + 0.34);
    sconce.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16).rotateX(Math.PI / 2), brassMat));
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.08, 0.28, 16, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#F2E2C6',
        emissive: new THREE.Color('#FFBE64'),
        emissiveIntensity: 0.56,
        roughness: 0.42,
        side: THREE.DoubleSide,
      }),
    );
    shade.position.set(0, 0.16, 0.14);
    sconce.add(shade);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.position.set(0, 0.18, 0.16);
    halo.scale.set(0.95, 0.95, 1);
    sconce.add(halo);
    group.add(sconce);
  }

  // --- 3. Layered Flowing Sheer Ivory & Dusty-Rose Velvet Curtains ---
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 18.2, 16), brassMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 7.25, wallZ + 0.44);
  group.add(rod);

  const velvetMat = new THREE.MeshPhysicalMaterial({
    color: '#7B4652',
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.3,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#C99AA4'),
  });
  const velvetDeepMat = new THREE.MeshPhysicalMaterial({
    color: '#633640',
    roughness: 0.9,
    metalness: 0.02,
    sheen: 0.22,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#B5838E'),
  });
  const sheerMat = new THREE.MeshPhysicalMaterial({
    color: '#D8CEC2',
    roughness: 0.8,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  const pleatGeo = new THREE.CylinderGeometry(0.16, 0.22, 7.3, 12);
  for (const side of [-1, 1]) {
    const curtainGroup = new THREE.Group();
    curtainGroup.position.set(side * 7.2, 7.25, wallZ + 0.4);
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(pleatGeo, i % 2 === 0 ? velvetMat : velvetDeepMat);
      p.position.set(side * (i * 0.28 - 0.5), -3.65, (i % 2) * 0.09);
      p.scale.set(1, 1, 0.72);
      p.receiveShadow = true;
      curtainGroup.add(p);
    }
    // Inner sheer ivory curtain softly catching twilight
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(pleatGeo, sheerMat);
      p.position.set(side * (-0.95 - i * 0.25), -3.65, -0.08 + (i % 2) * 0.05);
      p.scale.set(0.9, 1, 0.55);
      curtainGroup.add(p);
    }
    group.add(curtainGroup);
    curtains.push(curtainGroup);
  }

  // --- 4. Centerpiece Sculpted Botanical Arch Niche & "HAPPY BIRTHDAY Arti" Sign ---
  const archW = 5.6;
  const archStraightH = 3.7;
  const archR = archW * 0.5;
  const archShape = new THREE.Shape();
  archShape.moveTo(-archR, 0);
  archShape.lineTo(-archR, archStraightH);
  archShape.absarc(0, archStraightH, archR, Math.PI, 0, true);
  archShape.lineTo(archR, 0);
  archShape.closePath();

  const archMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(archShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    }),
    new THREE.MeshStandardMaterial({ color: '#2F242C', roughness: 0.84, metalness: 0.04 }),
  );
  archMesh.position.set(0, 0, wallZ + 0.36);
  archMesh.receiveShadow = true;
  archMesh.castShadow = true;
  group.add(archMesh);

  // Overlapping soft dusty-sage architectural accent panel on the right
  const miniShape = new THREE.Shape();
  miniShape.moveTo(-1.4, 0);
  miniShape.lineTo(-1.4, 2.7);
  miniShape.absarc(0, 2.7, 1.4, Math.PI, 0, true);
  miniShape.lineTo(1.4, 0);
  miniShape.closePath();
  const miniArch = new THREE.Mesh(
    new THREE.ExtrudeGeometry(miniShape, { depth: 0.12, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: '#455445', roughness: 0.84 }),
  );
  miniArch.position.set(2.85, 0, wallZ + 0.22);
  miniArch.receiveShadow = true;
  group.add(miniArch);

  // Champagne-gold trim ring around centerpiece arch
  const archTrimPts: THREE.Vector3[] = [new THREE.Vector3(-archR, 0.02, 0), new THREE.Vector3(-archR, archStraightH, 0)];
  for (let i = 0; i <= 26; i++) {
    const a = Math.PI - (i / 26) * Math.PI;
    archTrimPts.push(new THREE.Vector3(Math.cos(a) * archR, archStraightH + Math.sin(a) * archR, 0));
  }
  archTrimPts.push(new THREE.Vector3(archR, 0.02, 0));
  const archTrim = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archTrimPts), 64, 0.048, 8, false),
    brassMat,
  );
  archTrim.position.set(0, 0, wallZ + 0.65);
  group.add(archTrim);

  // High-resolution gold & ivory "HAPPY BIRTHDAY Arti" crest sign
  const signTex = createBackdropSignTexture(BIRTHDAY_CONFIG.recipientName, maxAnisotropy);
  textures.push(signTex);
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 1.68),
    new THREE.MeshStandardMaterial({
      map: signTex,
      transparent: true,
      roughness: 0.45,
      metalness: 0.2,
    }),
  );
  signMesh.position.set(0, 4.98, wallZ + 0.68);
  group.add(signMesh);

  // Lush botanical floral clusters cascading organically along the arch shoulders!
  const archFlowerSpots: Array<{ pos: [number, number, number]; rot: [number, number, number]; seed: number; r: number }> = [
    { pos: [-2.4, 5.15, wallZ + 0.85], rot: [Math.PI * 0.45, 0.2, -0.5], seed: 11, r: 0.72 },
    { pos: [-2.85, 3.65, wallZ + 0.82], rot: [Math.PI * 0.48, 0.3, -0.2], seed: 23, r: 0.62 },
    { pos: [2.42, 5.2, wallZ + 0.85], rot: [Math.PI * 0.45, -0.2, 0.5], seed: 37, r: 0.7 },
    { pos: [2.88, 3.7, wallZ + 0.82], rot: [Math.PI * 0.48, -0.3, 0.2], seed: 47, r: 0.6 },
    { pos: [0, 6.45, wallZ + 0.85], rot: [Math.PI * 0.44, 0, 0], seed: 59, r: 0.68 },
  ];
  archFlowerSpots.forEach((fs) => {
    const fl = createFloralArrangement({ radius: fs.r, roseCount: 7, leafCount: 12, lavenderCount: 4, seed: fs.seed });
    fl.position.set(fs.pos[0], fs.pos[1], fs.pos[2]);
    fl.rotation.set(fs.rot[0], fs.rot[1], fs.rot[2]);
    group.add(fl);
  });

  // --- 5. Three Crystal-and-Champagne-Gold Chandeliers ---
  const mainChandelier = createChandelier(1.05, brassMat, crystalMat, bulbMat, glowTex, 2);
  mainChandelier.position.set(0, 6.95, -0.5);
  group.add(mainChandelier);

  for (const cx of [-5.2, 5.2]) {
    const sideCh = createChandelier(0.76, brassMat, crystalMat, bulbMat, glowTex, 1);
    sideCh.position.set(cx, 6.75, -1.8);
    group.add(sideCh);
  }

  // --- 6. Coordinated Luxury Balloon Arch Garland & Twin Pedestal Columns ---
  const balloonGeo = createRealisticBalloonGeometry();
  const knotGeo = new THREE.TorusGeometry(0.055, 0.018, 8, 12);
  const garlandPalette = [
    { color: '#D4929E', gold: false, clear: false }, // dusty blush
    { color: '#C49A4B', gold: true, clear: false },  // champagne gold
    { color: '#DDD0BE', gold: false, clear: false }, // warm ivory pearl
    { color: '#E8DDD2', gold: false, clear: true },  // transparent confetti
    { color: '#A58FC2', gold: false, clear: false }, // soft lavender
    { color: '#DDA488', gold: false, clear: false }, // pastel peach
  ];
  const garlandMats = garlandPalette.map((def) =>
    def.clear
      ? new THREE.MeshPhysicalMaterial({
          color: def.color,
          roughness: 0.16,
          metalness: 0.02,
          transparent: true,
          opacity: 0.28,
          clearcoat: 0.65,
          clearcoatRoughness: 0.14,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: def.color,
          roughness: def.gold ? 0.28 : 0.34,
          metalness: def.gold ? 0.56 : 0.04,
          clearcoat: 0.58,
          clearcoatRoughness: 0.16,
          reflectivity: 0.62,
          sheen: 0.16,
          sheenColor: new THREE.Color('#EFE2D4'),
        }),
  );

  let seed = 64;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Organic asymmetric balloon arch curving across left base up over arch top down upper-right
  const garlandCount = 42;
  for (let i = 0; i < garlandCount; i++) {
    const t = i / (garlandCount - 1);
    const angle = Math.PI * (1.08 - t * 1.18);
    const baseR = archR + 0.34 + (rand() - 0.5) * 0.44;
    const x = Math.cos(angle) * baseR;
    const y = archStraightH * 0.72 + Math.sin(angle) * (archR * 1.08) + (t < 0.2 ? -0.95 * (1 - t / 0.2) : 0);
    const z = wallZ + 0.88 + (rand() - 0.5) * 0.52;
    const scale = 0.44 + rand() * 0.44;
    const pIdx = i % garlandPalette.length;

    const bMesh = new THREE.Mesh(balloonGeo, garlandMats[pIdx]);
    bMesh.position.set(x, Math.max(0.42, y), z);
    bMesh.scale.setScalar(scale);
    bMesh.rotation.set((rand() - 0.5) * 0.65, rand() * Math.PI * 2, (rand() - 0.5) * 0.85);
    bMesh.receiveShadow = true;
    if (garlandPalette[pIdx].clear) {
      bMesh.renderOrder = 2;
      addBalloonConfettiInside(bMesh, 12);
    }
    group.add(bMesh);

    const kMesh = new THREE.Mesh(knotGeo, garlandMats[garlandPalette[pIdx].clear ? 2 : pIdx]);
    kMesh.position.set(0, -0.58, 0);
    kMesh.rotation.x = Math.PI / 2;
    bMesh.add(kMesh);
  }

  // Symmetrical luxury balloon columns on weighted ivory-and-brass pedestals framing the sides!
  for (const side of [-1, 1]) {
    const colGroup = new THREE.Group();
    colGroup.position.set(side * 4.75, -0.02, wallZ + 2.15);

    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.48, 0.14, 24),
      new THREE.MeshPhysicalMaterial({ color: '#FAF3E8', roughness: 0.28, clearcoat: 0.6 }),
    );
    pedBase.position.y = 0.07;
    colGroup.add(pedBase);
    const pedRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.024, 10, 28), brassMat);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.14;
    colGroup.add(pedRing);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.2, 10), brassMat);
    pole.position.y = 1.68;
    colGroup.add(pole);

    // Stacked spiral quads of blush, ivory, lavender, and champagne balloons
    for (let row = 0; row < 6; row++) {
      for (let j = 0; j < 4; j++) {
        const a = (j / 4) * Math.PI * 2 + row * 0.65;
        const mIdx = (row + j) % 5;
        const b = new THREE.Mesh(balloonGeo, garlandMats[mIdx === 3 ? 2 : mIdx]);
        b.scale.setScalar(0.38);
        b.position.set(Math.cos(a) * 0.22, 0.44 + row * 0.46, Math.sin(a) * 0.22);
        b.rotation.set(0.25, a, 0.35);
        colGroup.add(b);
      }
    }

    // Topper oversized transparent confetti orb balloon
    const topper = new THREE.Mesh(balloonGeo, garlandMats[3]);
    topper.scale.setScalar(0.88);
    topper.position.y = 3.55;
    topper.renderOrder = 2;
    addBalloonConfettiInside(topper, 22);
    colGroup.add(topper);

    group.add(colGroup);
  }

  // --- 7. Floor Brass Inlay Medallion & Scattered Rose Petals ---
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.028, 8, 72), brassMat);
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = -0.008;
  group.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.018, 8, 80), brassMat);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = -0.008;
  group.add(ring2);

  group.add(createScatteredPetals(85, 2.9, 6.2, 0.005));

  // --- 8. Luxury Coordinated Wrapped Gift Stacks Grounded on the Marble Floor ---
  const giftDefs: Array<{
    pos: [number, number, number];
    size: [number, number, number];
    color: string;
    ribbon: string;
    rotY: number;
  }> = [
    { pos: [-3.9, 0, wallZ + 1.65], size: [0.92, 0.8, 0.92], color: '#F5E9DD', ribbon: '#C7828C', rotY: 0.24 },
    { pos: [-4.5, 0, wallZ + 2.3], size: [0.68, 0.58, 0.68], color: '#C9B9DB', ribbon: '#D8B268', rotY: -0.28 },
    { pos: [-3.9, 0.8, wallZ + 1.65], size: [0.58, 0.44, 0.58], color: '#ECC6CB', ribbon: '#FAF3E8', rotY: 0.5 },
    { pos: [3.95, 0, wallZ + 1.75], size: [0.9, 0.72, 0.84], color: '#8FA18C', ribbon: '#F7EFE2', rotY: -0.22 },
    { pos: [3.35, 0, wallZ + 2.28], size: [0.6, 0.5, 0.6], color: '#F2CFB9', ribbon: '#D8B268', rotY: 0.35 },
  ];

  giftDefs.forEach((g) => {
    const gg = new THREE.Group();
    const boxMat = new THREE.MeshPhysicalMaterial({ color: g.color, roughness: 0.48, sheen: 0.3 });
    const ribMat = new THREE.MeshPhysicalMaterial({ color: g.ribbon, roughness: 0.26, metalness: 0.48, clearcoat: 0.5 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(g.size[0], g.size[1], g.size[2]), boxMat);
    box.position.y = g.size[1] * 0.5;
    box.castShadow = true;
    box.receiveShadow = true;
    gg.add(box);

    const r1 = new THREE.Mesh(new THREE.BoxGeometry(g.size[0] + 0.03, g.size[1] + 0.02, 0.1), ribMat);
    r1.position.y = g.size[1] * 0.5;
    gg.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, g.size[1] + 0.02, g.size[2] + 0.03), ribMat);
    r2.position.y = g.size[1] * 0.5;
    gg.add(r2);

    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 16), ribMat);
      loop.position.set(side * 0.085, g.size[1] + 0.055, 0);
      loop.rotation.y = side * 0.3;
      gg.add(loop);
    }
    gg.position.set(g.pos[0], g.pos[1] - 0.02, g.pos[2]);
    gg.rotation.y = g.rotY;
    group.add(gg);
  });

  return { group, curtains, dispose };
}
