import * as THREE from 'three';
import { createFloralArrangement } from './botanicals';
import { createCheerBubbleTexture, createTableclothTexture } from './textures';

/**
 * Pixar-inspired stylized 3D characters, luxury round banquet table with pleated linen cloth,
 * tapered brass candlesticks, floral centerpieces, dessert plate, and overhead fairy-light swags.
 */

export interface MayaRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  rightArmPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  rightWristPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  leftWristPivot: THREE.Group;
  knifeGroup: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  dispose: () => void;
}

export interface ClappingFriendRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  leftWristPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  rightWristPivot: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  cheerBubble: THREE.Sprite | null;
  phase: number;
  baseY: number;
  dispose: () => void;
}

export interface FriendStyle {
  position: [number, number, number];
  rotationY: number;
  skin: string;
  outfit: string;
  accent: string;
  hair: string;
  hairStyle: 'chignon' | 'short' | 'curly' | 'bob';
  garment: 'dress' | 'suit';
  cheerText?: string;
}

function disposeObj(root: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      if (o.geometry && !o.geometry.userData?.shared) geos.add(o.geometry);
      if (Array.isArray(o.material)) o.material.forEach((m) => mats.add(m));
      else if (o.material) mats.add(o.material);
    } else if (o instanceof THREE.Sprite) {
      const m = o.material as THREE.SpriteMaterial;
      m.map?.dispose();
      mats.add(m);
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}

let _sharedIrisTex: THREE.CanvasTexture | null = null;

function getIrisTexture(): THREE.CanvasTexture {
  if (_sharedIrisTex) return _sharedIrisTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Warm soulful dark-amber/espresso iris with limbal ring & crisp pupil
  const outer = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.48);
  outer.addColorStop(0, '#5E3A24');
  outer.addColorStop(0.45, '#3E2417');
  outer.addColorStop(0.84, '#24140D');
  outer.addColorStop(1, '#180D09');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Subtle radial iris fibers
  ctx.strokeStyle = 'rgba(182, 132, 86, 0.28)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * size * 0.18, cy + Math.sin(a) * size * 0.18);
    ctx.lineTo(cx + Math.cos(a) * size * 0.41, cy + Math.sin(a) * size * 0.41);
    ctx.stroke();
  }

  // Deep black pupil center
  ctx.fillStyle = '#0D0908';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.21, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _sharedIrisTex = tex;
  return tex;
}

