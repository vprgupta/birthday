import * as THREE from 'three';
import { BIRTHDAY_CONFIG } from '../config/birthdayConfig';
import { createGardenRose } from './botanicals';
import {
  createCakeInscriptionTexture,
  createCakeInteriorTexture,
  createCakeTopperTexture,
  createCandleStripeTexture,
  createFrostingTexture,
  createGiftWrapTexture,
  createGlowSpriteTexture,
} from './textures';

export interface GiftBoxRig {
  root: THREE.Group;
  body: THREE.Group;
  lidGroup: THREE.Group;
  bowGroup: THREE.Group;
  ribbonCrossLeft: THREE.Mesh;
  ribbonCrossRight: THREE.Mesh;
  ribbonFrontBand: THREE.Mesh;
  innerGlowMesh: THREE.Mesh;
  innerLight: THREE.PointLight;
  dispose: () => void;
}

export interface CandleRig {
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  glowSprite: THREE.Sprite;
  tipWorldLocal: THREE.Vector3;
  phase: number;
  baseScale: number;
  lit: number;
}

export interface BirthdayCakeRig {
  root: THREE.Group;
  candles: CandleRig[];
  candleLight: THREE.PointLight;
  cakeSlice: THREE.Group;
  tier1CutReveal: THREE.Group;
  tier1SolidCap: THREE.Mesh;
  dispose: () => void;
}

export interface BalloonRig {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
  floatSpeed: number;
  swayAmp: number;
  released: boolean;
  releaseVel: THREE.Vector3;
  popped: boolean;
  popTime: number;
}

export interface InteractiveStarRig {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  mesh: THREE.Mesh;
  halo: THREE.Sprite;
  basePos: THREE.Vector3;
  phase: number;
  wishIndex: number;
}

function disposeGroup(group: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
      if (obj instanceof THREE.Mesh && obj.geometry && !obj.geometry.userData?.shared) {
        geometries.add(obj.geometry);
      }
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => materials.add(m));
      } else if (mat) {
        materials.add(mat);
      }
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

/**
 * Luxury quilted blush-ivory gift box tied with a champagne-gold satin ribbon & rose accent.
 */
