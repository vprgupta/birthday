import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BIRTHDAY_CONFIG, SceneAct } from '../config/birthdayConfig';
import {
  ClappingFriendRig,
  FriendStyle,
  MayaRig,
  createClappingFriend,
  createFairyLightsGroup,
  createMayaHero,
  createPartyTableGroup,
} from './characters';
import {
  BalloonRig,
  BirthdayCakeRig,
  GiftBoxRig,
  InteractiveStarRig,
  createBalloonGroup,
  createBirthdayCakeGroup,
  createBuntingGarlandGroup,
  createGiftBoxGroup,
  createInteractiveStarGroup,
} from './models';
import { SceneParticleSystem } from './particleSystem';
import { PartyRoomBundle, createPartyRoomBackdrop } from './partyRoom';
import {
  createContactShadowTexture,
  createGlowSpriteTexture,
  createMarbleFloorTexture,
  createSmokeTexture,
} from './textures';

export interface BirthdayStageCallbacks {
  onActChange: (act: SceneAct) => void;
  onGiftClicked: () => void;
  onBalloonPopped: () => void;
  onStarClicked: (wish: string) => void;
  onCandleBlownOut: () => void;
  onCakeCut: () => void;
  onRhythmClap: () => void;
  onFireworkBurst: () => void;
  onCakeSequencePhase?: (phase: 'cutting' | 'knifeDown' | 'clapping' | 'serving' | 'served') => void;
}

const _tmpVec = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _tmpVecC = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _targetBg = new THREE.Color();
const _currentBg = new THREE.Color();

interface ServedPlatePhysics {
  group: THREE.Group;
  startPos: THREE.Vector3;
  prevPos: THREE.Vector3;
  mode: 'hidden' | 'arc' | 'held';
  launchTime: number;
  flightDuration: number;
  arcHeight: number;
  springOffsetY: number;
  springVelY: number;
  tiltX: number;
  tiltZ: number;
  sparkleFired: boolean;
}

export class BirthdayStage {
  private container: HTMLElement;
  private callbacks: BirthdayStageCallbacks;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private raycaster = new THREE.Raycaster();
  private isSoftwareGl: boolean;
  private isMobile: boolean;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private warmBounceLight: THREE.PointLight;
  private cakeFrontFill: THREE.PointLight;
  private floorMesh: THREE.Mesh;
  private floorMap: THREE.CanvasTexture;
  private floorRoughMap: THREE.CanvasTexture;
  private shadowPlane: THREE.Mesh;

  private giftRig: GiftBoxRig;
  private cakeRig: BirthdayCakeRig;
  private celebrationGroup = new THREE.Group();
  private partyRoomBundle: PartyRoomBundle;
  private tableBundle: ReturnType<typeof createPartyTableGroup>;
  private fairyBundle: ReturnType<typeof createFairyLightsGroup>;
  private mayaRig: MayaRig;
  private friends: ClappingFriendRig[] = [];
  private buntingGroup: THREE.Group;
  private balloons: BalloonRig[] = [];
  private stars: InteractiveStarRig[] = [];
  private particles: SceneParticleSystem;

  private glowTex: THREE.CanvasTexture;
  private smokeTex: THREE.CanvasTexture;
  private shadowTex: THREE.CanvasTexture;

  private act: SceneAct = 'intro';
  private frameId = 0;
  private disposed = false;
  private contextLost = false;
  private lastMs = 0;
  private elapsed = 0;
  private confettiRainTimer = 0;
  private fireworkTimer = 0;
  private clappingFriendPlates: ServedPlatePhysics[] = [];
  private friendServeBlend: number[] = [0, 0, 0, 0];
  private friendServeTarget: number[] = [0, 0, 0, 0];
  private isServingCake = false;
  private serveElapsed = 0;
  private serveWalkTheta = -0.656;
  private clapAudioTimer = 0;
  private clapEnergy = 0.55;
  private cakeCutDone = false;
  private isCuttingCake = false;
  private isAartiClapping = false;
  private mouseX = 0;
  private mouseY = 0;
  private smoothMouseX = 0;
  private smoothMouseY = 0;

  private camBasePos = { x: 0, y: 2.25, z: 7.4 };
  private camTarget = { x: 0, y: 1.05, z: 0 };
  private giftHitBox: THREE.Mesh;
  private frameCaptureCallback: ((canvas: HTMLCanvasElement) => void) | null = null;
  private activeTimelines: gsap.core.Timeline[] = [];
  private pendingTimeouts: number[] = [];
  private resizeObserver: ResizeObserver | null = null;