function addExpressiveFace(
  headGroup: THREE.Group,
  skinMat: THREE.Material,
  hairMat: THREE.Material,
  blushHex = '#E38A92',
  lipHex = '#9E4752',
  withEarrings = false,
): { leftEye: THREE.Mesh; rightEye: THREE.Mesh } {
  // Sculpted tapered oval head with realistic cranium, soft cheeks, jawline & gentle chin
  const headPts = [
    new THREE.Vector2(0.0, -0.31),
    new THREE.Vector2(0.095, -0.295), // soft rounded chin
    new THREE.Vector2(0.185, -0.23), // gentle jawline
    new THREE.Vector2(0.258, -0.11), // soft lower cheek
    new THREE.Vector2(0.286, 0.02), // cheekbone width
    new THREE.Vector2(0.282, 0.145), // temple / brow
    new THREE.Vector2(0.235, 0.265), // rounded forehead
    new THREE.Vector2(0.135, 0.335),
    new THREE.Vector2(0.0, 0.35),
  ];
  const head = new THREE.Mesh(new THREE.LatheGeometry(headPts, 32), skinMat);
  head.scale.set(0.98, 1.0, 1.02);
  head.castShadow = true;
  headGroup.add(head);

  // Subtle sculpted ears with dainty optional pearl earring studs
  const earGeo = new THREE.SphereGeometry(0.064, 12, 10);
  earGeo.scale(0.46, 1.02, 0.72);
  const earringMat = new THREE.MeshPhysicalMaterial({
    color: '#F4E6CE',
    roughness: 0.18,
    metalness: 0.25,
    clearcoat: 0.85,
  });
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.282, -0.015, -0.02);
    headGroup.add(ear);
    if (withEarrings) {
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), earringMat);
      stud.position.set(side * 0.29, -0.068, 0.005);
      headGroup.add(stud);
    }
  }

  // Sculpted natural nose (bridge + rounded tip + subtle nostril wings)
  const noseBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.068, 6, 10), skinMat);
  noseBridge.position.set(0, 0.018, 0.278);
  noseBridge.rotation.x = -0.22;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.029, 14, 12), skinMat);
  noseTip.scale.set(1.02, 0.86, 1.04);
  noseTip.position.set(0, -0.032, 0.3);
  headGroup.add(noseTip);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), skinMat);
    wing.position.set(side * 0.024, -0.042, 0.285);
    headGroup.add(wing);
  }

  // Layered realistic eyes: almond sclera, textured radial iris, dual catchlights, eyelid crease & lashes
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: '#FBF6EE',
    roughness: 0.14,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  });
  const irisMat = new THREE.MeshPhysicalMaterial({
    map: getIrisTexture(),
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const lashMat = new THREE.MeshStandardMaterial({ color: '#1F1312', roughness: 0.5 });

  const makeEye = (side: -1 | 1): THREE.Mesh => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 18, 14), scleraMat);
    eye.scale.set(1.12, 0.92, 0.62);
    eye.position.set(side * 0.098, 0.048, 0.252);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), irisMat);
    iris.position.set(0, -0.002, 0.0485);
    eye.add(iris);

    // Primary window catchlight + subtle secondary sparkle
    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 8), glintMat);
    glint1.position.set(0.011, 0.012, 0.052);
    eye.add(glint1);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), glintMat);
    glint2.position.set(-0.01, -0.011, 0.051);
    eye.add(glint2);

    headGroup.add(eye);

    // Soft upper eyelid crease (subtle warm shading above lash line)
    const creaseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.052, 0.086, 0.264),
      new THREE.Vector3(side * 0.098, 0.098, 0.272),
      new THREE.Vector3(side * 0.146, 0.082, 0.252),
    ]);
    headGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(creaseCurve, 10, 0.005, 5, false),
        new THREE.MeshBasicMaterial({ color: '#8A5644', transparent: true, opacity: 0.34 }),
      ),
    );

    // Lush tapered curved upper lash line
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.052, 0.06, 0.272),
      new THREE.Vector3(side * 0.098, 0.08, 0.286),
      new THREE.Vector3(side * 0.148, 0.064, 0.264),
    ]);
    headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 12, 0.0085, 6, false), lashMat));

    // Soft shaped arched eyebrow
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.044, 0.128, 0.266),
      new THREE.Vector3(side * 0.098, 0.148, 0.274),
      new THREE.Vector3(side * 0.154, 0.128, 0.246),
    ]);
    headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(browCurve, 10, 0.011, 6, false), hairMat));

    return eye;
  };

  const leftEye = makeEye(-1);
  const rightEye = makeEye(1);

  // Soft blended rosy cheek blush
  const blushMat = new THREE.MeshBasicMaterial({ color: blushHex, transparent: true, opacity: 0.26, depthWrite: false });
  const blushGeo = new THREE.CircleGeometry(0.068, 18);
  for (const side of [-1, 1]) {
    const b = new THREE.Mesh(blushGeo, blushMat);
    b.position.set(side * 0.158, -0.042, 0.242);
    b.rotation.y = side * 0.44;
    headGroup.add(b);
  }

  // Sculpted warm natural smile (upper cupid's-bow lip, fuller lower lip & subtle teeth glint)
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: lipHex,
    roughness: 0.34,
    sheen: 0.25,
    sheenColor: new THREE.Color('#F2B8BE'),
  });
  const teethMat = new THREE.MeshStandardMaterial({ color: '#F7F1E8', roughness: 0.3 });

  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.078, -0.106, 0.246),
    new THREE.Vector3(-0.032, -0.102, 0.272),
    new THREE.Vector3(0, -0.108, 0.278),
    new THREE.Vector3(0.032, -0.102, 0.272),
    new THREE.Vector3(0.078, -0.106, 0.246),
  ]);
  headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 14, 0.012, 7, false), lipMat));

  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.074, -0.11, 0.246),
    new THREE.Vector3(0, -0.152, 0.272),
    new THREE.Vector3(0.074, -0.11, 0.246),
  ]);
  headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 14, 0.016, 8, false), lipMat));

  // Subtle warm pearly smile reveal between lips
  const teethCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.056, -0.114, 0.252),
    new THREE.Vector3(0, -0.132, 0.268),
    new THREE.Vector3(0.056, -0.114, 0.252),
  ]);
  headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(teethCurve, 10, 0.008, 6, false), teethMat));

  return { leftEye, rightEye };
}

/**
 * Stylish thin champagne-gold rounded eyeglasses fitted cleanly to Aarti's face.
 */