export function createGiftBoxGroup(maxAnisotropy: number): GiftBoxRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const lidGroup = new THREE.Group();
  const bowGroup = new THREE.Group();

  const wrapTex = createGiftWrapTexture(maxAnisotropy);
  const glowTex = createGlowSpriteTexture('#FFFDF2', '#E8C070');

  const wrapMat = new THREE.MeshPhysicalMaterial({
    map: wrapTex,
    roughness: 0.62,
    metalness: 0.04,
    sheen: 0.2,
    sheenColor: new THREE.Color('#E8CFC2'),
  });

  const goldRibbonMat = new THREE.MeshPhysicalMaterial({
    color: '#A9616E',
    roughness: 0.36,
    metalness: 0.22,
    clearcoat: 0.3,
    clearcoatRoughness: 0.32,
    sheen: 0.35,
    sheenColor: new THREE.Color('#E5BDC4'),
  });

  const goldTrimMat = new THREE.MeshPhysicalMaterial({
    color: '#C59A4B',
    roughness: 0.28,
    metalness: 0.88,
    clearcoat: 0.35,
  });

  const innerDarkMat = new THREE.MeshStandardMaterial({
    color: '#2A1F26',
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.BackSide,
  });

  const w = 2.08;
  const h = 1.56;
  const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), wrapMat);
  baseMesh.position.y = h * 0.5;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  body.add(baseMesh);

  const cavity = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, h - 0.12, w - 0.14), innerDarkMat);
  cavity.position.y = h * 0.5 + 0.06;
  body.add(cavity);

  // Brushed champagne-gold corner pillars & plinth trim
  const pillarGeo = new THREE.CylinderGeometry(0.048, 0.048, h + 0.02, 12);
  [
    [-w / 2, -w / 2],
    [w / 2, -w / 2],
    [-w / 2, w / 2],
    [w / 2, w / 2],
  ].forEach(([cx, cz]) => {
    const p = new THREE.Mesh(pillarGeo, goldTrimMat);
    p.position.set(cx, h * 0.5, cz);
    body.add(p);
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.09, w + 0.1), goldTrimMat);
  plinth.position.y = 0.045;
  body.add(plinth);

  const ribW = 0.34;
  const ribbonFrontBand = new THREE.Mesh(new THREE.BoxGeometry(ribW, h + 0.015, w + 0.06), goldRibbonMat);
  ribbonFrontBand.position.y = h * 0.5;
  body.add(ribbonFrontBand);

  const ribbonSideBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.015, ribW), goldRibbonMat);
  ribbonSideBand.position.y = h * 0.5;
  body.add(ribbonSideBand);

  // Subtle gold edging along vertical ribbon bands
  const trimFront = new THREE.Mesh(new THREE.BoxGeometry(ribW + 0.05, h + 0.012, w + 0.04), goldTrimMat);
  trimFront.position.y = h * 0.5;
  body.add(trimFront);
  const trimSide = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, h + 0.012, ribW + 0.05), goldTrimMat);
  trimSide.position.y = h * 0.5;
  body.add(trimSide);

  const innerGlowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.84, w * 0.84),
    new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  innerGlowMesh.rotation.x = -Math.PI / 2;
  innerGlowMesh.position.y = h - 0.02;
  body.add(innerGlowMesh);

  const innerLight = new THREE.PointLight('#FFE2A4', 0, 8, 1.8);
  innerLight.position.set(0, h + 0.3, 0);
  body.add(innerLight);

  root.add(body);

  // Removable beveled lid
  const lidW = w + 0.2;
  const lidH = 0.36;
  lidGroup.position.set(0, h + 0.02, 0);

  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(lidW, lidH, lidW), wrapMat);
  lidMesh.position.y = lidH * 0.5;
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidGroup.add(lidMesh);

  const lidRim = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.06, 0.05, lidW + 0.06), goldTrimMat);
  lidRim.position.y = 0.025;
  lidGroup.add(lidRim);

  const ribbonCrossLeft = new THREE.Mesh(
    new THREE.BoxGeometry(ribW, lidH + 0.04, lidW + 0.05),
    goldRibbonMat,
  );
  ribbonCrossLeft.position.y = lidH * 0.5;
  lidGroup.add(ribbonCrossLeft);

  const ribbonCrossRight = new THREE.Mesh(
    new THREE.BoxGeometry(lidW + 0.05, lidH + 0.04, ribW),
    goldRibbonMat,
  );
  ribbonCrossRight.position.y = lidH * 0.5;
  lidGroup.add(ribbonCrossRight);

  // Sculpted 4-loop satin bow crowned with a delicate blush garden rose
  bowGroup.position.set(0, lidH + 0.03, 0);
  const loopGeo = new THREE.TorusGeometry(0.32, 0.105, 16, 28, Math.PI * 1.65);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const loop = new THREE.Mesh(loopGeo, i % 2 === 0 ? goldRibbonMat : goldTrimMat);
    loop.position.set(Math.cos(angle) * 0.24, 0.22, Math.sin(angle) * 0.24);
    loop.rotation.y = -angle + Math.PI / 2;
    loop.rotation.x = 0.58;
    loop.scale.set(1.15, 0.85, 0.85);
    loop.castShadow = true;
    bowGroup.add(loop);
  }

  for (const side of [-1, 1]) {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.08, 0.06, 0.08),
      new THREE.Vector3(side * 0.36, 0.12, 0.34),
      new THREE.Vector3(side * 0.56, -0.02, 0.56),
      new THREE.Vector3(side * 0.68, -0.06, 0.72),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.075, 10, false), goldRibbonMat);
    tail.scale.set(1, 0.38, 1);
    bowGroup.add(tail);
  }

  const knotRose = createGardenRose('#ECC6CB', 1.35);
  knotRose.position.y = 0.18;
  bowGroup.add(knotRose);

  lidGroup.add(bowGroup);
  root.add(lidGroup);

  return {
    root,
    body,
    lidGroup,
    bowGroup,
    ribbonCrossLeft,
    ribbonCrossRight,
    ribbonFrontBand,
    innerGlowMesh,
    innerLight,
    dispose: () => {
      wrapTex.dispose();
      glowTex.dispose();
      disposeGroup(root);
    },
  };
}

