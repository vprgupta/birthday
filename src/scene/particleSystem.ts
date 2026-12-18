import * as THREE from 'three';
import { BIRTHDAY_CONFIG } from '../config/birthdayConfig';

interface ConfettiItem {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
  scale: number;
  life: number;
  maxLife: number;
}

interface SparkItem {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface SmokeItem {
  sprite: THREE.Sprite;
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  baseScale: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export class SceneParticleSystem {
  public group = new THREE.Group();

  private ambientPoints: THREE.Points;
  private ambientBase: Float32Array;
  private ambientCount: number;

  private confettiMesh: THREE.InstancedMesh;
  private confettiPool: ConfettiItem[] = [];
  private maxConfetti: number;

  private sparkPoints: THREE.Points;
  private sparkPositions: Float32Array;
  private sparkColors: Float32Array;
  private sparkPool: SparkItem[] = [];
  private maxSparks: number;

  private smokePool: SmokeItem[] = [];
  private cometMesh: THREE.Mesh;
  private cometGlow: THREE.Sprite;
  private cometTrailTimer = 0;

  constructor(glowTex: THREE.Texture, smokeTex: THREE.Texture, isMobile: boolean) {
    // 1. Ambient twinkling starfield + golden dust motes
    this.ambientCount = isMobile ? 220 : 420;
    const ambPos = new Float32Array(this.ambientCount * 3);
    const ambCol = new Float32Array(this.ambientCount * 3);
    this.ambientBase = new Float32Array(this.ambientCount * 3);

    const starColors = ['#FFF8DF', '#FFD980', '#BBD8FF', '#FFD1DC'];
    for (let i = 0; i < this.ambientCount; i++) {
      const r = 6 + Math.random() * 18;
      const theta = Math.random() * Math.PI * 2;
      const y = -2 + Math.random() * 15;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r - 3;

      ambPos[i * 3] = x;
      ambPos[i * 3 + 1] = y;
      ambPos[i * 3 + 2] = z;
      this.ambientBase[i * 3] = x;
      this.ambientBase[i * 3 + 1] = y;
      this.ambientBase[i * 3 + 2] = z;

      _color.set(starColors[i % starColors.length]);
      ambCol[i * 3] = _color.r;
      ambCol[i * 3 + 1] = _color.g;
      ambCol[i * 3 + 2] = _color.b;
    }

    const ambGeo = new THREE.BufferGeometry();
    ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
    ambGeo.setAttribute('color', new THREE.BufferAttribute(ambCol, 3));
    const ambMat = new THREE.PointsMaterial({
      size: isMobile ? 0.09 : 0.11,
      map: glowTex,
      transparent: true,
      opacity: 0.16,
      vertexColors: true,
      depthWrite: false,
    });
    this.ambientPoints = new THREE.Points(ambGeo, ambMat);
    this.group.add(this.ambientPoints);

    // 2. Instanced 3D tumbling confetti ribbons
    this.maxConfetti = isMobile ? 160 : 280;
    const confGeo = new THREE.PlaneGeometry(0.16, 0.085);
    const confMat = new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide,
      roughness: 0.28,
      metalness: 0.55,
    });
    this.confettiMesh = new THREE.InstancedMesh(confGeo, confMat, this.maxConfetti);
    this.confettiMesh.frustumCulled = false;