function addEyeglasses(headGroup: THREE.Group, goldMat: THREE.Material): void {
  const glasses = new THREE.Group();
  glasses.position.set(0, 0.048, 0.305);

  const lensMat = new THREE.MeshPhysicalMaterial({
    color: '#FAF6EE',
    roughness: 0.06,
    metalness: 0.04,
    transparent: true,
    opacity: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
  });

  // Left & right thin rounded-cat-eye rims + subtle reflective lenses
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0075, 10, 32), goldMat);
    rim.scale.set(1.12, 0.96, 1.0);
    rim.position.set(side * 0.098, 0, 0);
    glasses.add(rim);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.065, 24), lensMat);
    lens.scale.set(1.12, 0.96, 1.0);
    lens.position.set(side * 0.098, 0, 0.001);
    glasses.add(lens);

    // Subtle tiny nose pad resting gently on the nose bridge
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), goldMat);
    pad.position.set(side * 0.026, -0.012, -0.016);
    glasses.add(pad);

    // Thin temple arm extending cleanly back over the ear
    const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.31, 8), goldMat);
    temple.rotation.x = Math.PI / 2;
    temple.rotation.y = side * -0.14;
    temple.position.set(side * 0.175, 0.008, -0.148);
    glasses.add(temple);
  }

  // Delicate curved nose bridge linking both frames
  const bridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.024, 0.012, -0.001),
    new THREE.Vector3(0, 0.022, 0.006),
    new THREE.Vector3(0.024, 0.012, -0.001),
  ]);
  glasses.add(new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 8, 0.0065, 6, false), goldMat));

  headGroup.add(glasses);
}

/**
 * Sculpted stylized-realistic 5-finger articulated hand (contoured palm + thumb + 4 curved fingers).
 * Palm faces inward toward body center so left/right hands meet naturally during clapping or grip a handle cleanly.
 */
function buildDetailedHand(
  skinMat: THREE.Material,
  side: -1 | 1,
  mode: 'open' | 'grip' | 'relaxed',
): THREE.Group {
  const wrist = new THREE.Group();

  // Contoured palm (thin along X so left/right palms face each other cleanly)
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skinMat);
  palm.scale.set(0.42, 0.92, 1.05);
  palm.position.set(0, 0.008, 0.048);
  wrist.add(palm);

  // Subtle wrist cuff knuckle rounding
  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
  heel.scale.set(0.62, 0.85, 0.9);
  heel.position.set(0, 0, 0.008);
  wrist.add(heel);

  // Individual finger lengths (index, middle, ring, pinky) & vertical offsets
  const fingerSpecs: Array<{ y: number; len: number; curl: number; splay: number }> =
    mode === 'grip'
      ? [
          { y: 0.034, len: 0.068, curl: 1.25, splay: 0.02 },
          { y: 0.012, len: 0.074, curl: 1.32, splay: 0 },
          { y: -0.011, len: 0.068, curl: 1.35, splay: -0.02 },
          { y: -0.031, len: 0.054, curl: 1.4, splay: -0.04 },
        ]
      : mode === 'open'
        ? [
            { y: 0.034, len: 0.074, curl: 0.16, splay: 0.08 },
            { y: 0.012, len: 0.084, curl: 0.12, splay: 0.01 },
            { y: -0.011, len: 0.076, curl: 0.16, splay: -0.04 },
            { y: -0.031, len: 0.058, curl: 0.22, splay: -0.1 },
          ]
        : [
            { y: 0.034, len: 0.072, curl: 0.34, splay: 0.06 },
            { y: 0.012, len: 0.08, curl: 0.38, splay: 0.01 },
            { y: -0.011, len: 0.072, curl: 0.44, splay: -0.04 },
            { y: -0.031, len: 0.056, curl: 0.5, splay: -0.08 },
          ];

  const inwardDir = -side; // +1 for left hand, -1 for right hand
  fingerSpecs.forEach((f) => {
    const fBase = new THREE.Group();
    fBase.position.set(0, f.y, 0.088);
    fBase.rotation.x = -f.splay;

    // Proximal segment
    const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, f.len * 0.52, 4, 8), skinMat);
    seg1.rotation.x = Math.PI / 2;
    seg1.position.z = f.len * 0.32;
    fBase.add(seg1);

    // Subtle natural inward curl for distal segment
    const tipPivot = new THREE.Group();
    tipPivot.position.set(0, 0, f.len * 0.58);
    tipPivot.rotation.y = inwardDir * f.curl;

    const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, f.len * 0.38, 4, 8), skinMat);
    seg2.rotation.x = Math.PI / 2;
    seg2.position.z = f.len * 0.24;
    tipPivot.add(seg2);

    fBase.add(tipPivot);
    wrist.add(fBase);
  });

  // Articulated thumb angled upward & slightly forward/inward
  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(inwardDir * 0.012, 0.046, 0.042);
  thumbPivot.rotation.set(-0.55, inwardDir * (mode === 'grip' ? 0.92 : 0.28), 0);
  const thumbSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 0.046, 4, 8), skinMat);
  thumbSeg.rotation.x = Math.PI / 2;
  thumbSeg.position.z = 0.028;
  thumbPivot.add(thumbSeg);
  wrist.add(thumbPivot);

  return wrist;
}

/**
 * Aarti: Birthday centerpiece wearing a dusty-rose & champagne-gold tiered tulle gown,
 * sculpted wavy hair, botanical gold tiara, and articulated 5-finger hands with gold cake server.
 */