/**
 * Showstopper luxury 3-tier birthday cake on a fluted brass-and-porcelain pedestal stand:
 * - Tier 1: Warm ivory quilted fondant with champagne-gold pearl borders & embossed "Happy Birthday, ARTI!" plaque
 * - Tier 2: Soft blush-pink buttercream with swagged icing lace & edible pearl accents
 * - Tier 3: Pastel peach-ivory with glossy blush drip glaze, 3D edible garden roses, sage leaves,
 *           tapered pearl-and-gold candles, and a laser-cut champagne-gold "Arti" topper.
 * - Real multi-layer sponge cavity revealed inside Tier 1 when sliced!
 */
export function createBirthdayCakeGroup(
  candleCount: number,
  maxAnisotropy: number,
): BirthdayCakeRig {
  const root = new THREE.Group();
  const glowTex = createGlowSpriteTexture('#FFF9E2', '#F0C06A');
  const texturesToDispose: THREE.Texture[] = [glowTex];

  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: '#E6D9C8',
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: '#C59A4B',
    roughness: 0.26,
    metalness: 0.9,
    clearcoat: 0.35,
  });

  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: '#E9DDCC',
    roughness: 0.36,
    metalness: 0.14,
    clearcoat: 0.48,
  });

  // 1. Fluted luxury porcelain-and-brass pedestal cake stand (grounded at y = 0)
  const standProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.95, 0.0),
    new THREE.Vector2(0.98, 0.06),
    new THREE.Vector2(0.76, 0.14),
    new THREE.Vector2(0.28, 0.3),
    new THREE.Vector2(0.21, 0.44),
    new THREE.Vector2(0.29, 0.54),
    new THREE.Vector2(0.22, 0.64),
    new THREE.Vector2(0.45, 0.7),
    new THREE.Vector2(1.9, 0.74),
    new THREE.Vector2(1.96, 0.8),
    new THREE.Vector2(1.85, 0.84),
    new THREE.Vector2(0.0, 0.84),
  ];
  const standMesh = new THREE.Mesh(new THREE.LatheGeometry(standProfile, 48), porcelainMat);
  standMesh.castShadow = true;
  standMesh.receiveShadow = true;
  root.add(standMesh);

  const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 12, 42), brassMat);
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.position.y = 0.045;
  root.add(baseTrim);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 10, 28), brassMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 0.54;
  root.add(collarRing);

  const plateTrim = new THREE.Mesh(new THREE.TorusGeometry(1.93, 0.032, 12, 56), brassMat);
  plateTrim.rotation.x = Math.PI / 2;
  plateTrim.position.y = 0.8;
  root.add(plateTrim);

  // Scalloped decorative brass beads encircling the cake stand rim
  const rimBeadGeo = new THREE.SphereGeometry(0.032, 8, 6);
  const rimBeads = new THREE.InstancedMesh(rimBeadGeo, brassMat, 36);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.9, 0.75, Math.sin(a) * 1.9);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    rimBeads.setMatrixAt(i, dummy.matrix);
  }
  rimBeads.computeBoundingSphere();
  root.add(rimBeads);

  // 2. Three rich luxury bakery tiers calibrated for ACES exposure (zero white washout!)
  const tierDefs = [
    { r: 1.5, h: 0.78, y: 0.84, color: '#E6D2B8', band: '#B8893A', quilted: true },
    { r: 1.14, h: 0.7, y: 1.62, color: '#DDA4AE', band: '#B8893A', quilted: false },
    { r: 0.8, h: 0.6, y: 2.32, color: '#E4BC9C', band: '#A45A68', quilted: false },
  ];

  const rosetteGeo = new THREE.SphereGeometry(0.068, 10, 8);
  rosetteGeo.scale(1, 0.8, 1);

  tierDefs.forEach((tier, tierIdx) => {
    const tex = createFrostingTexture(tier.color, tier.band, maxAnisotropy, tier.quilted);
    texturesToDispose.push(tex);

    const tierMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: tierIdx === 0 ? 0.74 : 0.68,
      metalness: 0.02,
    });

    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(tier.r, tier.r * 1.008, tier.h, 52), tierMat);
    mesh.position.y = tier.y + tier.h * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);

    // Double champagne-gold band at tier base
    const goldBand = new THREE.Mesh(new THREE.TorusGeometry(tier.r + 0.014, 0.024, 10, 56), brassMat);
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = tier.y + 0.026;
    root.add(goldBand);

    // Sugar pearl border beads around bottom rim (InstancedMesh)
    const count = Math.round(tier.r * 22);
    const pearls = new THREE.InstancedMesh(rosetteGeo, pearlMat, count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const pr = tier.r + 0.012;
      dummy.position.set(Math.cos(a) * pr, tier.y + 0.062, Math.sin(a) * pr);
      dummy.scale.setScalar(i % 2 === 0 ? 0.82 : 0.62);
      dummy.updateMatrix();
      pearls.setMatrixAt(i, dummy.matrix);
    }
    pearls.computeBoundingSphere();
    root.add(pearls);

    // Upper rim gold-edged piping pearls
    const topCount = Math.round(tier.r * 20);
    const topPearls = new THREE.InstancedMesh(rosetteGeo, pearlMat, topCount);
    for (let i = 0; i < topCount; i++) {
      const a = (i / topCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * (tier.r - 0.018), tier.y + tier.h + 0.012, Math.sin(a) * (tier.r - 0.018));
      dummy.scale.setScalar(0.68);
      dummy.updateMatrix();
      topPearls.setMatrixAt(i, dummy.matrix);
    }
    topPearls.computeBoundingSphere();
    root.add(topPearls);
  });

  // Subtle solid cap over front-right slice spot (hidden when slice pulls out!)
  const tier1SolidCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.01, 0.01),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  root.add(tier1SolidCap);

  // Interior sponge cavity overlay revealed on Tier 1 right-front when the slice is cut
  const interiorTex = createCakeInteriorTexture(maxAnisotropy);
  texturesToDispose.push(interiorTex);
  const interiorMat = new THREE.MeshStandardMaterial({ map: interiorTex, roughness: 0.78 });

  const tier1CutReveal = new THREE.Group();
  const wedgeAngle = 0.54;
  const rOut = 1.505;
  const h1 = 0.76;
  // Two exposed inner wedge cross-section walls facing left-side toward Aarti (completely clear of front plaque!)
  const baseAngle = 2.55;
  for (const ang of [baseAngle, baseAngle + wedgeAngle]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.86, h1), interiorMat);
    face.material.side = THREE.DoubleSide;
    face.position.set(Math.cos(ang) * (rOut - 0.43), 0.84 + h1 * 0.5, Math.sin(ang) * (rOut - 0.43));
    face.rotation.y = -ang + Math.PI / 2;
    tier1CutReveal.add(face);
  }
  const darkRecess = new THREE.Mesh(
    new THREE.CylinderGeometry(rOut + 0.009, rOut + 0.009, h1 + 0.01, 16, 1, true, Math.PI / 2 - baseAngle - wedgeAngle, wedgeAngle),
    new THREE.MeshStandardMaterial({ color: '#3F2722', roughness: 0.92, side: THREE.DoubleSide }),
  );
  darkRecess.position.y = 0.84 + h1 * 0.5;
  tier1CutReveal.add(darkRecess);
  tier1CutReveal.visible = false;
  root.add(tier1CutReveal);

  // Front curved velvet-garnet & gold porcelain plaque reading "Happy Birthday, Aarti!"
  const inscriptionTex = createCakeInscriptionTexture('Happy Birthday', BIRTHDAY_CONFIG.recipientName, maxAnisotropy);
  texturesToDispose.push(inscriptionTex);
  const arcAngle = 1.44;
  const plaqueGeo = new THREE.CylinderGeometry(1.56, 1.56, 0.74, 48, 1, true, -arcAngle * 0.5, arcAngle);
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: inscriptionTex,
    emissive: new THREE.Color('#FFF4DE'),
    emissiveMap: inscriptionTex,
    emissiveIntensity: 0.28,
    transparent: true,
    roughness: 0.38,
    metalness: 0.04,
  });
  const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaqueMesh.position.y = 0.84 + 0.78 * 0.51;
  root.add(plaqueMesh);

  // Top tier blush-rose glossy glaze cap + delicate organic drip glaze
  const topY = 2.32 + 0.6;
  const glazeMat = new THREE.MeshPhysicalMaterial({
    color: '#CC8090',
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
  });
  const glazeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.81, 0.81, 0.055, 48), glazeMat);
  glazeTop.position.y = topY + 0.01;
  root.add(glazeTop);

  const dripGeo = new THREE.CapsuleGeometry(0.042, 0.12, 6, 10);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dripLen = 0.65 + Math.abs(Math.sin(i * 2.3)) * 0.88;
    const drip = new THREE.Mesh(dripGeo, glazeMat);
    drip.scale.set(1, dripLen, 1);
    drip.position.set(Math.cos(a) * 0.79, topY - 0.04 * dripLen, Math.sin(a) * 0.79);
    root.add(drip);
  }

  // Hand-crafted edible 3D garden roses & sage leaves cascading down the cake tiers!
  const cakeFlowers: Array<{ pos: [number, number, number]; color: string; s: number; rot: [number, number, number] }> = [
    { pos: [-1.18, 1.66, 0.82], color: '#ECC6CB', s: 0.92, rot: [0.4, -0.5, 0.2] },
    { pos: [-1.36, 1.48, 0.58], color: '#FAF3E8', s: 0.72, rot: [0.6, -0.9, 0.1] },
    { pos: [-0.95, 1.72, 0.96], color: '#C7828C', s: 0.68, rot: [0.35, -0.2, 0.15] },
    { pos: [0.88, 2.36, 0.62], color: '#F2CFB9', s: 0.82, rot: [0.4, 0.6, -0.2] },
    { pos: [0.64, 2.38, 0.78], color: '#FAF3E8', s: 0.64, rot: [0.35, 0.35, -0.1] },
    { pos: [1.02, 2.22, 0.42], color: '#C9B9DB', s: 0.68, rot: [0.55, 0.85, -0.2] },
    { pos: [-0.56, topY + 0.06, -0.46], color: '#ECC6CB', s: 0.72, rot: [0.25, 2.3, 0] },
    { pos: [0.54, topY + 0.06, -0.46], color: '#C9B9DB', s: 0.68, rot: [0.25, -2.3, 0] },
    { pos: [-0.34, topY + 0.06, 0.56], color: '#F2CFB9', s: 0.58, rot: [0.3, -0.5, 0] },
    { pos: [0.34, topY + 0.06, 0.56], color: '#FAF3E8', s: 0.56, rot: [0.3, 0.5, 0] },
  ];
  const leafMat = new THREE.MeshStandardMaterial({ color: '#7D917A', roughness: 0.66 });
  const leafGeo = new THREE.SphereGeometry(0.08, 7, 5);
  leafGeo.scale(0.6, 0.22, 1.5);
  cakeFlowers.forEach((f, idx) => {
    const rose = createGardenRose(f.color, f.s);
    rose.position.set(f.pos[0], f.pos[1], f.pos[2]);
    rose.rotation.set(f.rot[0], f.rot[1], f.rot[2]);
    root.add(rose);
    const lf = new THREE.Mesh(leafGeo, leafMat);
    lf.position.set(f.pos[0] + (idx % 2 === 0 ? -0.12 : 0.12), f.pos[1] - 0.03, f.pos[2] + 0.04);
    lf.rotation.set(0.2, idx * 0.8, 0.3);
    root.add(lf);
  });

  // Laser-cut champagne-gold "Aarti" script cake topper rising cleanly behind the candles!
  const topperTex = createCakeTopperTexture(BIRTHDAY_CONFIG.recipientName, maxAnisotropy);
  texturesToDispose.push(topperTex);
  const topperGroup = new THREE.Group();
  const pickMat = brassMat;
  for (const sx of [-0.24, 0.24]) {
    const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.009, 0.68, 8), pickMat);
    pick.position.set(sx, topY + 0.32, -0.32);
    topperGroup.add(pick);
  }
  const topperPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.52, 0.74),
    new THREE.MeshStandardMaterial({
      map: topperTex,
      emissive: new THREE.Color('#E8C26E'),
      emissiveMap: topperTex,
      emissiveIntensity: 0.42,
      transparent: true,
      side: THREE.DoubleSide,
      roughness: 0.28,
      metalness: 0.16,
    }),
  );
  topperPlate.position.set(0, topY + 0.92, -0.32);
  topperGroup.add(topperPlate);
  root.add(topperGroup);

  // 3. Tapered pearl-white & champagne-gold fluted candles
  const candleAccents = ['#D8B268', '#D99BA5', '#C9B9DB', '#EBC4A8', '#9DB09A'];
  const candles: CandleRig[] = [];
  const wickMat = new THREE.MeshBasicMaterial({ color: '#241C1B' });
  const outerFlameGeo = new THREE.ConeGeometry(0.048, 0.17, 14);
  outerFlameGeo.translate(0, 0.085, 0);
  const innerFlameGeo = new THREE.ConeGeometry(0.024, 0.1, 12);
  innerFlameGeo.translate(0, 0.05, 0);

  for (let i = 0; i < candleCount; i++) {
    const spread = (i - (candleCount - 1) / 2) * 0.26;
    const cz = 0.08 + Math.abs(spread) * 0.32;
    const ch = i === Math.floor(candleCount / 2) ? 0.54 : 0.44 + (i % 2) * 0.05;

    const stripeTex = createCandleStripeTexture(candleAccents[i % candleAccents.length]);
    texturesToDispose.push(stripeTex);
    const candleMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.42, metalness: 0.06 });

    const cGroup = new THREE.Group();
    cGroup.position.set(spread, topY + 0.03, cz);

    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.034, 16), brassMat);
    holder.position.y = 0.017;
    cGroup.add(holder);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, ch, 16), candleMat);
    body.position.y = ch * 0.5 + 0.02;
    body.castShadow = true;
    cGroup.add(body);

    const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.055, 6), wickMat);
    wick.position.y = ch + 0.042;
    cGroup.add(wick);

    const flameOuter = new THREE.Mesh(
      outerFlameGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.45, 0.88, 0.34),
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    flameOuter.position.y = ch + 0.055;
    cGroup.add(flameOuter);

    const flameInner = new THREE.Mesh(
      innerFlameGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.65, 1.48, 1.05),
        transparent: true,
        opacity: 1,
        depthWrite: false,
      }),
    );
    flameInner.position.y = ch + 0.058;
    cGroup.add(flameInner);

    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glowSprite.position.y = ch + 0.13;
    glowSprite.scale.set(0.24, 0.24, 1);
    cGroup.add(glowSprite);

    root.add(cGroup);
    candles.push({
      flameOuter,
      flameInner,
      glowSprite,
      tipWorldLocal: new THREE.Vector3(cGroup.position.x, topY + 0.03 + ch + 0.11, cGroup.position.z),
      phase: i * 1.45,
      baseScale: 1,
      lit: 1,
    });
  }

  // 4. Multi-layer detachable 3D cake wedge slice matching Tier 1's sponge interior!
  const cakeSlice = new THREE.Group();
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(0, 0);
  wedgeShape.lineTo(0.86, 0);
  wedgeShape.absarc(0, 0, 0.86, 0, 0.56, false);
  wedgeShape.closePath();

  const spongeMat = new THREE.MeshStandardMaterial({ color: '#DEC296', roughness: 0.82 });
  const creamFillMat = new THREE.MeshStandardMaterial({ color: '#E9DBC6', roughness: 0.72 });
  const berryCreamMat = new THREE.MeshStandardMaterial({ color: '#D08898', roughness: 0.72 });
  const ivoryIcingMat = new THREE.MeshStandardMaterial({ color: '#E6D2B8', roughness: 0.68 });

  const makeSliceLayer = (h: number, y: number, mat: THREE.Material) => {
    const geo = new THREE.ExtrudeGeometry(wedgeShape, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y;
    m.castShadow = true;
    return m;
  };
  cakeSlice.add(makeSliceLayer(0.18, 0, spongeMat));
  cakeSlice.add(makeSliceLayer(0.08, 0.18, creamFillMat));
  cakeSlice.add(makeSliceLayer(0.18, 0.26, spongeMat));
  cakeSlice.add(makeSliceLayer(0.08, 0.44, berryCreamMat));
  cakeSlice.add(makeSliceLayer(0.14, 0.52, spongeMat));
  cakeSlice.add(makeSliceLayer(0.07, 0.66, ivoryIcingMat));

  const sliceRose = createGardenRose('#D696A0', 0.52);
  sliceRose.position.set(0.56, 0.78, -0.18);
  cakeSlice.add(sliceRose);

  cakeSlice.position.set(-0.612, 0.84, 0.204);
  cakeSlice.rotation.set(0, -3.1, 0);
  cakeSlice.visible = false;
  root.add(cakeSlice);

  // Soft intimate warm candlelight (controlled falloff, zero overexposure!)
  const candleLight = new THREE.PointLight('#FFCC78', 1.25, 5.8, 2.0);
  candleLight.position.set(0, topY + 0.72, 0.22);
  root.add(candleLight);

  return {
    root,
    candles,
    candleLight,
    cakeSlice,
    tier1CutReveal,
    tier1SolidCap,
    dispose: () => {
      texturesToDispose.forEach((t) => t.dispose());
      disposeGroup(root);
    },
  };
}

