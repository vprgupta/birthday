import * as THREE from 'three';

/**
 * Shared procedural botanical builders for the Enchanted Luxury Birthday Garden:
 * multi-petal roses/peonies, sage eucalyptus sprigs, lavender buds, and table/arch floral clusters.
 */

const _sharedGeos = {
  budCore: new THREE.SphereGeometry(0.065, 10, 8),
  petal: new THREE.SphereGeometry(0.082, 8, 6),
  leaf: new THREE.SphereGeometry(0.09, 7, 5),
  lavenderPip: new THREE.SphereGeometry(0.028, 6, 5),
  stem: new THREE.CylinderGeometry(0.011, 0.014, 0.24, 6),
};
_sharedGeos.petal.scale(0.85, 1.05, 0.32);
_sharedGeos.leaf.scale(0.65, 0.2, 1.6);
Object.values(_sharedGeos).forEach((geo) => {
  geo.userData.shared = true;
});

/**
 * Creates a sculpted stylized 3D rose/peony blossom with concentric cupped petals.
 */
export function createGardenRose(colorHex: string, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const c = new THREE.Color(colorHex);
  const innerMat = new THREE.MeshStandardMaterial({
    color: c.clone().multiplyScalar(0.9),
    roughness: 0.62,
    metalness: 0.02,
  });
  const outerMat = new THREE.MeshStandardMaterial({
    color: c,
    roughness: 0.56,
    metalness: 0.02,
  });

  const core = new THREE.Mesh(_sharedGeos.budCore, innerMat);
  core.scale.set(0.72, 0.68, 0.72);
  g.add(core);

  // Inner whorl (5 cupped petals)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(_sharedGeos.petal, innerMat);
    p.position.set(Math.cos(a) * 0.055, 0.01, Math.sin(a) * 0.055);
    p.rotation.set(0.35, -a + Math.PI / 2, 0);
    p.scale.setScalar(0.85);
    g.add(p);
  }
  // Outer whorl (7 fuller petals)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.25;
    const p = new THREE.Mesh(_sharedGeos.petal, outerMat);
    p.position.set(Math.cos(a) * 0.1, -0.012, Math.sin(a) * 0.1);
    p.rotation.set(0.85, -a + Math.PI / 2, 0);
    p.scale.setScalar(1.08);
    g.add(p);
  }

  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a low cascading luxury floral centerpiece cluster (sage eucalyptus + roses + lavender sprigs).
 */
export function createFloralArrangement(
  options: {
    radius?: number;
    roseCount?: number;
    leafCount?: number;
    lavenderCount?: number;
    palette?: string[];
    seed?: number;
  } = {},
): THREE.Group {
  const {
    radius = 0.55,
    roseCount = 8,
    leafCount = 14,
    lavenderCount = 5,
    palette = ['#FAF3E8', '#ECC6CB', '#C7828C', '#F2CFB9', '#D6C6E6'],
    seed: initialSeed = 19,
  } = options;

  let seed = initialSeed;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const group = new THREE.Group();

  const sageColors = ['#7D917A', '#8FA18C', '#6B7E68'];
  const leafMats = sageColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: 0.02 }),
  );
  const lavMat = new THREE.MeshStandardMaterial({ color: '#BFAAD4', roughness: 0.64, metalness: 0.02 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#61745D', roughness: 0.78 });

  // Outer sage eucalyptus leaves fanning outward
  for (let i = 0; i < leafCount; i++) {
    const a = (i / leafCount) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const dist = radius * (0.48 + rand() * 0.45);
    const leaf = new THREE.Mesh(_sharedGeos.leaf, leafMats[i % leafMats.length]);
    leaf.position.set(Math.cos(a) * dist, 0.04 + rand() * 0.14, Math.sin(a) * dist);
    leaf.rotation.set((rand() - 0.5) * 0.45, -a + Math.PI / 2, (rand() - 0.5) * 0.35);
    leaf.scale.setScalar(0.85 + rand() * 0.5);
    group.add(leaf);
  }

  // Soft lavender sprigs rising lightly between blossoms
  for (let i = 0; i < lavenderCount; i++) {
    const a = (i / lavenderCount) * Math.PI * 2 + 0.4;
    const sprig = new THREE.Group();
    const stem = new THREE.Mesh(_sharedGeos.stem, stemMat);
    stem.position.y = 0.12;
    sprig.add(stem);
    for (let k = 0; k < 5; k++) {
      const pip = new THREE.Mesh(_sharedGeos.lavenderPip, lavMat);
      pip.position.set((k % 2 === 0 ? 1 : -1) * 0.015, 0.18 + k * 0.042, 0);
      pip.scale.setScalar(1 - k * 0.08);
      sprig.add(pip);
    }
    sprig.position.set(Math.cos(a) * radius * 0.38, 0.04, Math.sin(a) * radius * 0.38);
    sprig.rotation.set((rand() - 0.5) * 0.35, 0, Math.cos(a) * -0.45);
    group.add(sprig);
  }

  // Clustered sculpted garden roses
  for (let i = 0; i < roseCount; i++) {
    const a = i === 0 ? 0 : ((i - 1) / Math.max(1, roseCount - 1)) * Math.PI * 2 + rand() * 0.3;
    const dist = i === 0 ? 0 : radius * (0.28 + rand() * 0.44);
    const rose = createGardenRose(palette[i % palette.length], 0.72 + rand() * 0.42);
    rose.position.set(Math.cos(a) * dist, i === 0 ? 0.2 : 0.1 + rand() * 0.12, Math.sin(a) * dist);
    rose.rotation.set((rand() - 0.5) * 0.55, rand() * Math.PI * 2, (rand() - 0.5) * 0.45);
    group.add(rose);
  }

  return group;
}

/**
 * Generates an instanced field of soft blush & ivory rose petals resting flush on the marble floor.
 */
export function createScatteredPetals(
  count: number,
  innerR: number,
  outerR: number,
  yHeight = 0.006,
): THREE.InstancedMesh {
  const petalGeo = new THREE.SphereGeometry(0.08, 7, 5);
  petalGeo.scale(0.85, 0.14, 1.15);
  const petalMat = new THREE.MeshStandardMaterial({
    roughness: 0.65,
    metalness: 0.02,
  });

  const mesh = new THREE.InstancedMesh(petalGeo, petalMat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const tones = ['#ECC6CB', '#FAF3E8', '#DDA0A8', '#F2CFB9', '#D6C6E6'];

  let seed = 313;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = innerR + Math.sqrt(rand()) * (outerR - innerR);
    dummy.position.set(Math.cos(a) * r, yHeight, Math.sin(a) * r);
    dummy.rotation.set((rand() - 0.5) * 0.14, rand() * Math.PI * 2, (rand() - 0.5) * 0.14);
    dummy.scale.setScalar(0.65 + rand() * 0.72);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    color.set(tones[i % tones.length]);
    mesh.setColorAt(i, color);
  }
  mesh.computeBoundingSphere();
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = true;
  return mesh;
}