export function createMayaHero(): MayaRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: '#D6A17E',
    roughness: 0.68,
    metalness: 0.02,
    sheen: 0.12,
    sheenColor: new THREE.Color('#EBB9AA'),
  });
  const gownMat = new THREE.MeshPhysicalMaterial({
    color: '#B56372',
    roughness: 0.72,
    metalness: 0.02,
    sheen: 0.3,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color('#E5BDC4'),
  });
  const tulleOverlayMat = new THREE.MeshPhysicalMaterial({
    color: '#D8A4AE',
    roughness: 0.76,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#241714', roughness: 0.54, metalness: 0.06 });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#C59A4B',
    roughness: 0.28,
    metalness: 0.88,
    clearcoat: 0.32,
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#F3DFB1', roughness: 0.35, metalness: 0.45 });
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: '#EFE8DB',
    roughness: 0.14,
    metalness: 0.94,
    clearcoat: 0.85,
  });

  // Grounded dainty ballet flats peeking beneath gown
  for (const side of [-1, 1]) {
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), shoeMat);
    shoe.scale.set(0.8, 0.42, 1.45);
    shoe.position.set(side * 0.13, 0.04, 0.08);
    bodyGroup.add(shoe);
  }

  // Sculpted A-line tiered tulle gown skirt (LatheGeometry)
  const skirtPts = [
    new THREE.Vector2(0.0, 0.04),
    new THREE.Vector2(0.58, 0.04),
    new THREE.Vector2(0.52, 0.36),
    new THREE.Vector2(0.4, 0.72),
    new THREE.Vector2(0.24, 1.08),
    new THREE.Vector2(0.22, 1.12),
    new THREE.Vector2(0.0, 1.12),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 36), gownMat);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  bodyGroup.add(skirt);

  // Soft sheer blush tulle overskirt ruffle
  const tulle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.62, 0.86, 32, 1, true), tulleOverlayMat);
  tulle.position.y = 0.62;
  bodyGroup.add(tulle);

  // Sculpted fitted bodice (LatheGeometry)
  const torsoPts = [
    new THREE.Vector2(0.22, 1.08),
    new THREE.Vector2(0.26, 1.36),
    new THREE.Vector2(0.27, 1.56),
    new THREE.Vector2(0.2, 1.69),
    new THREE.Vector2(0.08, 1.72),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), gownMat);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Champagne-gold waist belt & dainty front bow
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.036, 12, 32), goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.1;
  bodyGroup.add(belt);
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 14), goldMat);
    loop.position.set(side * 0.05, 1.1, 0.25);
    bodyGroup.add(loop);
  }

  // Slender neck + dainty pearl necklace
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.19, 16), skinMat);
  neck.position.y = 1.76;
  bodyGroup.add(neck);
  const necklace = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.014, 8, 22),
    new THREE.MeshPhysicalMaterial({ color: '#FAF3E8', roughness: 0.22, clearcoat: 0.8 }),
  );
  necklace.rotation.x = Math.PI * 0.55;
  necklace.position.set(0, 1.69, 0.03);
  bodyGroup.add(necklace);

  // Expressive head + layered flowing dark hair + botanical gold tiara
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.07, 0);
  const { leftEye, rightEye } = addExpressiveFace(headGroup, skinMat, hairMat, '#E38A92', '#A64655', true);
  addEyeglasses(headGroup, goldMat);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.position.y = 0.035;
  hairCap.rotation.x = -0.18;
  headGroup.add(hairCap);

  // Side-swept soft bangs
  for (const side of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.18, 6, 10), hairMat);
    bang.position.set(side * 0.16, 0.18, 0.22);
    bang.rotation.set(0.25, 0, side * 0.68);
    headGroup.add(bang);
  }
  // Cascading glossy hair waves
  for (const side of [-1, 1]) {
    const wave = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.44, 8, 12), hairMat);
    wave.position.set(side * 0.26, -0.16, -0.06);
    wave.rotation.z = side * -0.14;
    headGroup.add(wave);
  }
  const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.38, 10, 14), hairMat);
  backHair.position.set(0, -0.15, -0.19);
  headGroup.add(backHair);

  // Jeweled champagne-gold botanical tiara
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 0.295, 0.02);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.018, 10, 26), goldMat);
  band.rotation.x = Math.PI / 2;
  crownGroup.add(band);
  for (let i = -2; i <= 2; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.026, i === 0 ? 0.12 : 0.08, 6), goldMat);
    const a = i * 0.4;
    spike.position.set(Math.sin(a) * 0.17, i === 0 ? 0.065 : 0.04, Math.cos(a) * 0.17);
    crownGroup.add(spike);
  }
  headGroup.add(crownGroup);
  bodyGroup.add(headGroup);

  // Articulated multi-joint arms (shoulder -> upper arm -> elbow -> forearm -> wrist -> 5-finger hand)
  const createArm = (
    side: -1 | 1,
    handMode: 'grip' | 'relaxed',
  ): { shoulder: THREE.Group; elbow: THREE.Group; wrist: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.285, 1.58, 0.04);

    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), gownMat);
    puff.scale.set(1.05, 0.92, 0.95);
    shoulder.add(puff);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.21, 8, 12), skinMat);
    upperArm.position.set(side * 0.02, -0.15, 0.05);
    upperArm.rotation.set(-0.32, 0, side * 0.1);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.036, -0.27, 0.095);
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), skinMat);
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.043, 0.21, 8, 12), skinMat);
    forearm.position.set(-side * 0.012, -0.05, 0.13);
    forearm.rotation.set(-1.18, 0, -side * 0.08);
    forearm.castShadow = true;
    elbow.add(forearm);

    // Subtle delicate champagne-gold bracelet on wrist
    const wristPos = new THREE.Vector3(-side * 0.026, -0.105, 0.255);
    const bracelet = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 8, 18), goldMat);
    bracelet.position.copy(wristPos);
    elbow.add(bracelet);

    const wrist = buildDetailedHand(skinMat, side, handMode);
    wrist.position.copy(wristPos);
    elbow.add(wrist);

    shoulder.add(elbow);
    return { shoulder, elbow, wrist };
  };

  const leftArm = createArm(-1, 'relaxed');
  leftArm.shoulder.rotation.set(-0.18, 0.12, -0.16);
  leftArm.elbow.rotation.set(-0.26, 0.18, 0);
  bodyGroup.add(leftArm.shoulder);

  const rightArm = createArm(1, 'grip');
  rightArm.shoulder.rotation.set(-0.36, -0.16, 0.12);
  rightArm.elbow.rotation.set(-0.28, -0.1, 0);

  // Gleaming champagne-gold cake server/knife cradled inside curled right-hand fingers (realistic length & balance)
  const knifeGroup = new THREE.Group();
  knifeGroup.position.set(-0.012, 0.005, 0.052);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.22, 12), goldMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.z = 0.02;
  knifeGroup.add(handle);
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.04, 12), goldMat);
  ferrule.rotation.x = Math.PI / 2;
  ferrule.position.z = 0.14;
  knifeGroup.add(ferrule);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.086, 0.68), steelMat);
  blade.position.set(0, -0.008, 0.49);
  knifeGroup.add(blade);
  rightArm.wrist.add(knifeGroup);
  bodyGroup.add(rightArm.shoulder);

  return {
    root,
    bodyGroup,
    headGroup,
    rightArmPivot: rightArm.shoulder,
    rightElbowPivot: rightArm.elbow,
    rightWristPivot: rightArm.wrist,
    leftArmPivot: leftArm.shoulder,
    leftElbowPivot: leftArm.elbow,
    leftWristPivot: leftArm.wrist,
    knifeGroup,
    leftEye,
    rightEye,
    dispose: () => disposeObj(root),
  };
}