/**
 * True-to-life pear-shaped latex balloon geometry (broad upper dome tapering to pinched neck).
 */
export function createRealisticBalloonGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.58),
    new THREE.Vector2(0.036, -0.575),
    new THREE.Vector2(0.068, -0.53),
    new THREE.Vector2(0.11, -0.45),
    new THREE.Vector2(0.21, -0.34),
    new THREE.Vector2(0.32, -0.18),
    new THREE.Vector2(0.42, 0.02),
    new THREE.Vector2(0.47, 0.22),
    new THREE.Vector2(0.455, 0.39),
    new THREE.Vector2(0.39, 0.52),
    new THREE.Vector2(0.27, 0.61),
    new THREE.Vector2(0.13, 0.66),
    new THREE.Vector2(0.0, 0.675),
  ];
  return new THREE.LatheGeometry(pts, 36);
}

/**
 * Populates a transparent crystal balloon mesh with visible shimmering champagne-gold confetti dots!
 */
export function addBalloonConfettiInside(balloonMesh: THREE.Mesh, count = 16): void {
  const speckGeo = new THREE.CircleGeometry(0.046, 6);
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#E5BE6C',
    roughness: 0.2,
    metalness: 0.85,
    side: THREE.DoubleSide,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: '#EBBEC5',
    roughness: 0.28,
    metalness: 0.5,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
    const h = -0.28 + (i % 5) * 0.16;
    const r = 0.2 + Math.sin(i * 1.9) * 0.1;
    const speck = new THREE.Mesh(speckGeo, i % 3 === 0 ? blushMat : goldMat);
    speck.position.set(Math.cos(theta) * r, h, Math.sin(theta) * r);
    speck.rotation.set(i * 0.7, theta + 0.5, i * 0.3);
    balloonMesh.add(speck);
  }
}