    const confPalette = BIRTHDAY_CONFIG.palette.confetti;
    for (let i = 0; i < this.maxConfetti; i++) {
      this.confettiPool.push({
        active: false,
        pos: new THREE.Vector3(0, -100, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        scale: 1,
        life: 0,
        maxLife: 4,
      });
      _dummy.position.set(0, -100, 0);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      this.confettiMesh.setMatrixAt(i, _dummy.matrix);
      _color.set(confPalette[i % confPalette.length]);
      this.confettiMesh.setColorAt(i, _color);
    }
    this.confettiMesh.instanceMatrix.needsUpdate = true;
    if (this.confettiMesh.instanceColor) this.confettiMesh.instanceColor.needsUpdate = true;
    this.group.add(this.confettiMesh);

    // 3. Additive sparkle & firework burst buffer
    this.maxSparks = isMobile ? 420 : 800;
    this.sparkPositions = new Float32Array(this.maxSparks * 3);
    this.sparkColors = new Float32Array(this.maxSparks * 3);
    for (let i = 0; i < this.maxSparks; i++) {
      this.sparkPool.push({
        active: false,
        pos: new THREE.Vector3(0, -100, 0),
        vel: new THREE.Vector3(),
        color: new THREE.Color('#FFE082'),
        size: 1,
        life: 0,
        maxLife: 1,
        gravity: 2.2,
      });
      this.sparkPositions[i * 3 + 1] = -100;
    }

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(this.sparkColors, 3));
    const sparkMat = new THREE.PointsMaterial({
      size: isMobile ? 0.3 : 0.34,
      map: glowTex,
      transparent: true,
      opacity: 0.96,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    this.sparkPoints.frustumCulled = false;
    this.group.add(this.sparkPoints);

    // 4. Candle smoke puff sprite pool
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(0, -100, 0);
      this.group.add(sprite);
      this.smokePool.push({
        sprite,
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 2,
        baseScale: 0.25,
      });
    }

    // 5. Opening magical traveling comet
    this.cometMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#FFFDF0' }),
    );
    this.cometGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.cometGlow.scale.set(1.25, 1.25, 1);
    this.cometMesh.add(this.cometGlow);
    this.cometMesh.visible = false;
    this.group.add(this.cometMesh);
  }

  public updateComet(visible: boolean, elapsed: number, dt: number): void {
    this.cometMesh.visible = visible;
    if (!visible) return;

    const cycle = (elapsed * 0.26) % 1;
    const x = -6.8 + cycle * 13.6;
    const y = 1.9 + Math.sin(cycle * Math.PI * 2) * 1.15;
    const z = Math.cos(cycle * Math.PI * 2) * 1.8 + 0.8;
    this.cometMesh.position.set(x, y, z);

    this.cometTrailTimer += dt;
    if (this.cometTrailTimer >= 0.025) {
      this.cometTrailTimer = 0;
      this.spawnSpark(
        x + (Math.random() - 0.5) * 0.14,
        y + (Math.random() - 0.5) * 0.14,
        z + (Math.random() - 0.5) * 0.14,
        (Math.random() - 0.5) * 0.35,
        0.1 + Math.random() * 0.3,
        (Math.random() - 0.5) * 0.35,
        Math.random() > 0.35 ? '#FFE59A' : '#FFFFFF',
        0.85 + Math.random() * 0.55,
        0.65,
      );
    }
  }