/**
 * Charming stylized party guest in coordinated pastel attire (dress or tailored suit).
 */
export function createClappingFriend(style: FriendStyle, index: number): ClappingFriendRig {
  const root = new THREE.Group();
  root.position.set(style.position[0], style.position[1], style.position[2]);
  root.rotation.y = style.rotationY;

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: style.skin,
    roughness: 0.68,
    metalness: 0.02,
    sheen: 0.12,
    sheenColor: new THREE.Color('#EBB9AA'),
  });
  const outfitMat = new THREE.MeshPhysicalMaterial({
    color: style.outfit,
    roughness: 0.74,
    metalness: 0.02,
    sheen: 0.18,
    sheenColor: new THREE.Color('#EDE2D6'),
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: style.accent, roughness: 0.52, metalness: 0.24 });
  const hairMat = new THREE.MeshStandardMaterial({ color: style.hair, roughness: 0.56, metalness: 0.04 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: '#473D40', roughness: 0.72 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#3D2E2D', roughness: 0.5 });

  // Grounded shoes
  for (const side of [-1, 1]) {
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), shoeMat);
    shoe.scale.set(0.82, 0.44, 1.45);
    shoe.position.set(side * 0.13, 0.04, 0.08);
    bodyGroup.add(shoe);
  }

  if (style.garment === 'dress') {
    const skirtPts = [
      new THREE.Vector2(0.0, 0.24),
      new THREE.Vector2(0.46, 0.24),
      new THREE.Vector2(0.36, 0.65),
      new THREE.Vector2(0.22, 1.0),
      new THREE.Vector2(0.0, 1.0),
    ];
    const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 28), outfitMat);
    skirt.castShadow = true;
    bodyGroup.add(skirt);

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.26, 10), skinMat);
      leg.position.set(side * 0.13, 0.14, 0.02);
      bodyGroup.add(leg);
    }
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.032, 10, 26), accentMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 1.0;
    bodyGroup.add(sash);
  } else {
    // Tailored pastel party suit trousers & blazer hem
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.88, 12), trouserMat);
      leg.position.set(side * 0.125, 0.46, 0);
      leg.castShadow = true;
      bodyGroup.add(leg);
    }
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.24, 20), outfitMat);
    hem.position.y = 0.96;
    bodyGroup.add(hem);
  }

  // Sculpted torso / bodice
  const torsoPts = [
    new THREE.Vector2(0.21, 0.98),
    new THREE.Vector2(0.255, 1.32),
    new THREE.Vector2(0.255, 1.54),
    new THREE.Vector2(0.18, 1.66),
    new THREE.Vector2(0.08, 1.68),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 24), outfitMat);
  torso.castShadow = true;
  bodyGroup.add(torso);

  if (style.garment === 'suit') {
    // Soft ivory shirt V-neck & pocket square accent
    const shirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.065, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: '#FAF3E8', roughness: 0.55 }),
    );
    shirt.position.set(0, 1.48, 0.17);
    shirt.scale.set(1, 1, 0.42);
    bodyGroup.add(shirt);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.04, 0.02), accentMat);
    pocket.position.set(0.11, 1.44, 0.24);
    bodyGroup.add(pocket);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.095, 0.16, 14), skinMat);
  neck.position.y = 1.7;
  bodyGroup.add(neck);

  // Expressive head + distinct sculpted hairstyle
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.98, 0);
  const { leftEye, rightEye } = addExpressiveFace(
    headGroup,
    skinMat,
    hairMat,
    '#E08C90',
    style.garment === 'dress' ? '#A44C58' : '#8A4A48',
    style.garment === 'dress',
  );

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.325, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.y = 0.04;
  hairCap.rotation.x = -0.18;
  headGroup.add(hairCap);

  if (style.hairStyle === 'chignon') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), hairMat);
    bun.position.set(0, 0.08, -0.32);
    headGroup.add(bun);
    const pin = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 8, 16), accentMat);
    pin.position.set(0, 0.12, -0.26);
    headGroup.add(pin);
  } else if (style.hairStyle === 'bob') {
    for (const side of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 8, 10), hairMat);
      sh.position.set(side * 0.255, -0.09, -0.03);
      headGroup.add(sh);
    }
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.028), accentMat);
    clip.position.set(-0.2, 0.16, 0.22);
    clip.rotation.z = 0.45;
    headGroup.add(clip);
  } else if (style.hairStyle === 'curly') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), hairMat);
      puff.position.set(Math.cos(a) * 0.21, 0.21 + (i % 2) * 0.04, Math.sin(a) * 0.19 - 0.04);
      headGroup.add(puff);
    }
  } else {
    const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), hairMat);
    quiff.scale.set(1.3, 0.65, 1.0);
    quiff.position.set(0, 0.26, 0.1);
    headGroup.add(quiff);
  }
  bodyGroup.add(headGroup);

  // Articulated clapping arms (shoulder -> upper arm -> elbow -> forearm -> wrist -> open 5-finger palm)
  const makeClapArm = (
    side: -1 | 1,
  ): { shoulder: THREE.Group; elbow: THREE.Group; wrist: THREE.Group } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.27, 1.52, 0.06);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.2, 8, 12), outfitMat);
    upperArm.position.set(side * 0.022, -0.11, 0.08);
    upperArm.rotation.set(-0.56, 0, side * 0.12);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.044, -0.21, 0.165);
    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), outfitMat);
    elbow.add(elbowCap);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.2, 8, 12), outfitMat);
    forearm.position.set(-side * 0.018, 0.02, 0.145);
    forearm.rotation.set(Math.PI * 0.44, 0, -side * 0.09);
    forearm.castShadow = true;
    elbow.add(forearm);

    // Subtle ivory cuff at wrist for crisp silhouette
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.046, 0.036, 12),
      new THREE.MeshStandardMaterial({ color: style.garment === 'suit' ? '#F3ECE2' : style.skin, roughness: 0.62 }),
    );
    cuff.rotation.x = Math.PI * 0.44;
    cuff.position.set(-side * 0.032, 0.04, 0.265);
    elbow.add(cuff);

    const wrist = buildDetailedHand(skinMat, side, 'open');
    wrist.position.set(-side * 0.034, 0.042, 0.285);
    elbow.add(wrist);

    shoulder.add(elbow);
    return { shoulder, elbow, wrist };
  };

  const leftArm = makeClapArm(-1);
  const rightArm = makeClapArm(1);
  bodyGroup.add(leftArm.shoulder);
  bodyGroup.add(rightArm.shoulder);

  let cheerBubble: THREE.Sprite | null = null;
  if (style.cheerText) {
    const tex = createCheerBubbleTexture(style.cheerText);
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    cheerBubble = new THREE.Sprite(mat);
    cheerBubble.position.set(0, 2.75, 0.15);
    cheerBubble.scale.set(1.75, 0.52, 1);
    bodyGroup.add(cheerBubble);
  }

  return {
    root,
    bodyGroup,
    headGroup,
    leftArmPivot: leftArm.shoulder,
    leftElbowPivot: leftArm.elbow,
    leftWristPivot: leftArm.wrist,
    rightArmPivot: rightArm.shoulder,
    rightElbowPivot: rightArm.elbow,
    rightWristPivot: rightArm.wrist,
    leftEye,
    rightEye,
    cheerBubble,
    phase: index * 1.15,
    baseY: style.position[1],
    dispose: () => disposeObj(root),
  };
}