/**
 * Glossy luxury balloon (supports solid pearl/metallic OR transparent confetti-filled crystal!).
 */
export function createBalloonGroup(
  colorHex: string,
  basePos: THREE.Vector3,
  idx: number,
  isConfetti = false,
): BalloonRig {
  const group = new THREE.Group();
  group.position.copy(basePos);

  const balloonGeo = createRealisticBalloonGeometry();
  const isGold = colorHex.toLowerCase() === '#c49b4e' || colorHex.toLowerCase() === '#d8b268';
  const balloonMat = isConfetti
    ? new THREE.MeshPhysicalMaterial({
        color: '#EAE0D6',
        roughness: 0.16,
        metalness: 0.02,
        transparent: true,
        opacity: 0.28,
        clearcoat: 0.68,
        clearcoatRoughness: 0.14,
        reflectivity: 0.62,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: colorHex,
        roughness: isGold ? 0.26 : 0.34,
        metalness: isGold ? 0.56 : 0.04,
        clearcoat: 0.62,
        clearcoatRoughness: 0.16,
        reflectivity: 0.62,
        sheen: 0.18,
        sheenRoughness: 0.45,
        sheenColor: new THREE.Color('#EFE4D6'),
      });

  const mesh = new THREE.Mesh(balloonGeo, balloonMat);
  if (isConfetti) {
    mesh.renderOrder = 2;
    addBalloonConfettiInside(mesh, 18);
  }
  mesh.castShadow = !isConfetti;
  mesh.receiveShadow = true;
  mesh.layers.enable(1);
  mesh.userData = { interactType: 'balloon', index: idx };
  group.add(mesh);

  const collarMat = isConfetti
    ? new THREE.MeshStandardMaterial({ color: '#FAF0E2', roughness: 0.4 })
    : balloonMat;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.017, 8, 16), collarMat);
  collar.position.set(0, -0.58, 0);
  collar.rotation.x = Math.PI / 2;
  group.add(collar);

  const lip = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.07, 12), collarMat);
  lip.position.set(0, -0.625, 0);
  group.add(lip);

  // Flowing champagne curling satin ribbon
  const strCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.59, 0),
    new THREE.Vector3(0.05, -0.94, 0.04),
    new THREE.Vector3(-0.08, -1.32, -0.04),
    new THREE.Vector3(0.09, -1.68, 0.05),
    new THREE.Vector3(-0.04, -2.02, -0.03),
    new THREE.Vector3(0.03, -2.35, 0.02),
  ]);
  const stringMesh = new THREE.Mesh(
    new THREE.TubeGeometry(strCurve, 22, 0.0085, 6, false),
    new THREE.MeshStandardMaterial({ color: '#DFBE7A', roughness: 0.45, metalness: 0.48 }),
  );
  group.add(stringMesh);

  return {
    group,
    hitMesh: mesh,
    basePos: basePos.clone(),
    phase: idx * 1.3 + Math.random() * 2,
    floatSpeed: 0.48 + Math.random() * 0.25,
    swayAmp: 0.14 + Math.random() * 0.1,
    released: false,
    releaseVel: new THREE.Vector3(),
    popped: false,
    popTime: 0,
  };
}