  constructor(container: HTMLElement, callbacks: BirthdayStageCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isMobile = window.innerWidth < 768;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.75 : 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Rich dusk plum-taupe conservatory atmosphere with matched subtle depth fog
    this.scene = new THREE.Scene();
    _currentBg.set(BIRTHDAY_CONFIG.palette.introBg);
    this.scene.background = _currentBg.clone();
    this.scene.fog = new THREE.FogExp2(BIRTHDAY_CONFIG.palette.introBg, 0.016);

    // Crucial fix: lower RoomEnvironment IBL intensity so ivory/pastel diffuse surfaces NEVER wash out!
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.22;
    pmrem.dispose();

    const aspect = width / height;
    this.camera = new THREE.PerspectiveCamera(this.getTargetFov(aspect), aspect, 0.1, 80);
    this.camera.position.set(this.camBasePos.x, this.camBasePos.y, this.camBasePos.z);

    // Selective GPU-only bloom targeting ONLY bright candle flames (threshold 1.35 keeps cake crisp!)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
        0.08,
        0.28,
        1.35,
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // --- Balanced Cinematic Lighting Hierarchy (soft key + gentle fill + golden rim + warm accents) ---
    this.hemiLight = new THREE.HemisphereLight('#C8BED8', '#3D2E32', 0.38);
    this.scene.add(this.hemiLight);

    // Soft warm directional key illuminating the cake & Arti with sculpted shadows
    this.keyLight = new THREE.DirectionalLight('#FFE4C0', 1.55);
    this.keyLight.position.set(4.0, 7.6, 6.8);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -8.5;
    this.keyLight.shadow.camera.right = 8.5;
    this.keyLight.shadow.camera.top = 8.5;
    this.keyLight.shadow.camera.bottom = -4;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Subtle golden rim separating guests, floral arch & cake cleanly from darker backdrop
    this.rimLight = new THREE.DirectionalLight('#FFC978', 0.78);
    this.rimLight.position.set(-5.0, 5.2, -4.6);
    this.scene.add(this.rimLight);

    // Warm chandelier accent pool above the banquet table (controlled falloff)
    this.warmBounceLight = new THREE.PointLight('#FFCC80', 0.85, 14, 1.8);
    this.warmBounceLight.position.set(0, 4.6, 1.8);
    this.scene.add(this.warmBounceLight);

    // Calibrated front fill illuminating the "Happy Birthday, Aarti!" plaque clearly
    this.cakeFrontFill = new THREE.PointLight('#FFF2DF', 0.68, 6.2, 1.8);
    this.cakeFrontFill.position.set(0.3, 2.28, 2.85);
    this.scene.add(this.cakeFrontFill);

    // Shared procedural textures
    this.glowTex = createGlowSpriteTexture('#FFF5D8', '#D9A852');
    this.smokeTex = createSmokeTexture();
    this.shadowTex = createContactShadowTexture();
    const marble = createMarbleFloorTexture(maxAniso);
    this.floorMap = marble.map;
    this.floorRoughMap = marble.roughnessMap;

    // Satin honed walnut-travertine stone floor (controlled reflections, visible veining)
    this.floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(24, 64),
      new THREE.MeshPhysicalMaterial({
        map: this.floorMap,
        roughnessMap: this.floorRoughMap,
        roughness: 0.62,
        metalness: 0.04,
        clearcoat: 0.12,
        clearcoatRoughness: 0.52,
      }),
    );
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = -0.02;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Soft contact shadow directly under opening gift box
    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    );
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = 0.005;
    this.scene.add(this.shadowPlane);

    // Luxury quilted blush-ivory & champagne gift box
    this.giftRig = createGiftBoxGroup(maxAniso);
    this.scene.add(this.giftRig.root);

    this.giftHitBox = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 2.5, 2.7),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.giftHitBox.position.set(0, 1.25, 0);
    this.giftHitBox.layers.enable(1);
    this.giftHitBox.userData = { interactType: 'gift' };
    this.giftRig.root.add(this.giftHitBox);

    // --- Enchanted Luxury Birthday Garden Conservatory Stage ---
    this.celebrationGroup.visible = false;
    this.scene.add(this.celebrationGroup);

    this.partyRoomBundle = createPartyRoomBackdrop(maxAniso);
    this.celebrationGroup.add(this.partyRoomBundle.group);

    // Round banquet table scaled cleanly so Aarti stands 100% OUTSIDE the tablecloth right beside the cake!
    const tableY = 1.38;
    this.tableBundle = createPartyTableGroup(maxAniso);
    this.tableBundle.group.position.set(0, tableY, 0);
    this.tableBundle.group.scale.set(0.84, 1, 0.84);
    this.celebrationGroup.add(this.tableBundle.group);

    // Showstopper 3-tier luxury bakery cake framed gracefully right-of-center
    this.cakeRig = createBirthdayCakeGroup(BIRTHDAY_CONFIG.candleCount, maxAniso);
    this.cakeRig.root.position.set(0.3, tableY + 0.02, 0.18);
    this.cakeRig.root.scale.setScalar(0.62);
    this.celebrationGroup.add(this.cakeRig.root);

    // Aarti standing prominently beside the cake — 100% clear of table cloth & cake topper!
    this.mayaRig = createMayaHero();
    this.mayaRig.root.position.set(-1.62, -0.02, -2.25);
    this.mayaRig.root.rotation.y = 0.3;
    this.mayaRig.root.scale.setScalar(1.92);
    this.celebrationGroup.add(this.mayaRig.root);

    // 4 charming party guests in rich pastel attire calibrated for ACES exposure
    const friendStyles: FriendStyle[] = [
      {
        position: [-3.55, -0.02, -1.55],
        rotationY: 0.68,
        skin: '#C48D6D',
        outfit: '#667B65', // muted sage suit
        accent: '#C49A4B',
        hair: '#241714',
        hairStyle: 'short',
        garment: 'suit',
        cheerText: 'Happy Birthday!',
      },
      {
        position: [-2.65, -0.02, -3.25],
        rotationY: 0.42,
        skin: '#DCAA8A',
        outfit: '#9A85B5', // soft lavender dress
        accent: '#C49A4B',
        hair: '#4A2C20',
        hairStyle: 'chignon',
        garment: 'dress',
      },
      {
        position: [2.35, -0.02, -2.85],
        rotationY: -0.38,
        skin: '#8D5E44',
        outfit: '#D99F82', // warm pastel peach dress
        accent: '#A65B67',
        hair: '#1A1210',
        hairStyle: 'curly',
        garment: 'dress',
        cheerText: 'Make a wish!',
      },
      {
        position: [3.55, -0.02, -1.35],
        rotationY: -0.68,
        skin: '#CFA080',
        outfit: '#CBBCA9', // warm stone-ivory blazer
        accent: '#A65B67',
        hair: '#321D16',
        hairStyle: 'bob',
        garment: 'suit',
        cheerText: 'Bravo, Aarti!',
      },
    ];
    friendStyles.forEach((style, idx) => {
      const f = createClappingFriend(style, idx);
      f.root.scale.setScalar(1.65);
      this.friends.push(f);
      this.celebrationGroup.add(f.root);
    });

    // 4 dainty gold-rimmed mini porcelain plates holding realistic layered slices served to each friend!
    const miniPlateMat = new THREE.MeshPhysicalMaterial({
      color: '#F5EDE0',
      roughness: 0.2,
      clearcoat: 0.72,
    });
    const miniGoldMat = new THREE.MeshStandardMaterial({ color: '#C59A4B', roughness: 0.28, metalness: 0.85 });
    const spongeMat = new THREE.MeshStandardMaterial({ color: '#DEC296', roughness: 0.78 });
    const creamMat = new THREE.MeshStandardMaterial({ color: '#DDA4AE', roughness: 0.65 });
    const icingMat = new THREE.MeshStandardMaterial({ color: '#EFE2CE', roughness: 0.62 });

    const serveLaunchTimes = [0.16, 0.92, 2.38, 3.06];
    const serveOrigin = new THREE.Vector3(-1.33, 1.48, 0.77);

    serveLaunchTimes.forEach((launchTime, idx) => {
      const pg = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.032, 24), miniPlateMat);
      pg.add(plate);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.01, 6, 28), miniGoldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.016;
      pg.add(rim);

      // Tiny layered cake slice wedge sitting on the mini plate
      const wedge = new THREE.Group();
      const botLayer = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.24), spongeMat);
      botLayer.position.y = 0.06;
      wedge.add(botLayer);
      const fillLayer = new THREE.Mesh(new THREE.BoxGeometry(0.182, 0.035, 0.242), creamMat);
      fillLayer.position.y = 0.122;
      wedge.add(fillLayer);
      const topLayer = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.24), icingMat);
      topLayer.position.y = 0.178;
      wedge.add(topLayer);
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), creamMat);
      berry.position.set(0, 0.235, 0.04);
      wedge.add(berry);
      wedge.rotation.y = idx * 0.4 - 0.5;
      pg.add(wedge);

      pg.position.copy(serveOrigin);
      pg.visible = false;
      this.celebrationGroup.add(pg);
      this.clappingFriendPlates.push({
        group: pg,
        startPos: serveOrigin.clone(),
        prevPos: serveOrigin.clone(),
        mode: 'hidden',
        launchTime,
        flightDuration: 0.72,
        arcHeight: 0.26,
        springOffsetY: 0,
        springVelY: 0,
        tiltX: 0,
        tiltZ: 0,
        sparkleFired: false,
      });
    });

    // Delicate fairy-light swags & scalloped ivory/champagne bunting
    this.fairyBundle = createFairyLightsGroup(this.glowTex);
    this.celebrationGroup.add(this.fairyBundle.group);

    this.buntingGroup = createBuntingGarlandGroup();
    this.buntingGroup.position.y = 1.68;
    this.celebrationGroup.add(this.buntingGroup);

    // Coordinated floating pastel & transparent confetti balloons framing outer wings
    const balloonSpots: Array<{ pos: [number, number, number]; color: string; confetti: boolean }> = [
      { pos: [-5.1, 3.65, -1.6], color: '#D4929E', confetti: false },
      { pos: [-4.2, 4.95, -2.9], color: '#E8DDD2', confetti: true },
      { pos: [-5.7, 4.65, -2.5], color: '#A58FC2', confetti: false },
      { pos: [5.1, 3.65, -1.6], color: '#C49A4B', confetti: false },
      { pos: [4.2, 4.95, -2.9], color: '#E8DDD2', confetti: true },
      { pos: [5.7, 4.65, -2.5], color: '#DDA488', confetti: false },
    ];
    balloonSpots.forEach((b, i) => {
      const rig = createBalloonGroup(b.color, new THREE.Vector3(...b.pos), i, b.confetti);
      this.balloons.push(rig);
      this.celebrationGroup.add(rig.group);
    });

    // Suspended champagne-gold beveled wishing stars (attached to ceiling wires!)
    const starSpots: Array<[number, number, number]> = [
      [-4.95, 5.15, -0.5],
      [-2.75, 5.65, -2.1],
      [2.75, 5.65, -2.1],
      [4.95, 5.15, -0.5],
    ];
    starSpots.forEach(([x, y, z], i) => {
      const star = createInteractiveStarGroup(new THREE.Vector3(x, y, z), i, this.glowTex);
      this.stars.push(star);
      this.celebrationGroup.add(star.group);
    });

    // Unified particle system
    this.particles = new SceneParticleSystem(this.glowTex, this.smokeTex, this.isMobile);
    this.scene.add(this.particles.group);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.raycaster.layers.set(1);
    this.bindEvents();

    this.lastMs = performance.now();
    this.scheduleNextFrame();
  }

  public getCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public setFrameCaptureCallback(cb: ((canvas: HTMLCanvasElement) => void) | null): void {
    this.frameCaptureCallback = cb;
  }

  private getTargetFov(aspect: number): number {
    return aspect < 1 ? Math.min(60, 42 / Math.pow(Math.max(0.45, aspect), 0.36)) : 42;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.lastMs = performance.now();
    this.scheduleNextFrame();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.isMobile = width < 768;
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = this.getTargetFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.75 : 2));
    if (this.composer && this.bloomPass) {
      this.composer.setSize(width, height);
      this.bloomPass.resolution.set(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2)));
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.raycaster.setFromCamera(_pointer, this.camera);

    const targets: THREE.Object3D[] = [];
    if (this.act === 'intro') {
      targets.push(this.giftHitBox);
    } else {
      this.balloons.forEach((b) => {
        if (!b.popped) targets.push(b.hitMesh);
      });
      this.stars.forEach((s) => targets.push(s.hitMesh));
    }

    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return;

    const hit = hits[0].object;
    const kind = hit.userData.interactType;
    if (kind === 'gift' && this.act === 'intro') {
      this.callbacks.onGiftClicked();
    } else if (kind === 'balloon') {
      this.popBalloon(hit.userData.index as number);
    } else if (kind === 'star') {
      this.clickStar(hit.userData.wishIndex as number);
    }
  };

  private popBalloon(index: number): void {
    const b = this.balloons[index];
    if (!b || b.popped) return;
    b.popped = true;
    b.released = true;
    b.releaseVel.set((Math.random() - 0.5) * 1.2, 3.6 + Math.random() * 1.4, (Math.random() - 0.5) * 0.6);

    b.group.getWorldPosition(_tmpVec);
    this.particles.burstSparkles(
      _tmpVec,
      26,
      ['#FAF3E8', BIRTHDAY_CONFIG.palette.balloons[index % BIRTHDAY_CONFIG.palette.balloons.length]],
      0.75,
    );
    this.callbacks.onBalloonPopped();

    gsap.to(b.group.scale, {
      x: 0.01,
      y: 0.01,
      z: 0.01,
      duration: 0.16,
      ease: 'power2.in',
      onComplete: () => {
        this.scheduleTimeout(() => {
          b.popped = false;
          b.released = false;
          b.group.position.set(b.basePos.x, -1.2, b.basePos.z);
          b.group.scale.set(1, 1, 1);
          gsap.to(b.group.position, { y: b.basePos.y, duration: 2.2, ease: 'power2.out' });
        }, 5500);
      },
    });
  }

  private trackTimeline(tl: gsap.core.Timeline): gsap.core.Timeline {
    this.activeTimelines.push(tl);
    tl.eventCallback('onComplete', () => {
      const idx = this.activeTimelines.indexOf(tl);
      if (idx !== -1) this.activeTimelines.splice(idx, 1);
    });
    return tl;
  }

  private scheduleTimeout(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      const idx = this.pendingTimeouts.indexOf(id);
      if (idx !== -1) this.pendingTimeouts.splice(idx, 1);
      if (!this.disposed) fn();
    }, ms);
    this.pendingTimeouts.push(id);
  }

  private clearScheduledAnimations(): void {
    this.activeTimelines.forEach((tl) => tl.kill());
    this.activeTimelines = [];
    this.pendingTimeouts.forEach((id) => window.clearTimeout(id));
    this.pendingTimeouts = [];
  }

  private clickStar(wishIndex: number): void {
    const s = this.stars[wishIndex % this.stars.length];
    if (!s) return;
    s.group.getWorldPosition(_tmpVec);
    this.particles.burstSparkles(_tmpVec, 42, ['#F3DFB1', '#FFFFFF', '#ECC6CB', '#D8B268'], 1.0);
    gsap.fromTo(
      s.mesh.scale,
      { x: 1.6, y: 1.6, z: 1.6 },
      { x: 1, y: 1, z: 1, duration: 0.65, ease: 'elastic.out(1, 0.45)' },
    );
    const list = BIRTHDAY_CONFIG.starWishes;
    this.callbacks.onStarClicked(list[wishIndex % list.length]);
  }

  private showCheerBubbles(active: boolean, durationMs = 3400): void {
    this.friends.forEach((f, idx) => {
      if (!f.cheerBubble) return;
      const mat = f.cheerBubble.material as THREE.SpriteMaterial;
      gsap.killTweensOf(mat);
      if (active) {
        gsap.to(mat, { opacity: 0.96, duration: 0.45, delay: idx * 0.15, ease: 'power2.out' });
        if (durationMs > 0) {
          gsap.to(mat, { opacity: 0, duration: 0.55, delay: idx * 0.15 + durationMs / 1000 });
        }
      } else {
        gsap.to(mat, { opacity: 0, duration: 0.35 });
      }
    });
  }

  // --- Public Cinematic Acts ---

  public unwrapGift(): void {
    if (this.act !== 'intro') return;
    this.act = 'unwrapping';
    this.callbacks.onActChange('unwrapping');

    const tl = this.trackTimeline(gsap.timeline());
    tl.to(this.giftRig.bowGroup.scale, { x: 1.3, y: 0.86, z: 1.3, duration: 0.32, ease: 'power2.out' })
      .to(this.giftRig.root.rotation, { y: Math.PI * 0.25, duration: 0.48, ease: 'power2.inOut' }, '<')
      .to(this.giftRig.bowGroup.position, { y: 2.8, duration: 0.5, ease: 'power2.out' })
      .to(this.giftRig.bowGroup.rotation, { y: Math.PI * 2, z: 0.4, duration: 0.55, ease: 'power2.out' }, '<')
      .to(this.giftRig.bowGroup.scale, { x: 0, y: 0, z: 0, duration: 0.28 }, '-=0.2')
      .to(this.giftRig.lidGroup.position, { y: 5.2, x: 1.6, z: -0.8, duration: 0.85, ease: 'power3.out' }, '-=0.45')
      .to(this.giftRig.lidGroup.rotation, { x: -1.0, z: -0.8, duration: 0.85, ease: 'power3.out' }, '<')
      .to(this.giftRig.innerLight, { intensity: 10, duration: 0.45 }, '<')
      .to(this.giftRig.innerGlowMesh.material as THREE.MeshBasicMaterial, { opacity: 0.9, duration: 0.4 }, '<')
      .add(() => {
        this.particles.burstSparkles(new THREE.Vector3(0, 1.8, 0), 90, ['#F3DFB1', '#FFFFFF', '#ECC6CB'], 1.2);
        this.particles.burstConfetti(new THREE.Vector3(0, 1.7, 0), 105, 1.08);
      }, '-=0.68')
      .to(this.camBasePos, { x: 0, y: 3.2, z: 5.9, duration: 1.0, ease: 'power2.inOut' }, '-=0.45')
      .add(() => {
        this.giftRig.root.visible = false;
        this.shadowPlane.visible = false;
        this.celebrationGroup.visible = true;
        this.act = 'cake';
        this.clapEnergy = 0.62;
        this.callbacks.onActChange('cake');
        this.showCheerBubbles(true, 3800);

        // Balanced portrait composition framing Aarti (left) + 3-tier cake (right) + guests + chandeliers!
        gsap.to(this.camBasePos, {
          x: -0.1,
          y: this.isMobile ? 4.65 : 4.35,
          z: this.isMobile ? 12.8 : 9.6,
          duration: 1.4,
          ease: 'power3.out',
        });
        gsap.to(this.camTarget, {
          x: -0.08,
          y: 2.75,
          z: -0.68,
          duration: 1.35,
          ease: 'power3.out',
        });
      });
  }

  public blowOutCandles(): void {
    if (this.act !== 'cake') return;
    this.act = 'cutCake';
    this.clapEnergy = 0.88;
    this.callbacks.onCandleBlownOut();

    this.cakeRig.candles.forEach((c, idx) => {
      this.scheduleTimeout(() => {
        gsap.to(c, { lit: 0, duration: 0.42, ease: 'power2.out' });
        _tmpVec.copy(c.tipWorldLocal);
        this.cakeRig.root.localToWorld(_tmpVec);
        this.particles.emitCandleSmoke(_tmpVec);
      }, idx * 105);
    });

    const tl = this.trackTimeline(gsap.timeline());
    tl.to(this.cakeRig.candleLight, { intensity: 0.15, duration: 0.55 })
      .to(this.hemiLight, { intensity: 0.28, duration: 0.5 }, '<')
      .add(() => {
        this.particles.burstSparkles(new THREE.Vector3(0.3, 3.63, 0.23), 90, ['#EED398', '#FAF3E8', '#D89AA4'], 1.15);
      })
      .to(this.hemiLight, { intensity: 0.46, duration: 0.95, ease: 'power2.inOut' }, '+=0.25')
      .add(() => {
        // Natural ready stance: blade held level right beside Aarti's waist/chest (never aimed at ceiling!)
        gsap.to(this.mayaRig.rightArmPivot.rotation, { x: -0.34, y: -0.22, z: 0.08, duration: 0.72, ease: 'power2.out' });
        gsap.to(this.mayaRig.rightElbowPivot.rotation, { x: -0.26, y: -0.06, z: 0, duration: 0.72, ease: 'power2.out' });
        gsap.to(this.mayaRig.rightWristPivot.rotation, { x: 0.42, y: 0, z: 0, duration: 0.72, ease: 'power2.out' });
        gsap.to(this.mayaRig.leftArmPivot.rotation, { x: -0.24, y: 0.16, z: -0.14, duration: 0.72, ease: 'power2.out' });
        gsap.to(this.mayaRig.leftElbowPivot.rotation, { x: -0.32, y: 0.18, z: 0, duration: 0.72, ease: 'power2.out' });
        gsap.to(this.camBasePos, {
          x: -0.22,
          y: this.isMobile ? 4.45 : 4.1,
          z: this.isMobile ? 11.4 : 8.7,
          duration: 1.2,
          ease: 'power2.inOut',
        });
        gsap.to(this.camTarget, {
          x: -0.32,
          y: 2.5,
          z: -0.35,
          duration: 1.15,
          ease: 'power2.inOut',
        });
        this.callbacks.onActChange('cutCake');
      }, '-=0.5');
  }

  /** FK-verified 8-phase cake-cutting choreography: step around left rim, anatomically natural dual slice & sawing, flat server scoop to plate, knife down, joyful clap & serve to all 4 guests! */
  public cutTheCake(): void {
    if (this.act !== 'cutCake' || this.cakeCutDone) return;
    this.cakeCutDone = true;
    this.isCuttingCake = true;
    this.clapEnergy = 1.15;
    this.callbacks.onCakeCut();
    this.callbacks.onCakeSequencePhase?.('cutting');
    this.showCheerBubbles(true, 4800);

    const tl = this.trackTimeline(gsap.timeline());
    // Phase 1: Step around left table edge (dist = 2.52m > 2.49m rim), poise blade right above Tier 1 cut line 1
    tl.to(this.camBasePos, {
      x: -0.85,
      y: this.isMobile ? 4.05 : 3.68,
      z: this.isMobile ? 10.2 : 7.65,
      duration: 0.65,
      ease: 'power2.inOut',
    })
      .to(
        this.camTarget,
        {
          x: -0.78,
          y: 2.28,
          z: -0.05,
          duration: 0.65,
          ease: 'power2.inOut',
        },
        '<',
      )
      .to(this.mayaRig.root.position, { x: -2.38, z: -0.82, duration: 0.64, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.root.rotation, { y: 0.92, duration: 0.64, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.bodyGroup.rotation, { x: 0.16, z: 0, duration: 0.62, ease: 'power2.out' }, '<')
      .to(this.mayaRig.headGroup.rotation, { x: 0.22, y: 0.08, z: -0.04, duration: 0.56, ease: 'power2.out' }, '<')
      // Left balancing hand rests naturally clear of tablecloth rim
      .to(this.mayaRig.leftArmPivot.rotation, { x: -0.28, y: 0.22, z: -0.18, duration: 0.6, ease: 'power2.out' }, '<')
      .to(this.mayaRig.leftElbowPivot.rotation, { x: -0.44, y: 0.18, z: 0, duration: 0.6, ease: 'power2.out' }, '<')
      .to(this.mayaRig.leftWristPivot.rotation, { x: 0.14, y: -0.04, z: 0.08, duration: 0.6, ease: 'power2.out' }, '<')
      // Right arm poises knife horizontally directly above Tier 1 cut edge 1 (FK err = 0.06m)
      .to(this.mayaRig.rightArmPivot.rotation, { x: -0.7, y: -0.39, z: 0.06, duration: 0.6, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightElbowPivot.rotation, { x: -0.13, y: 0, z: 0, duration: 0.6, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightWristPivot.rotation, { x: 0.79, y: 0, z: 0, duration: 0.6, ease: 'power2.out' }, '<')

      // Phase 2: First clean downward slice through Tier 1 with gentle sawing forward-back stroke (FK err = 0.048m)
      .to(this.mayaRig.bodyGroup.rotation, { x: 0.22, duration: 0.56, ease: 'power2.inOut' })
      .to(this.mayaRig.rightArmPivot.rotation, { x: -0.38, y: -0.31, z: 0.06, duration: 0.56, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightElbowPivot.rotation, { x: -0.05, y: 0, z: 0, duration: 0.56, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightWristPivot.rotation, { x: 0.43, y: 0, z: 0, duration: 0.56, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.knifeGroup.position, { z: 0.095, duration: 0.16, yoyo: true, repeat: 1, ease: 'sine.inOut' }, '<0.12')

      // Phase 3: Lift cleanly above Tier 1 & pivot slightly for the second wedge edge (FK err = 0.069m)
      .to(this.mayaRig.root.rotation, { y: 1.06, duration: 0.36, ease: 'power2.inOut' })
      .to(this.mayaRig.bodyGroup.rotation, { x: 0.16, duration: 0.36, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightArmPivot.rotation, { x: -0.22, y: -0.31, z: 0.06, duration: 0.36, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightElbowPivot.rotation, { x: -0.85, y: 0, z: 0, duration: 0.36, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightWristPivot.rotation, { x: 1.03, y: 0, z: 0, duration: 0.36, ease: 'power2.out' }, '<')

      // Phase 4: Second clean downward slice freeing the Tier 1 wedge (FK err = 0.023m)
      .to(this.mayaRig.bodyGroup.rotation, { x: 0.22, duration: 0.5, ease: 'power2.inOut' })
      .to(this.mayaRig.rightArmPivot.rotation, { x: 0.18, y: -0.31, z: 0.06, duration: 0.5, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightElbowPivot.rotation, { x: -0.61, y: 0, z: 0, duration: 0.5, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightWristPivot.rotation, { x: 0.43, y: 0, z: 0, duration: 0.5, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.knifeGroup.position, { z: 0.095, duration: 0.14, yoyo: true, repeat: 1, ease: 'sine.inOut' }, '<0.1')

      // Phase 5: Twist blade flat underneath the wedge base, reveal flush sponge cavity & transfer slice cleanly onto dessert plate!
      .to(this.mayaRig.root.rotation, { y: 0.98, duration: 0.28, ease: 'power2.inOut' })
      .to(this.mayaRig.rightArmPivot.rotation, { x: -0.06, y: -0.39, z: 0.06, duration: 0.28, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightElbowPivot.rotation, { x: -0.05, y: 0, z: 0, duration: 0.28, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightWristPivot.rotation, { x: 0.05, y: 0, z: -1.48, duration: 0.28, ease: 'power2.inOut' }, '<')
      .add(() => {
        this.cakeRig.tier1CutReveal.visible = true;
        this.cakeRig.cakeSlice.visible = true;
        this.cakeRig.cakeSlice.position.set(-0.612, 0.84, 0.204);
        this.cakeRig.cakeSlice.rotation.set(0, -3.1, 0);

        this.particles.burstSparkles(new THREE.Vector3(-0.48, 2.22, 0.45), 85, ['#EED398', '#FAF3E8', '#D89AA4'], 1.05);
        this.particles.burstConfetti(new THREE.Vector3(-0.3, 2.95, 0.25), 115, 1.05);
      })
      // Lift arm & cake slice synchronously clear of Tier 1 rim
      .to(this.mayaRig.root.rotation, { y: 0.72, duration: 0.44, ease: 'power2.out' })
      .to(this.mayaRig.bodyGroup.rotation, { x: 0.18, duration: 0.44, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightArmPivot.rotation, { x: 0.34, y: -0.23, z: 0.06, duration: 0.44, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightElbowPivot.rotation, { x: -0.53, y: 0, z: 0, duration: 0.44, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightWristPivot.rotation, { x: 0.13, y: 0, z: -1.48, duration: 0.44, ease: 'power2.out' }, '<')
      .to(
        this.cakeRig.cakeSlice.position,
        {
          x: -1.45,
          y: 1.18,
          z: 0.52,
          duration: 0.44,
          ease: 'power2.out',
        },
        '<',
      )
      .to(this.cakeRig.cakeSlice.rotation, { y: -2.2, duration: 0.86, ease: 'power2.inOut' }, '<')
      // Lower smoothly right onto center of porcelain dessert plate (-2.447, 0.048, 0.468 cake local)
      .to(this.mayaRig.root.rotation, { y: 0.58, duration: 0.42, ease: 'power2.inOut' })
      .to(this.mayaRig.bodyGroup.rotation, { x: 0.22, duration: 0.42, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightArmPivot.rotation, { x: 0.34, y: -0.31, z: 0.06, duration: 0.42, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightElbowPivot.rotation, { x: -0.05, y: 0, z: 0, duration: 0.42, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightWristPivot.rotation, { x: -0.15, y: 0, z: -1.48, duration: 0.42, ease: 'power2.inOut' }, '<')
      .to(
        this.cakeRig.cakeSlice.position,
        {
          x: -2.447,
          y: 0.34,
          z: 0.468,
          duration: 0.42,
          ease: 'power2.inOut',
        },
        '<',
      )
      .to(this.cakeRig.cakeSlice.position, {
        x: -2.447,
        y: 0.048,
        z: 0.468,
        duration: 0.3,
        ease: 'bounce.out',
      })

      // Phase 6: Set the gold cake server flat & cleanly onto the open tablecloth right under Aarti's hand!
      .to(this.mayaRig.root.rotation, { y: 0.8, duration: 0.38, ease: 'power2.inOut' })
      .to(this.mayaRig.bodyGroup.rotation, { x: 0.24, duration: 0.38, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightArmPivot.rotation, { x: 0.42, y: -0.23, z: 0.06, duration: 0.38, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightElbowPivot.rotation, { x: -0.05, y: 0, z: 0, duration: 0.38, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.rightWristPivot.rotation, { x: 0.08, y: 0, z: -1.44, duration: 0.36, ease: 'power2.inOut' }, '<')
      .add(() => {
        this.mayaRig.knifeGroup.visible = false;
        this.tableBundle.tableKnifeGroup.visible = true;
        this.callbacks.onCakeSequencePhase?.('knifeDown');
      })

      // Phase 7: Step back gracefully, straighten tall, turn happily toward camera & CLAP joyfully with friends!
      .to(this.camBasePos, {
        x: -0.15,
        y: this.isMobile ? 4.55 : 4.25,
        z: this.isMobile ? 12.2 : 9.15,
        duration: 0.7,
        ease: 'power2.inOut',
      })
      .to(this.camTarget, { x: -0.1, y: 2.75, z: -0.75, duration: 0.7, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.root.position, { x: -1.68, z: -2.18, duration: 0.62, ease: 'power2.inOut' }, '<')
      .to(this.mayaRig.root.rotation, { y: 0.24, duration: 0.62, ease: 'power2.out' }, '<')
      .to(this.mayaRig.bodyGroup.rotation, { x: 0, z: 0, duration: 0.56, ease: 'power2.out' }, '<')
      .to(this.mayaRig.headGroup.rotation, { x: 0, y: 0.04, z: 0, duration: 0.48, ease: 'power2.out' }, '<')
      .to(this.mayaRig.rightWristPivot.rotation, { x: 0, y: 0, z: 0, duration: 0.42, ease: 'power2.out' }, '<')
      .to(this.mayaRig.leftWristPivot.rotation, { x: 0, y: 0, z: 0, duration: 0.42, ease: 'power2.out' }, '<')
      .add(() => {
        this.isCuttingCake = false;
        this.isAartiClapping = true;
        this.clapEnergy = 1.28;
        this.callbacks.onCakeSequencePhase?.('clapping');
        this.particles.burstSparkles(new THREE.Vector3(-1.35, 3.15, -1.65), 48, ['#EED398', '#FAF3E8', '#D89AA4'], 0.9);
      })
      .to({}, { duration: 1.7 })

      // Phase 8: Real-world physics serving (Aarti steps cleanly around table, carries & hands plates into friends' waiting palms!)
      .add(() => {
        this.isAartiClapping = false;
        this.isServingCake = true;
        this.serveElapsed = 0;
        this.serveWalkTheta = Math.atan2(this.mayaRig.root.position.x, -this.mayaRig.root.position.z);
        this.clapEnergy = 0.72;
        this.callbacks.onCakeSequencePhase?.('serving');
      })
      .to({}, { duration: 4.35 })

      // Settle smiling warmly toward everyone & resume happy clapping celebration while guests hold their cake!
      .add(() => {
        this.isServingCake = false;
        this.mayaRig.root.position.set(-1.68, -0.02, -2.18);
        this.mayaRig.root.rotation.set(0, 0.24, 0);
        this.mayaRig.bodyGroup.rotation.set(0, 0, 0);
        this.clapEnergy = 1.2;
        this.isAartiClapping = true;
        this.act = 'wishMade';
        this.callbacks.onCakeSequencePhase?.('served');
        this.callbacks.onActChange('wishMade');
      });
  }

  public goToMessageAct(): void {
    if (this.act === 'message') return;
    this.clearScheduledAnimations();
    this.isCuttingCake = false;
    this.isServingCake = false;
    this.act = 'message';
    this.clapEnergy = 0.7;
    this.callbacks.onActChange('message');

    gsap.to(this.camBasePos, {
      x: 0,
      y: this.isMobile ? 4.5 : 4.1,
      z: this.isMobile ? 13.4 : 10.4,
      duration: 1.5,
      ease: 'power3.inOut',
    });
    gsap.to(this.camTarget, {
      x: 0,
      y: 3.15,
      z: -1.0,
      duration: 1.5,
      ease: 'power3.inOut',
    });
  }

  public goToFinaleAct(): void {
    this.clearScheduledAnimations();
    this.isCuttingCake = false;
    this.isServingCake = false;
    this.friendServeTarget.fill(0);
    this.clappingFriendPlates.forEach((item) => {
      item.mode = 'hidden';
      item.group.visible = false;
    });
    this.act = 'finale';
    this.clapEnergy = 1.3;
    this.fireworkTimer = 0.08;
    this.callbacks.onActChange('finale');
    this.showCheerBubbles(true, 0);

    this.balloons.forEach((b, i) => {
      if (!b.popped) {
        gsap.to(b.group.position, {
          y: b.basePos.y + 1.3 + (i % 2) * 0.45,
          duration: 2.6,
          ease: 'power2.out',
        });
      }
    });

    gsap.to(this.camBasePos, {
      x: 0,
      y: 4.15,
      z: this.isMobile ? 14.2 : 11.4,
      duration: 1.7,
      ease: 'power3.inOut',
    });
    gsap.to(this.camTarget, {
      x: 0,
      y: 3.55,
      z: -1.45,
      duration: 1.7,
      ease: 'power3.inOut',
    });
    this.particles.burstConfetti(new THREE.Vector3(0, 4.2, 0), 130, 1.15);
  }

  public triggerConfettiCannon(): void {
    this.particles.burstConfetti(new THREE.Vector3(-2.8, 2.8, 0.4), 70, 1.0);
    this.particles.burstConfetti(new THREE.Vector3(2.8, 2.8, 0.4), 70, 1.0);
    this.particles.burstSparkles(new THREE.Vector3(0, 4.0, 0), 60, ['#F3DFB1', '#FFFFFF', '#ECC6CB'], 1.05);
  }

  public resetImmediate(): void {
    this.performResetState();
    this.camBasePos.x = 0;
    this.camBasePos.y = 2.25;
    this.camBasePos.z = 7.4;
    this.camTarget.x = 0;
    this.camTarget.y = 1.05;
    this.camTarget.z = 0;
  }

  private performResetState(): void {
    this.clearScheduledAnimations();
    gsap.killTweensOf([
      this.camBasePos,
      this.camTarget,
      this.giftRig.root.rotation,
      this.giftRig.bowGroup.scale,
      this.giftRig.bowGroup.position,
      this.giftRig.bowGroup.rotation,
      this.giftRig.lidGroup.position,
      this.giftRig.lidGroup.rotation,
      this.giftRig.innerLight,
      this.giftRig.innerGlowMesh.material,
      this.cakeRig.candleLight,
      this.cakeRig.cakeSlice.position,
      this.cakeRig.cakeSlice.rotation,
      this.mayaRig.root.position,
      this.mayaRig.root.rotation,
      this.mayaRig.bodyGroup.rotation,
      this.mayaRig.headGroup.rotation,
      this.mayaRig.rightArmPivot.rotation,
      this.mayaRig.rightElbowPivot.rotation,
      this.mayaRig.rightWristPivot.rotation,
      this.mayaRig.leftArmPivot.rotation,
      this.mayaRig.leftElbowPivot.rotation,
      this.mayaRig.leftWristPivot.rotation,
      this.mayaRig.knifeGroup.position,
      this.hemiLight,
      this.keyLight,
    ]);

    this.act = 'intro';
    this.cakeCutDone = false;
    this.isCuttingCake = false;
    this.isServingCake = false;
    this.serveElapsed = 0;
    this.serveWalkTheta = -0.656;
    this.isAartiClapping = false;
    this.clapEnergy = 0.55;
    this.friendServeBlend.fill(0);
    this.friendServeTarget.fill(0);
    this.showCheerBubbles(false);
    this.callbacks.onActChange('intro');

    this.giftRig.root.visible = true;
    this.shadowPlane.visible = true;
    this.giftRig.root.rotation.set(0, 0, 0);
    this.giftRig.lidGroup.position.set(0, 1.58, 0);
    this.giftRig.lidGroup.rotation.set(0, 0, 0);
    this.giftRig.bowGroup.position.set(0, 0.39, 0);
    this.giftRig.bowGroup.rotation.set(0, 0, 0);
    this.giftRig.bowGroup.scale.set(1, 1, 1);
    this.giftRig.innerLight.intensity = 0;
    (this.giftRig.innerGlowMesh.material as THREE.MeshBasicMaterial).opacity = 0;

    this.celebrationGroup.visible = false;
    this.cakeRig.candles.forEach((c) => {
      c.lit = 1;
    });
    this.cakeRig.tier1CutReveal.visible = false;
    this.cakeRig.cakeSlice.visible = false;
    this.cakeRig.cakeSlice.position.set(-0.612, 0.84, 0.204);
    this.cakeRig.cakeSlice.rotation.set(0, -3.1, 0);
    this.cakeRig.candleLight.intensity = 1.25;

    this.mayaRig.knifeGroup.visible = true;
    this.tableBundle.tableKnifeGroup.visible = false;
    this.clappingFriendPlates.forEach((item) => {
      item.mode = 'hidden';
      item.group.visible = false;
      item.group.position.set(-1.33, 1.48, 0.77);
      item.group.rotation.set(0, 0, 0);
      item.group.scale.set(1, 1, 1);
      item.springOffsetY = 0;
      item.springVelY = 0;
      item.tiltX = 0;
      item.tiltZ = 0;
      item.sparkleFired = false;
    });

    this.mayaRig.root.position.set(-1.62, -0.02, -2.25);
    this.mayaRig.root.rotation.set(0, 0.3, 0);
    this.mayaRig.bodyGroup.rotation.set(0, 0, 0);
    this.mayaRig.headGroup.rotation.set(0, 0, 0);
    this.mayaRig.rightArmPivot.rotation.set(-0.36, -0.16, 0.12);
    this.mayaRig.rightElbowPivot.rotation.set(-0.28, -0.1, 0);
    this.mayaRig.rightWristPivot.rotation.set(0, 0, 0);
    this.mayaRig.leftArmPivot.rotation.set(-0.18, 0.12, -0.16);
    this.mayaRig.leftElbowPivot.rotation.set(-0.26, 0.18, 0);
    this.mayaRig.leftWristPivot.rotation.set(0, 0, 0);
    this.mayaRig.knifeGroup.position.set(-0.012, 0.005, 0.052);

    this.hemiLight.intensity = 0.38;
    this.keyLight.intensity = 1.55;

    this.balloons.forEach((b) => {
      b.popped = false;
      b.released = false;
      b.group.position.copy(b.basePos);
      b.group.scale.set(1, 1, 1);
    });
  }

  public replay(): void {
    this.performResetState();
    gsap.to(this.camBasePos, { x: 0, y: 2.25, z: 7.4, duration: 0.9, ease: 'power2.out' });
    gsap.to(this.camTarget, { x: 0, y: 1.05, z: 0, duration: 0.9, ease: 'power2.out' });
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.contextLost) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (!gl || gl.isContextLost?.()) return;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (this.disposed || this.contextLost || gl.isContextLost?.()) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(this.tick, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed || this.contextLost) return;
    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost?.()) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastMs) / 1000));
    this.lastMs = now;
    this.elapsed += dt;

    const damp = 1 - Math.exp(-5 * dt);
    this.smoothMouseX += (this.mouseX - this.smoothMouseX) * damp;
    this.smoothMouseY += (this.mouseY - this.smoothMouseY) * damp;

    // Smooth atmospheric dusk-plum transition between opening box and luxury garden salon
    _targetBg.set(
      this.act === 'intro' ? BIRTHDAY_CONFIG.palette.introBg : BIRTHDAY_CONFIG.palette.roomBg,
    );
    _currentBg.lerp(_targetBg, 1 - Math.exp(-2.0 * dt));
    (this.scene.background as THREE.Color).copy(_currentBg);
    (this.scene.fog as THREE.FogExp2).color.copy(_currentBg);

    if (this.act === 'intro') {
      this.giftRig.root.position.y = Math.sin(this.elapsed * 1.6) * 0.1 + 0.12;
      this.giftRig.root.rotation.y = Math.sin(this.elapsed * 0.45) * 0.2;
      this.giftRig.innerLight.intensity = 1.4 + Math.sin(this.elapsed * 2.4) * 0.35;
      this.particles.updateComet(true, this.elapsed, dt);
    } else {
      this.particles.updateComet(false, this.elapsed, dt);
    }

    if (this.celebrationGroup.visible) {
      // Gentle breeze swaying layered sheer & velvet curtains
      this.partyRoomBundle.curtains.forEach((c, idx) => {
        c.rotation.z = Math.sin(this.elapsed * 0.72 + idx * 1.8) * 0.018;
      });

      // Delicate twinkle on fairy-light swags
      this.fairyBundle.bulbs.forEach((b, idx) => {
        (b.material as THREE.SpriteMaterial).opacity =
          0.26 + Math.sin(this.elapsed * 2.6 + idx * 0.85) * 0.12;
      });

      // Natural alive breathing, head glance, blinking & organic hand poise (locked steady while slicing!)
      this.mayaRig.bodyGroup.position.y = Math.sin(this.elapsed * 2.15) * (this.isCuttingCake ? 0.01 : 0.032);
      if (!this.isCuttingCake) {
        this.mayaRig.bodyGroup.rotation.z = Math.sin(this.elapsed * 0.95) * 0.018;
        this.mayaRig.headGroup.rotation.z = Math.sin(this.elapsed * 1.35) * 0.046;
        this.mayaRig.headGroup.rotation.y = Math.sin(this.elapsed * 0.68) * 0.11;
        this.mayaRig.headGroup.rotation.x =
          this.act === 'cake' || this.act === 'cutCake' ? 0.06 + Math.sin(this.elapsed * 1.1) * 0.03 : Math.sin(this.elapsed * 0.9) * 0.025;
      }
      const mBlink = Math.sin(this.elapsed * 1.1) > 0.985 ? 0.12 : 1;
      this.mayaRig.leftEye.scale.y = mBlink;
      this.mayaRig.rightEye.scale.y = mBlink;

      // Aarti's joyful multi-joint clapping, real-world cake serving walk, OR graceful idle wave
      if (this.isServingCake) {
        this.updateServingWalk(dt);
      } else if (this.isAartiClapping) {
        const aClapSpeed = 5.6 + this.clapEnergy * 4.0;
        const raw = Math.sin(this.elapsed * aClapSpeed);
        const clapWave = Math.pow(0.5 + 0.5 * raw, 0.72);
        const asym = Math.sin(this.elapsed * 1.35) * 0.02;

        const shoulderY = 0.08 + clapWave * 0.42;
        const elbowY = 0.14 + clapWave * 0.36;
        this.mayaRig.leftArmPivot.rotation.set(-0.26 - clapWave * 0.08 + asym, shoulderY, -0.05 + clapWave * 0.03);
        this.mayaRig.rightArmPivot.rotation.set(-0.26 - clapWave * 0.08 - asym, -shoulderY, 0.05 - clapWave * 0.03);
        this.mayaRig.leftElbowPivot.rotation.set(-0.34 - clapWave * 0.12, elbowY, 0.04);
        this.mayaRig.rightElbowPivot.rotation.set(-0.34 - clapWave * 0.12, -elbowY, -0.04);
        this.mayaRig.leftWristPivot.rotation.set(-0.06 + asym, -0.04 + (1 - clapWave) * 0.14, 0.12);
        this.mayaRig.rightWristPivot.rotation.set(0.06 - asym, 0.04 - (1 - clapWave) * 0.14, -0.12);
        this.mayaRig.bodyGroup.position.y = Math.abs(Math.sin(this.elapsed * aClapSpeed * 0.5)) * 0.042;
      } else if (this.act === 'cake' || this.act === 'wishMade' || this.act === 'message' || this.act === 'finale') {
        const waveAmp = this.act === 'finale' || this.act === 'wishMade' ? 0.22 : 0.07;
        const baseRaise = this.act === 'finale' ? -0.92 : -0.26;
        this.mayaRig.leftArmPivot.rotation.x = baseRaise + Math.sin(this.elapsed * 2.0) * 0.06;
        this.mayaRig.leftArmPivot.rotation.z = -0.18 + Math.sin(this.elapsed * 1.6) * waveAmp * 0.45;
        this.mayaRig.leftElbowPivot.rotation.x = -0.34 + Math.cos(this.elapsed * 2.1) * 0.08;
        this.mayaRig.leftWristPivot.rotation.z = Math.sin(this.elapsed * 3.8) * waveAmp;
        this.mayaRig.leftWristPivot.rotation.x = Math.cos(this.elapsed * 2.3) * 0.07;
      }

      // Rhythmic audio beats when guests are clapping
      const clapSpeed = 5.6 + this.clapEnergy * 4.0;
      this.clapAudioTimer += dt;
      const beatPeriod = (Math.PI * 2) / clapSpeed;
      if (
        (this.act === 'cake' || this.act === 'cutCake' || this.act === 'finale') &&
        !this.isServingCake &&
        this.clapAudioTimer >= beatPeriod
      ) {
        this.clapAudioTimer = 0;
        this.callbacks.onRhythmClap();
      }

      // Update each guest smoothly between clapping and two-hand plate holding
      for (let idx = 0; idx < this.friends.length; idx++) {
        const f = this.friends[idx];
        const target = this.friendServeTarget[idx] ?? 0;
        this.friendServeBlend[idx] += (target - this.friendServeBlend[idx]) * (1 - Math.exp(-8.5 * dt));
        const hold = this.friendServeBlend[idx];

        const rawWave = Math.sin(this.elapsed * clapSpeed + f.phase * 0.62);
        const clapWave = Math.pow(0.5 + 0.5 * rawWave, 0.72);
        const asym = Math.sin(this.elapsed * 1.3 + f.phase) * 0.022;

        // Clapping arm angles
        const shoulderY = 0.08 + clapWave * 0.34;
        const raiseOffset = this.act === 'finale' ? -0.16 : 0;
        const cShXL = -0.08 + raiseOffset - clapWave * 0.08 + asym;
        const cShXR = -0.08 + raiseOffset - clapWave * 0.08 - asym;
        const cShYL = shoulderY;
        const cShYR = -shoulderY;
        const cShZL = -0.05 + clapWave * 0.04;
        const cShZR = 0.05 - clapWave * 0.04;
        const cElX = -0.18 - clapWave * 0.14;
        const cElYL = 0.08 + clapWave * 0.28;
        const cElYR = -0.08 - clapWave * 0.28;
        const cWrXL = -0.06 + asym * 1.4;
        const cWrXR = 0.06 - asym * 1.4;
        const cWrYL = -0.06 + (1 - clapWave) * 0.16;
        const cWrYR = 0.06 - (1 - clapWave) * 0.16;
        const cWrZL = 0.14 + asym * 0.6;
        const cWrZR = -0.12 - asym * 0.6;

        // Cupped two-hand plate holding pose (FK-verified: 0.40m apart right under 0.48m rim!)
        f.leftArmPivot.rotation.set(
          THREE.MathUtils.lerp(cShXL, 0.28, hold),
          THREE.MathUtils.lerp(cShYL, 0.2, hold),
          THREE.MathUtils.lerp(cShZL, -0.04, hold),
        );
        f.rightArmPivot.rotation.set(
          THREE.MathUtils.lerp(cShXR, 0.28, hold),
          THREE.MathUtils.lerp(cShYR, -0.2, hold),
          THREE.MathUtils.lerp(cShZR, 0.04, hold),
        );
        f.leftElbowPivot.rotation.set(
          THREE.MathUtils.lerp(cElX, 0.08, hold),
          THREE.MathUtils.lerp(cElYL, 0.24, hold),
          THREE.MathUtils.lerp(0.04, 0, hold),
        );
        f.rightElbowPivot.rotation.set(
          THREE.MathUtils.lerp(cElX, 0.08, hold),
          THREE.MathUtils.lerp(cElYR, -0.24, hold),
          THREE.MathUtils.lerp(-0.04, 0, hold),
        );
        f.leftWristPivot.rotation.set(
          THREE.MathUtils.lerp(cWrXL, 0, hold),
          THREE.MathUtils.lerp(cWrYL, 0, hold),
          THREE.MathUtils.lerp(cWrZL, 1.15, hold),
        );
        f.rightWristPivot.rotation.set(
          THREE.MathUtils.lerp(cWrXR, 0, hold),
          THREE.MathUtils.lerp(cWrYR, 0, hold),
          THREE.MathUtils.lerp(cWrZR, -1.15, hold),
        );

        // Natural subtle sway while holding cake vs energetic bounce while clapping
        const bounceAmp = THREE.MathUtils.lerp(0.04 + this.clapEnergy * 0.036, 0.014, hold);
        const swayAmp = THREE.MathUtils.lerp(0.032, 0.014, hold);
        f.bodyGroup.position.y = Math.abs(Math.sin(this.elapsed * (clapSpeed * 0.5) + f.phase)) * bounceAmp;
        f.bodyGroup.rotation.z = Math.sin(this.elapsed * (clapSpeed * 0.25) + f.phase) * swayAmp;
        f.headGroup.rotation.z = Math.sin(this.elapsed * 2.1 + f.phase) * 0.05;
        f.headGroup.rotation.y = Math.sin(this.elapsed * 0.78 + f.phase) * 0.065;
        f.headGroup.rotation.x = hold * 0.05 + Math.sin(this.elapsed * (clapSpeed * 0.5) + f.phase) * 0.025;

        const fBlink = Math.sin(this.elapsed * 1.0 + f.phase) > 0.982 ? 0.12 : 1;
        f.leftEye.scale.y = fBlink;
        f.rightEye.scale.y = fBlink;
      }

      // Update real-world ballistic arcs, tray banking & damped spring landing for served mini plates
      this.updateServedPlatesPhysics(dt);

      // Natural organic candle flame flicker
      let totalLit = 0;
      for (const c of this.cakeRig.candles) {
        totalLit += c.lit;
        const flicker =
          1 +
          Math.sin(this.elapsed * 10.5 + c.phase) * 0.1 +
          Math.cos(this.elapsed * 16.5 + c.phase * 1.3) * 0.055;
        const s = c.lit * flicker;
        c.flameOuter.scale.set(Math.max(0.001, c.lit), Math.max(0.001, s), Math.max(0.001, c.lit));
        c.flameOuter.rotation.z = Math.sin(this.elapsed * 7.2 + c.phase) * 0.1;
        c.flameInner.scale.setScalar(
          Math.max(0.001, c.lit * (0.95 + Math.sin(this.elapsed * 13 + c.phase) * 0.07)),
        );
        c.glowSprite.scale.set(0.24 * s, 0.24 * s, 1);
        (c.glowSprite.material as THREE.SpriteMaterial).opacity =
          c.lit * (0.28 + Math.sin(this.elapsed * 8.5 + c.phase) * 0.05);
      }
      if (this.act === 'cake') {
        this.cakeRig.candleLight.intensity =
          (totalLit / Math.max(1, this.cakeRig.candles.length)) *
          (1.25 + Math.sin(this.elapsed * 7.6) * 0.12);
      }

      // Balloons gentle bob & sway
      for (const b of this.balloons) {
        if (b.released) {
          b.group.position.addScaledVector(b.releaseVel, dt);
          continue;
        }
        b.group.position.x = b.basePos.x + Math.sin(this.elapsed * b.floatSpeed + b.phase) * b.swayAmp;
        b.group.position.y = b.basePos.y + Math.cos(this.elapsed * b.floatSpeed * 0.78 + b.phase) * 0.18;
        b.group.rotation.z = Math.sin(this.elapsed * b.floatSpeed + b.phase) * 0.06;
      }

      // Suspended brushed-gold stars gentle sway on ceiling filaments
      for (const s of this.stars) {
        s.mesh.rotation.y = this.elapsed * 0.65 + s.phase;
        s.group.rotation.z = Math.sin(this.elapsed * 0.9 + s.phase) * 0.03;
      }

      this.buntingGroup.rotation.z = Math.sin(this.elapsed * 0.68) * 0.01;

      if (this.act === 'message' || this.act === 'finale') {
        this.confettiRainTimer += dt;
        if (this.confettiRainTimer >= (this.act === 'finale' ? 0.14 : 0.28)) {
          this.confettiRainTimer = 0;
          this.particles.spawnConfettiRain(this.act === 'finale' ? 3 : 1);
        }
      }

      if (this.act === 'finale') {
        this.fireworkTimer -= dt;
        if (this.fireworkTimer <= 0) {
          this.fireworkTimer = 0.85 + Math.random() * 0.75;
          const fx = (Math.random() - 0.5) * 9.5;
          const fy = 5.4 + Math.random() * 2.2;
          const fz = -4.2 - Math.random() * 2.8;
          this.particles.launchFirework(new THREE.Vector3(fx, fy, fz));
          this.callbacks.onFireworkBurst();
        }
      }
    }

    // Gentle cinematic orbit + soft mouse/touch parallax (restrained & refined)
    const orbitX =
      this.act === 'cake' || this.act === 'cutCake'
        ? Math.sin(this.elapsed * 0.2) * 0.62
        : Math.sin(this.elapsed * 0.14) * 0.3;
    this.camera.position.set(
      this.camBasePos.x + orbitX + this.smoothMouseX * 0.52,
      this.camBasePos.y + this.smoothMouseY * 0.24,
      this.camBasePos.z,
    );
    this.camera.lookAt(this.camTarget.x, this.camTarget.y, this.camTarget.z);

    this.particles.update(dt, this.elapsed, this.smoothMouseX, this.smoothMouseY);

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.frameCaptureCallback?.(this.renderer.domElement);
    this.scheduleNextFrame();
  };

  /** Drives Aarti's natural curved walk around the outer table rim & serving arm extensions */
  private updateServingWalk(dt: number): void {
    this.serveElapsed += dt;
    const t = this.serveElapsed;

    // Quintic smoothstep helper for natural acceleration & deceleration (zero linear stiffness!)
    const q = (a: number, b: number, x: number) => {
      const u = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
      return u * u * u * (10 + u * (-15 + 6 * u));
    };

    // Polar path around outer table clearance radius (2.82m > 2.64m tablecloth hem!)
    let targetTheta = -0.656;
    let targetRotY = -0.48;
    let armReach = 0;
    let walkSpeedFactor = 0;

    if (t < 0.9) {
      const k = q(0, 0.45, t);
      targetTheta = THREE.MathUtils.lerp(-0.656, -0.82, k);
      targetRotY = THREE.MathUtils.lerp(0.24, -0.78, k);
      armReach = Math.sin(q(0.08, 0.82, t) * Math.PI);
      walkSpeedFactor = k * (1 - k) * 3.5;
    } else if (t < 1.75) {
      const k = q(0.9, 1.35, t);
      targetTheta = THREE.MathUtils.lerp(-0.82, -0.7, k);
      targetRotY = THREE.MathUtils.lerp(-0.78, -0.42, k);
      armReach = Math.sin(q(0.88, 1.62, t) * Math.PI);
      walkSpeedFactor = k * (1 - k) * 3.0;
    } else if (t < 2.55) {
      // Walk gracefully around the back of the table from left side to right side
      const k = q(1.75, 2.5, t);
      targetTheta = THREE.MathUtils.lerp(-0.7, 0.78, k);
      targetRotY = THREE.MathUtils.lerp(-0.42, 0.62, k);
      armReach = 0.15;
      walkSpeedFactor = Math.sin(k * Math.PI);
    } else if (t < 3.25) {
      targetTheta = 0.78;
      targetRotY = THREE.MathUtils.lerp(0.62, 0.52, q(2.55, 2.95, t));
      armReach = Math.sin(q(2.38, 3.12, t) * Math.PI);
      walkSpeedFactor = 0.1;
    } else if (t < 3.85) {
      const k = q(3.15, 3.5, t);
      targetTheta = THREE.MathUtils.lerp(0.78, 0.88, k);
      targetRotY = THREE.MathUtils.lerp(0.52, 0.82, k);
      armReach = Math.sin(q(3.04, 3.76, t) * Math.PI);
      walkSpeedFactor = k * (1 - k) * 3.0;
    } else {
      // Return smoothly behind table back to portrait position beside cake
      const k = q(3.85, 4.35, t);
      targetTheta = THREE.MathUtils.lerp(0.88, -0.656, k);
      targetRotY = THREE.MathUtils.lerp(0.82, 0.24, k);
      armReach = 0;
      walkSpeedFactor = Math.sin(k * Math.PI);
    }

    this.serveWalkTheta += (targetTheta - this.serveWalkTheta) * (1 - Math.exp(-10 * dt));
    const rIn = q(0, 0.35, t);
    const rOut = q(3.85, 4.35, t);
    const R = 2.752 + (2.82 - 2.752) * rIn * (1 - rOut);
    this.mayaRig.root.position.set(
      Math.sin(this.serveWalkTheta) * R,
      -0.02,
      -Math.cos(this.serveWalkTheta) * R,
    );
    this.mayaRig.root.rotation.y += (targetRotY - this.mayaRig.root.rotation.y) * (1 - Math.exp(-10 * dt));
    this.mayaRig.root.updateMatrixWorld(true);

    // Natural stride bob & hip sway while stepping
    const stride = Math.abs(Math.sin(t * 9.5)) * 0.055 * walkSpeedFactor;
    this.mayaRig.bodyGroup.position.y = stride + Math.sin(this.elapsed * 2.2) * 0.014;
    this.mayaRig.bodyGroup.rotation.z = Math.sin(t * 4.75) * 0.03 * walkSpeedFactor;
    this.mayaRig.bodyGroup.rotation.x = armReach * 0.09;

    // Right arm carries & extends gently forward during handoff; left arm balances naturally
    this.mayaRig.rightArmPivot.rotation.set(-0.32 - armReach * 0.24, -0.18 + armReach * 0.08, 0.08);
    this.mayaRig.rightElbowPivot.rotation.set(-0.42 + armReach * 0.22, -0.06, 0);
    this.mayaRig.rightWristPivot.rotation.set(0.16, 0, -0.22);

    const swing = Math.sin(t * 4.75) * 0.14 * walkSpeedFactor;
    this.mayaRig.leftArmPivot.rotation.set(-0.22 + swing, 0.14, -0.14);
    this.mayaRig.leftElbowPivot.rotation.set(-0.34, 0.16, 0);
    this.mayaRig.leftWristPivot.rotation.set(0.08, 0, 0.1);

    // Guests lower hands to receive plate slightly before each plate launches
    for (let i = 0; i < this.clappingFriendPlates.length; i++) {
      const p = this.clappingFriendPlates[i];
      if (t >= p.launchTime - 0.18 && this.friendServeTarget[i] === 0) {
        this.friendServeTarget[i] = 1;
      }
    }
  }

  /** Ballistic parabolic delivery, velocity-coupled tray banking, and damped spring contact settle */
  private updateServedPlatesPhysics(dt: number): void {
    const safeDt = Math.max(0.004, dt);
    const t = this.serveElapsed;

    for (let idx = 0; idx < this.clappingFriendPlates.length; idx++) {
      const item = this.clappingFriendPlates[idx];
      const friend = this.friends[idx];
      if (!friend) continue;

      // Refresh guest world matrices so palm target matches current-frame arm/body motion with zero 1-frame lag
      friend.root.updateMatrixWorld(true);
      friend.leftWristPivot.getWorldPosition(_tmpVec);
      friend.rightWristPivot.getWorldPosition(_tmpVecB);
      _tmpVec.add(_tmpVecB).multiplyScalar(0.5);
      _tmpVec.y += 0.038;

      if (item.mode === 'hidden') {
        if (!this.isServingCake || t < item.launchTime) continue;
        // Launch directly from Aarti's live right hand!
        this.mayaRig.rightWristPivot.getWorldPosition(_tmpVecC);
        _tmpVecC.y += 0.075;
        item.startPos.copy(_tmpVecC);
        item.prevPos.copy(_tmpVecC);
        item.group.position.copy(_tmpVecC);
        item.group.rotation.set(0, this.mayaRig.root.rotation.y, 0);
        item.group.scale.setScalar(0.75);
        item.group.visible = true;
        item.mode = 'arc';
        item.springOffsetY = 0;
        item.springVelY = 0;
        item.sparkleFired = false;
      }

      if (item.mode === 'arc') {
        const u = THREE.MathUtils.clamp((t - item.launchTime) / item.flightDuration, 0, 1);
        const s = u * u * u * (10 + u * (-15 + 6 * u));

        const nx = THREE.MathUtils.lerp(item.startPos.x, _tmpVec.x, s);
        const nz = THREE.MathUtils.lerp(item.startPos.z, _tmpVec.z, s);
        const ny =
          THREE.MathUtils.lerp(item.startPos.y, _tmpVec.y, s) + 4 * item.arcHeight * u * (1 - u);

        // Velocity-coupled inertial banking so plate leans realistically while carried in mid-air
        const vx = (nx - item.prevPos.x) / safeDt;
        const vz = (nz - item.prevPos.z) / safeDt;
        const bankFade = 1 - u * u;
        const targetTiltX = THREE.MathUtils.clamp(vz * 0.045 * bankFade, -0.22, 0.22);
        const targetTiltZ = THREE.MathUtils.clamp(-vx * 0.045 * bankFade, -0.22, 0.22);
        const damp = 1 - Math.exp(-14 * dt);
        item.tiltX += (targetTiltX - item.tiltX) * damp;
        item.tiltZ += (targetTiltZ - item.tiltZ) * damp;

        item.prevPos.set(nx, ny, nz);
        item.group.position.set(nx, ny, nz);
        item.group.scale.setScalar(THREE.MathUtils.lerp(0.75, 1.0, Math.min(1, u * 1.6)));
        item.group.rotation.set(
          item.tiltX,
          THREE.MathUtils.lerp(this.mayaRig.root.rotation.y, friend.root.rotation.y, s),
          item.tiltZ,
        );

        if (u >= 1) {
          item.mode = 'held';
          item.springVelY = -0.36; // downward landing impulse cushioned by friend's hands
          if (!item.sparkleFired) {
            item.sparkleFired = true;
            this.particles.burstSparkles(_tmpVec.clone(), 14, ['#EED398', '#FAF3E8'], 0.55);
          }
        }
      } else if (item.mode === 'held') {
        // Real damped spring-mass settle (F = -k*y - c*v) onto live cupped palms
        const k = 240;
        const c = 16;
        const accel = -k * item.springOffsetY - c * item.springVelY;
        item.springVelY += accel * dt;
        item.springOffsetY += item.springVelY * dt;

        const levelDamp = 1 - Math.exp(-16 * dt);
        item.tiltX += (0 - item.tiltX) * levelDamp;
        item.tiltZ += (0 - item.tiltZ) * levelDamp;

        item.group.position.set(_tmpVec.x, _tmpVec.y + item.springOffsetY, _tmpVec.z);
        item.group.rotation.set(item.tiltX, friend.root.rotation.y, item.tiltZ);
        item.group.scale.setScalar(1);
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.clearScheduledAnimations();
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.giftRig.dispose();
    this.cakeRig.dispose();
    this.mayaRig.dispose();
    this.friends.forEach((f) => f.dispose());
    this.partyRoomBundle.dispose();
    this.tableBundle.dispose();
    this.fairyBundle.dispose();
    this.clappingFriendPlates.forEach((item) => {
      item.group.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry?.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material?.dispose();
        }
      });
    });
    this.particles.dispose();
    this.floorMap.dispose();
    this.floorRoughMap.dispose();
    this.glowTex.dispose();
    this.smokeTex.dispose();
    this.shadowTex.dispose();
    this.composer?.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