/**
 * Luxury round banquet table draped in pleated ivory satin cloth with champagne-gold trim,
 * dusty-rose chiffon runner, floral centerpieces, brass candlesticks, mini gifts & dessert plate.
 */
export function createPartyTableGroup(maxAnisotropy: number): {
  group: THREE.Group;
  slicePlatePos: THREE.Vector3;
  tableKnifeGroup: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const clothTex = createTableclothTexture(maxAnisotropy);

  const ivoryClothMat = new THREE.MeshPhysicalMaterial({
    map: clothTex,
    roughness: 0.86,
    metalness: 0.02,
    sheen: 0.2,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color('#EFE3D4'),
  });
  const roseRunnerMat = new THREE.MeshPhysicalMaterial({
    color: '#9F5A66',
    roughness: 0.82,
    metalness: 0.02,
    sheen: 0.24,
    sheenColor: new THREE.Color('#D8A8B2'),
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: '#C59A4B',
    roughness: 0.28,
    metalness: 0.88,
    clearcoat: 0.3,
  });

  // Floor-length pleated ivory satin tablecloth (surface y = 0, bottom grounded cleanly at y = -1.40)
  const drapePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(2.96, 0),
    new THREE.Vector2(3.04, -0.12),
    new THREE.Vector2(3.08, -0.68),
    new THREE.Vector2(3.15, -1.4),
    new THREE.Vector2(0, -1.4),
  ];
  const cloth = new THREE.Mesh(new THREE.LatheGeometry(drapePts, 64), ivoryClothMat);
  cloth.receiveShadow = true;
  cloth.castShadow = true;
  group.add(cloth);

  const rimTop = new THREE.Mesh(new THREE.TorusGeometry(2.98, 0.032, 12, 64), brassMat);
  rimTop.rotation.x = Math.PI / 2;
  rimTop.position.y = -0.02;
  group.add(rimTop);

  const rimHem = new THREE.Mesh(new THREE.TorusGeometry(3.14, 0.034, 10, 64), brassMat);
  rimHem.rotation.x = Math.PI / 2;
  rimHem.position.y = -1.36;
  group.add(rimHem);

  const runnerTop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.02, 5.95), roseRunnerMat);
  runnerTop.position.y = 0.01;
  runnerTop.receiveShadow = true;
  group.add(runnerTop);
  const runnerDrop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.32, 0.028), roseRunnerMat);
  runnerDrop.position.set(0, -0.66, 3.04);
  group.add(runnerDrop);

  // Low cascading garden floral centerpieces framing the cake (keeping left cutting zone open!)
  const leftFl = createFloralArrangement({ radius: 0.56, roseCount: 7, leafCount: 12, lavenderCount: 3, seed: 5 });
  leftFl.position.set(-2.12, 0.02, -1.18);
  group.add(leftFl);

  const backFl = createFloralArrangement({ radius: 0.52, roseCount: 6, leafCount: 10, lavenderCount: 3, seed: 31 });
  backFl.position.set(1.85, 0.02, -0.95);
  group.add(backFl);

  // Tall tapered brass candlesticks flanking behind the cake (clear of Aarti's cutting arm)
  const waxMat = new THREE.MeshStandardMaterial({ color: '#FBF4EA', roughness: 0.45 });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#FFD27A' });
  for (const [cx, cz, ch] of [
    [-0.96, -1.86, 0.68],
    [-0.56, -1.98, 0.52],
    [2.15, -0.25, 0.62],
  ]) {
    const holder = new THREE.Group();
    holder.position.set(cx, 0.02, cz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.06, 18), brassMat);
    base.position.y = 0.03;
    holder.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, ch, 12), brassMat);
    stem.position.y = ch * 0.5 + 0.05;
    holder.add(stem);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.04, 14), brassMat);
    cup.position.y = ch + 0.06;
    holder.add(cup);
    const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.32, 10), waxMat);
    taper.position.y = ch + 0.24;
    holder.add(taper);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.09, 10), flameMat);
    fl.position.y = ch + 0.44;
    holder.add(fl);
    group.add(holder);
  }

  // Miniature luxury keepsake gift boxes balancing the right side of the table
  const miniGifts: Array<[number, number, number, string, string]> = [
    [1.82, 1.15, 0.34, '#ECC6CB', '#D8B268'],
    [2.2, 0.85, 0.26, '#C9B9DB', '#FAF3E8'],
  ];
  miniGifts.forEach(([gx, gz, gs, col, rib]) => {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(gs, gs * 0.82, gs),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.46, sheen: 0.3 }),
    );
    b.position.set(gx, gs * 0.41 + 0.02, gz);
    b.rotation.y = -0.38;
    b.castShadow = true;
    group.add(b);
    const r = new THREE.Mesh(
      new THREE.BoxGeometry(gs + 0.02, gs * 0.84, 0.045),
      new THREE.MeshStandardMaterial({ color: rib, roughness: 0.28, metalness: 0.65 }),
    );
    r.position.copy(b.position);
    r.rotation.y = -0.38;
    group.add(r);
  });

  // Gold-rimmed porcelain dessert plate waiting within Aarti's natural cutting reach
  const platePos = new THREE.Vector3(-1.58, 0.02, 0.92);
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.42, 0.055, 36),
    new THREE.MeshPhysicalMaterial({
      color: '#FAF4EA',
      roughness: 0.16,
      metalness: 0.06,
      clearcoat: 0.92,
    }),
  );
  plate.position.copy(platePos);
  plate.receiveShadow = true;
  group.add(plate);

  const plateRim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.015, 8, 40), brassMat);
  plateRim.rotation.x = Math.PI / 2;
  plateRim.position.set(platePos.x, platePos.y + 0.026, platePos.z);
  group.add(plateRim);

  // Gleaming champagne-gold cake server resting right where Aarti sets her knife down!
  const tableKnifeGroup = new THREE.Group();
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: '#EFE8DB',
    roughness: 0.14,
    metalness: 0.94,
    clearcoat: 0.85,
  });
  const tHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.3, 12), brassMat);
  tHandle.rotation.z = Math.PI / 2;
  tHandle.position.set(-0.2, 0.04, 0);
  tableKnifeGroup.add(tHandle);
  const tFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 12), brassMat);
  tFerrule.rotation.z = Math.PI / 2;
  tFerrule.position.set(-0.03, 0.04, 0);
  tableKnifeGroup.add(tFerrule);
  const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.018, 0.115), steelMat);
  tBlade.position.set(0.41, 0.034, 0);
  tableKnifeGroup.add(tBlade);
  tableKnifeGroup.position.set(-1.12, 0.025, 0.25);
  tableKnifeGroup.rotation.y = -0.82;
  tableKnifeGroup.visible = false;
  group.add(tableKnifeGroup);

  return {
    group,
    slicePlatePos: new THREE.Vector3(platePos.x, platePos.y + 0.03, platePos.z),
    tableKnifeGroup,
    dispose: () => {
      clothTex.dispose();
      disposeObj(group);
    },
  };
}