/**
 * Suspended brushed champagne-gold 5-point beveled ceiling/wishing star with delicate hanging filament.
 */
export function createInteractiveStarGroup(
  pos: THREE.Vector3,
  wishIndex: number,
  glowTex: THREE.Texture,
): InteractiveStarRig {
  const group = new THREE.Group();
  group.position.copy(pos);

  const shape = new THREE.Shape();
  const spikes = 5;
  const outerR = 0.22;
  const innerR = 0.1;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.022,
    bevelSegments: 3,
  });
  starGeo.center();

  const starMat = new THREE.MeshPhysicalMaterial({
    color: '#DFBA6E',
    roughness: 0.18,
    metalness: 0.94,
    clearcoat: 0.85,
  });

  const mesh = new THREE.Mesh(starGeo, starMat);
  group.add(mesh);

  // Delicate gold hanging wire up to ceiling cornice (nothing floats without visual support!)
  const wireLen = Math.max(0.8, 7.6 - pos.y);
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, wireLen, 6),
    new THREE.MeshStandardMaterial({ color: '#E2C584', roughness: 0.3, metalness: 0.8 }),
  );
  wire.position.y = wireLen * 0.5 + 0.16;
  group.add(wire);

  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.layers.enable(1);
  hitMesh.userData = { interactType: 'star', wishIndex };
  group.add(hitMesh);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  halo.scale.set(0.01, 0.01, 1);
  group.add(halo);

  return {
    group,
    hitMesh,
    mesh,
    halo,
    basePos: pos.clone(),
    phase: wishIndex * 1.15,
    wishIndex,
  };
}