  public burstConfetti(origin: THREE.Vector3, count = 90, power = 1): void {
    let spawned = 0;
    for (let i = 0; i < this.confettiPool.length && spawned < count; i++) {
      const c = this.confettiPool[i];
      if (!c.active) {
        c.active = true;
        c.pos.copy(origin);
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.6 + Math.random() * 4.2) * power;
        c.vel.set(
          Math.cos(angle) * speed,
          (4.6 + Math.random() * 4.6) * power,
          Math.sin(angle) * speed,
        );
        c.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        c.rotVel.set(
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 9,
        );
        c.scale = 0.8 + Math.random() * 0.7;
        c.life = 0;
        c.maxLife = 4.2 + Math.random() * 2.2;
        spawned++;
      }
    }
  }

  public spawnConfettiRain(count = 2): void {
    let spawned = 0;
    for (let i = 0; i < this.confettiPool.length && spawned < count; i++) {
      const c = this.confettiPool[i];
      if (!c.active) {
        c.active = true;
        c.pos.set((Math.random() - 0.5) * 10, 6.2 + Math.random() * 1.5, (Math.random() - 0.5) * 6 - 1);
        c.vel.set((Math.random() - 0.5) * 0.8, -0.7 - Math.random() * 0.9, (Math.random() - 0.5) * 0.6);
        c.rot.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        c.rotVel.set((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
        c.scale = 0.75 + Math.random() * 0.55;
        c.life = 0;
        c.maxLife = 6.5;
        spawned++;
      }
    }
  }

  public burstSparkles(origin: THREE.Vector3, count = 48, palette?: string[], speedScale = 1): void {
    const colors = palette ?? ['#FFE08A', '#FFFFFF', '#FFB86B', '#B8E0FF'];
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      const speed = (1.5 + Math.random() * 3.8) * speedScale;
      this.spawnSpark(
        origin.x,
        origin.y,
        origin.z,
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 1.0,
        Math.sin(phi) * Math.sin(theta) * speed,
        colors[i % colors.length],
        1.1 + Math.random() * 0.9,
        1.8,
      );
    }
  }

  /** Spherical golden firework explosion */
  public launchFirework(origin: THREE.Vector3): void {
    const colors = BIRTHDAY_CONFIG.palette.fireworks;
    const primary = colors[Math.floor(Math.random() * colors.length)];
    const secondary = '#FFE89E';
    const count = 88;
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const speed = 2.8 + Math.random() * 2.1;
      this.spawnSpark(
        origin.x,
        origin.y,
        origin.z,
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed,
        Math.sin(phi) * Math.sin(theta) * speed,
        i % 3 === 0 ? secondary : primary,
        1.5 + Math.random() * 0.9,
        2.6,
      );
    }
  }

  public emitCandleSmoke(origin: THREE.Vector3): void {
    for (let k = 0; k < 5; k++) {
      const item = this.smokePool.find((s) => !s.active);
      if (!item) break;
      item.active = true;
      item.pos.set(
        origin.x + (Math.random() - 0.5) * 0.06,
        origin.y + k * 0.06,
        origin.z + (Math.random() - 0.5) * 0.06,
      );
      item.vel.set((Math.random() - 0.5) * 0.25, 0.72 + Math.random() * 0.38, (Math.random() - 0.5) * 0.2);
      item.life = -k * 0.09;
      item.maxLife = 1.9 + Math.random() * 0.6;
      item.baseScale = 0.22 + Math.random() * 0.12;
      item.sprite.position.copy(item.pos);
    }
  }

  private spawnSpark(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    hex: string,
    maxLife: number,
    gravity: number,
  ): void {
    for (let i = 0; i < this.sparkPool.length; i++) {
      const s = this.sparkPool[i];
      if (!s.active) {
        s.active = true;
        s.pos.set(x, y, z);
        s.vel.set(vx, vy, vz);
        s.color.set(hex);
        s.life = 0;
        s.maxLife = maxLife;
        s.gravity = gravity;
        return;
      }
    }
  }

  public update(dt: number, elapsed: number, mouseNdcX: number, mouseNdcY: number): void {
    // Ambient starfield gentle drift + mouse parallax response
    const ambAttr = this.ambientPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = ambAttr.array as Float32Array;
    for (let i = 0; i < this.ambientCount; i++) {
      const bx = this.ambientBase[i * 3];
      const by = this.ambientBase[i * 3 + 1];
      const bz = this.ambientBase[i * 3 + 2];
      arr[i * 3] = bx + Math.sin(elapsed * 0.45 + i * 0.7) * 0.18 + mouseNdcX * 0.45;
      arr[i * 3 + 1] = by + Math.cos(elapsed * 0.35 + i * 0.9) * 0.14 + mouseNdcY * 0.28;
      arr[i * 3 + 2] = bz;
    }
    ambAttr.needsUpdate = true;

    // Tumbling 3D confetti physics
    let confDirty = false;
    for (let i = 0; i < this.confettiPool.length; i++) {
      const c = this.confettiPool[i];
      if (!c.active) continue;
      confDirty = true;
      c.life += dt;
      if (c.life >= c.maxLife || c.pos.y < -0.6) {
        c.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.confettiMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const drag = Math.pow(0.955, dt * 60);
      c.vel.x = c.vel.x * drag + Math.sin(elapsed * 3.5 + i) * 0.65 * dt;
      c.vel.z = c.vel.z * drag + Math.cos(elapsed * 3.1 + i) * 0.45 * dt;
      c.vel.y = Math.max(-2.1, c.vel.y - 4.2 * dt);
      c.pos.addScaledVector(c.vel, dt);
      c.rot.x += c.rotVel.x * dt;
      c.rot.y += c.rotVel.y * dt;
      c.rot.z += c.rotVel.z * dt;

      const fade = c.life > c.maxLife - 0.8 ? Math.max(0, (c.maxLife - c.life) / 0.8) : 1;
      _dummy.position.copy(c.pos);
      _dummy.rotation.copy(c.rot);
      _dummy.scale.setScalar(c.scale * fade);
      _dummy.updateMatrix();
      this.confettiMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (confDirty) {
      this.confettiMesh.instanceMatrix.needsUpdate = true;
    }

    // Spark & firework points
    let sparkDirty = false;
    for (let i = 0; i < this.sparkPool.length; i++) {
      const s = this.sparkPool[i];
      if (!s.active) continue;
      sparkDirty = true;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        this.sparkPositions[i * 3 + 1] = -100;
        continue;
      }
      const drag = Math.pow(0.96, dt * 60);
      s.vel.multiplyScalar(drag);
      s.vel.y -= s.gravity * dt;
      s.pos.addScaledVector(s.vel, dt);

      const t = s.life / s.maxLife;
      const intensity = Math.max(0, 1 - t * t);
      this.sparkPositions[i * 3] = s.pos.x;
      this.sparkPositions[i * 3 + 1] = s.pos.y;
      this.sparkPositions[i * 3 + 2] = s.pos.z;
      this.sparkColors[i * 3] = s.color.r * intensity;
      this.sparkColors[i * 3 + 1] = s.color.g * intensity;
      this.sparkColors[i * 3 + 2] = s.color.b * intensity;
    }
    if (sparkDirty) {
      this.sparkPoints.geometry.getAttribute('position').needsUpdate = true;
      this.sparkPoints.geometry.getAttribute('color').needsUpdate = true;
    }

    // Candle smoke puffs
    for (const sm of this.smokePool) {
      if (!sm.active) continue;
      sm.life += dt;
      if (sm.life < 0) continue;
      if (sm.life >= sm.maxLife) {
        sm.active = false;
        (sm.sprite.material as THREE.SpriteMaterial).opacity = 0;
        continue;
      }
      const t = sm.life / sm.maxLife;
      sm.pos.addScaledVector(sm.vel, dt);
      sm.pos.x += Math.sin(elapsed * 2.5 + sm.baseScale * 10) * 0.14 * dt;
      sm.sprite.position.copy(sm.pos);
      const scale = sm.baseScale * (1 + t * 2.8);
      sm.sprite.scale.set(scale, scale, 1);
      (sm.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(t * Math.PI) * 0.55;
    }
  }

  public dispose(): void {
    this.ambientPoints.geometry.dispose();
    (this.ambientPoints.material as THREE.Material).dispose();
    this.confettiMesh.geometry.dispose();
    (this.confettiMesh.material as THREE.Material).dispose();
    this.sparkPoints.geometry.dispose();
    (this.sparkPoints.material as THREE.Material).dispose();
    this.smokePool.forEach((s) => (s.sprite.material as THREE.Material).dispose());
    this.cometMesh.geometry.dispose();
    (this.cometMesh.material as THREE.Material).dispose();
    (this.cometGlow.material as THREE.Material).dispose();
  }
}