/**
 * Delicate arched champagne-warm fairy-light swags twinkling gently high across the conservatory.
 */
export function createFairyLightsGroup(glowTex: THREE.Texture): {
  group: THREE.Group;
  bulbs: THREE.Sprite[];
  dispose: () => void;
} {
  const group = new THREE.Group();
  const bulbs: THREE.Sprite[] = [];
  const wireMat = new THREE.MeshBasicMaterial({ color: '#8A7356' });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#FFF2D6',
    emissive: new THREE.Color('#FFCA70'),
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const bulbGeo = new THREE.SphereGeometry(0.044, 10, 8);

  const addStrand = (yHeight: number, zDepth: number, span: number, sag: number, count: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-span, yHeight + 0.35, zDepth),
      new THREE.Vector3(-span * 0.5, yHeight - sag * 0.45, zDepth + 0.25),
      new THREE.Vector3(0, yHeight - sag, zDepth + 0.36),
      new THREE.Vector3(span * 0.5, yHeight - sag * 0.45, zDepth + 0.25),
      new THREE.Vector3(span, yHeight + 0.35, zDepth),
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.01, 6, false), wireMat));

    for (let i = 1; i <= count; i++) {
      const p = curve.getPoint(i / (count + 1));
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(p.x, p.y - 0.04, p.z);
      group.add(bulb);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      halo.position.copy(bulb.position);
      halo.scale.set(0.24, 0.24, 1);
      group.add(halo);
      bulbs.push(halo);
    }
  };

  addStrand(6.55, -4.1, 8.8, 0.55, 16);
  addStrand(6.1, -5.2, 10.2, 0.52, 18);

  return { group, bulbs, dispose: () => disposeObj(group) };
}