/**
 * Refined scalloped ivory, blush & champagne-gold hanging pennant banner.
 */
export function createBuntingGarlandGroup(): THREE.Group {
  const group = new THREE.Group();
  const colors = BIRTHDAY_CONFIG.palette.banners;

  const makeStrand = (yHeight: number, zDepth: number, span: number, sag: number, count: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-span, yHeight + 0.5, zDepth),
      new THREE.Vector3(-span * 0.5, yHeight - sag * 0.48, zDepth + 0.22),
      new THREE.Vector3(0, yHeight - sag, zDepth + 0.3),
      new THREE.Vector3(span * 0.5, yHeight - sag * 0.48, zDepth + 0.22),
      new THREE.Vector3(span, yHeight + 0.5, zDepth),
    ]);

    const cord = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.016, 6, false),
      new THREE.MeshStandardMaterial({ color: '#DFBA6E', roughness: 0.35, metalness: 0.78 }),
    );
    group.add(cord);

    const flagShape = new THREE.Shape();
    flagShape.moveTo(-0.22, 0);
    flagShape.lineTo(0.22, 0);
    flagShape.lineTo(0.18, -0.34);
    flagShape.absarc(0, -0.34, 0.18, 0, Math.PI, true);
    flagShape.closePath();
    const flagGeo = new THREE.ExtrudeGeometry(flagShape, {
      depth: 0.014,
      bevelEnabled: false,
    });

    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const p = curve.getPoint(t);
      const flag = new THREE.Mesh(
        flagGeo,
        new THREE.MeshPhysicalMaterial({
          color: colors[i % colors.length],
          roughness: 0.46,
          metalness: i % 3 === 2 ? 0.52 : 0.06,
          clearcoat: 0.15,
        }),
      );
      flag.position.copy(p);
      flag.rotation.y = (t - 0.5) * -0.22;
      group.add(flag);
    }
  };

  makeStrand(5.15, -4.45, 7.6, 0.72, 13);
  return group;
}
