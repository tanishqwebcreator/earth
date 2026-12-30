import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { SLIDES, type SlideData } from '../data/slides';
import {
  computeTransitionPhases,
  getEarthTargetPose,
  interpolateEarthPose,
  lonLatToEarthRotation,
  shortestAngleDelta,
  transitionDirection,
  type EarthPose,
  type TransitionPhases,
} from './earthChoreography';
import { generateEarthTextures, type EarthTextureBundle } from './earthTextures';
import {
  classifyGlbMeshRole,
  sanitizeEmissiveIntensity,
  sanitizePbrValues,
  shouldSoftenPureWhiteMaterial,
} from './glbSanitizer';

export interface SceneCallbacks {
  onReady: () => void;
  onTransitionTick: (phases: TransitionPhases, fromIndex: number, toIndex: number) => void;
  onTransitionComplete: (activeIndex: number) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

export class PersistentEarthController {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: EarthTextureBundle;

  // Persistent Earth rig — survives all slide transitions
  private earthAnchor: THREE.Group; // Position & scale in world space
  private earthTiltGroup: THREE.Group; // 23.5° axial tilt
  private earthSpinGroup: THREE.Group; // Continuous & choreographed spin
  private proceduralGlobe: THREE.Mesh;
  private cloudsMesh: THREE.Mesh;
  private customGlbGroup: THREE.Group | null = null;
  private customMixer: THREE.AnimationMixer | null = null;
  private innerAtmoMesh: THREE.Mesh;
  private outerAtmoMesh: THREE.Mesh;
  private atmosphereMat: THREE.ShaderMaterial;
  private innerGlowMat: THREE.ShaderMaterial;
  private sunDiscGroup: THREE.Group;
  private starsMat: THREE.PointsMaterial;
  private starsPoints: THREE.Points;

  // Lighting
  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // Reusable scratch objects (zero GC inside animation loop)
  private readonly _tmpColor = new THREE.Color();
  private readonly _fromAtmo = new THREE.Color();
  private readonly _toAtmo = new THREE.Color();
  private readonly _sunFrom = new THREE.Vector3();
  private readonly _sunTo = new THREE.Vector3();

  // Presentation choreography state
  private currentIndex = 0;
  private fromIndex = 0;
  private toIndex = 0;
  private isTransitioning = false;
  private transitionStartMs = 0;
  private transitionDurationMs = 5500;
  private lastReportedProgress = -1;
  private idleSpinAngle = 0;
  private baseRotY = 0;
  private startRotY = 0;
  private targetRotY = 0;
  private startRotX = 0;
  private targetRotX = 0;
  private fromPose: EarthPose;
  private toPose: EarthPose;

  // Render loop scheduling
  private frameId = 0;
  private isDisposed = false;
  private lastTimeMs = 0;
  private resizeObserver: ResizeObserver;
  private aspect = 16 / 9;
  private pointerX = 0;
  private pointerY = 0;
  private reducedMotion = false;

  constructor(container: HTMLElement, callbacks: SceneCallbacks, initialIndex = 0) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentIndex = Math.max(0, Math.min(SLIDES.length - 1, initialIndex));
    this.fromIndex = this.currentIndex;
    this.toIndex = this.currentIndex;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Detect software WebGL strictly by renderer string (never user agent)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) ?? '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.aspect = width / height;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(36, this.aspect, 0.1, 100);
    this.camera.position.set(0, 0, 6.75);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = false;

    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    // Studio PMREM reflection environment for realistic oceans & optional GLB materials
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Balanced warm/cool three-point lighting rig
    this.keyLight = new THREE.DirectionalLight(0xfff5e4, 2.7);
    this.keyLight.position.set(5, 3, 4);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.HemisphereLight(0x93c5fd, 0x101c33, 0.42);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    this.rimLight.position.set(-5, 2, -4);
    this.scene.add(this.rimLight);

    // Subtle deep-space starfield
    const starGeo = new THREE.BufferGeometry();
    const starCount = 1200;
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 26;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 4;

      const tint = Math.random();
      if (tint < 0.25) {
        starColors[i * 3] = 0.72; starColors[i * 3 + 1] = 0.86; starColors[i * 3 + 2] = 1.0;
      } else if (tint < 0.4) {
        starColors[i * 3] = 1.0; starColors[i * 3 + 1] = 0.91; starColors[i * 3 + 2] = 0.76;
      } else {
        starColors[i * 3] = 0.96; starColors[i * 3 + 1] = 0.98; starColors[i * 3 + 2] = 1.0;
      }
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    this.starsMat = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.starsPoints = new THREE.Points(starGeo, this.starsMat);
    this.scene.add(this.starsPoints);

    // Persistent Earth hierarchy
    this.earthAnchor = new THREE.Group();
    this.earthTiltGroup = new THREE.Group();
    this.earthTiltGroup.rotation.z = THREE.MathUtils.degToRad(23.5);
    this.earthSpinGroup = new THREE.Group();

    this.earthAnchor.add(this.earthTiltGroup);
    this.earthTiltGroup.add(this.earthSpinGroup);
    this.scene.add(this.earthAnchor);

    // Generate geographically accurate procedural Earth textures from world-atlas
    this.textures = generateEarthTextures(this.renderer.capabilities.getMaxAnisotropy());

    const radius = 1.52;
    const globeGeo = new THREE.SphereGeometry(radius, 64, 48);
    const globeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.albedoMap,
      bumpMap: this.textures.bumpMap,
      bumpScale: 0.055,
      roughnessMap: this.textures.roughnessMap,
      roughness: 0.92,
      metalness: 0.03,
      emissive: new THREE.Color(0xffc970),
      emissiveMap: this.textures.nightLightsMap,
      emissiveIntensity: 0.38,
      envMapIntensity: 0.14,
    });
    this.proceduralGlobe = new THREE.Mesh(globeGeo, globeMat);
    this.earthSpinGroup.add(this.proceduralGlobe);

    // Animated swirling cloud layer
    const cloudGeo = new THREE.SphereGeometry(radius * 1.018, 48, 36);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.cloudMap,
      transparent: true,
      opacity: 0.78,
      roughness: 0.96,
      metalness: 0,
      depthWrite: false,
    });
    this.cloudsMesh = new THREE.Mesh(cloudGeo, cloudMat);
    this.earthSpinGroup.add(this.cloudsMesh);

    // Soft inner atmospheric limb scattering sheen
    const innerAtmoGeo = new THREE.SphereGeometry(radius * 1.016, 48, 36);
    this.innerGlowMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(SLIDES[this.currentIndex].atmosphereColor) },
        uIntensity: { value: 0.34 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float rim = 1.0 - max(0.0, dot(viewDir, vNormal));
          float glow = pow(rim, 4.8) * uIntensity;
          gl_FragColor = vec4(uColor, glow);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.innerAtmoMesh = new THREE.Mesh(innerAtmoGeo, this.innerGlowMat);
    this.earthAnchor.add(this.innerAtmoMesh);

    // Outer Fresnel atmospheric halo that fades invisibly to 0 at its outer edge
    const outerAtmoGeo = new THREE.SphereGeometry(radius * 1.24, 48, 36);
    this.atmosphereMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(SLIDES[this.currentIndex].atmosphereColor) },
        uIntensity: { value: 0.95 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          // For BackSide sphere: dot(-vNormal, viewDir) is 0 at outer rim, 1 at center.
          // Raise to power so glow peaks gently near Earth's horizon and fades to ZERO at the outer shell edge!
          float facing = max(0.0, dot(-vNormal, viewDir));
          float halo = pow(facing, 4.2) * uIntensity;
          gl_FragColor = vec4(uColor, halo);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.outerAtmoMesh = new THREE.Mesh(outerAtmoGeo, this.atmosphereMat);
    this.earthAnchor.add(this.outerAtmoMesh);

    // Subtle glowing Sun indicator for Day, Night & Seasons (Slide 14)
    this.sunDiscGroup = new THREE.Group();
    const sunCoreGeo = new THREE.SphereGeometry(0.42, 32, 24);
    const sunCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe49a });
    const sunHaloGeo = new THREE.SphereGeometry(0.68, 32, 24);
    const sunHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffa732,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sunDiscGroup.add(new THREE.Mesh(sunCoreGeo, sunCoreMat));
    this.sunDiscGroup.add(new THREE.Mesh(sunHaloGeo, sunHaloMat));
    this.sunDiscGroup.position.set(4.8, 0.8, 1.2);
    this.sunDiscGroup.visible = false;
    this.scene.add(this.sunDiscGroup);

    // Initial resting state for active slide
    const slide = SLIDES[this.currentIndex];
    this.fromPose = getEarthTargetPose(slide.earthPosition, slide.earthScale, this.aspect, slide.visualType === 'thank-you');
    this.toPose = this.fromPose;
    const initRot = lonLatToEarthRotation(slide.earthRotationFocus.lonDeg, slide.earthRotationFocus.latDeg);
    this.baseRotY = initRot.yRad;
    this.startRotY = initRot.yRad;
    this.targetRotY = initRot.yRad;
    this.startRotX = initRot.xRad;
    this.targetRotX = initRot.xRad;

    this.applyPose(this.toPose, this.baseRotY, this.targetRotX);
    this.applyEnvironment(slide, slide, 1);

    // Event listeners
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Initial frame then kick off loop
    this.renderer.render(this.scene, this.camera);
    this.callbacks.onReady();
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.callbacks.onContextLost();
  };

  private handleContextRestored = () => {
    this.callbacks.onContextRestored();
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
    this.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  };

  private handleResize() {
    if (this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.aspect = width / height;
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);

    const toSlide = SLIDES[this.toIndex];
    const fromSlide = SLIDES[this.fromIndex];
    this.toPose = getEarthTargetPose(toSlide.earthPosition, toSlide.earthScale, this.aspect, toSlide.visualType === 'thank-you');
    this.fromPose = getEarthTargetPose(fromSlide.earthPosition, fromSlide.earthScale, this.aspect, fromSlide.visualType === 'thank-you');
    if (!this.isTransitioning) {
      this.applyPose(this.toPose, this.baseRotY + this.idleSpinAngle, this.targetRotX);
    }
  }

  public setTransitionDuration(ms: number) {
    this.transitionDurationMs = Math.max(300, Math.min(10000, ms));
  }

  public transitionTo(nextIndex: number, instant = false) {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, nextIndex));
    if (clamped === this.toIndex && this.isTransitioning) return;
    if (clamped === this.currentIndex && !this.isTransitioning) return;

    const fromSlide = SLIDES[this.isTransitioning ? this.toIndex : this.currentIndex];
    const toSlide = SLIDES[clamped];

    // Snapshot current world pose so interrupting mid-flight never teleports the Earth
    this.fromPose = {
      x: this.earthAnchor.position.x,
      y: this.earthAnchor.position.y,
      z: this.earthAnchor.position.z,
      scale: this.earthAnchor.scale.x,
      camX: this.camera.position.x,
      camY: this.camera.position.y,
      camZ: this.camera.position.z,
      spinOffsetY: 0,
      tiltX: this.earthTiltGroup.rotation.x,
    };
    this.toPose = getEarthTargetPose(
      toSlide.earthPosition,
      toSlide.earthScale,
      this.aspect,
      toSlide.visualType === 'thank-you'
    );

    const desiredRot = lonLatToEarthRotation(
      toSlide.earthRotationFocus.lonDeg,
      toSlide.earthRotationFocus.latDeg
    );
    const currentEffectiveY = this.baseRotY + this.idleSpinAngle;
    this.startRotY = currentEffectiveY;
    this.targetRotY = currentEffectiveY + shortestAngleDelta(currentEffectiveY, desiredRot.yRad);
    this.startRotX = this.earthTiltGroup.rotation.x;
    this.targetRotX = desiredRot.xRad;
    this.baseRotY = this.targetRotY;
    this.idleSpinAngle = 0;

    this.fromIndex = fromSlide.index;
    this.toIndex = clamped;
    this.lastReportedProgress = -1;

    if (instant || this.reducedMotion) {
      this.isTransitioning = false;
      this.currentIndex = clamped;
      this.applyPose(this.toPose, this.targetRotY, this.targetRotX);
      this.applyEnvironment(fromSlide, toSlide, 1);
      this.callbacks.onTransitionTick(computeTransitionPhases(1), this.fromIndex, this.toIndex);
      this.callbacks.onTransitionComplete(clamped);
      return;
    }

    this.isTransitioning = true;
    this.transitionStartMs = performance.now();
  }

  /**
   * Replaces the built-in Earth with ANY valid user-supplied .glb/.gltf model
   * (textured or untextured, single or multi-mesh, animated or static) inside
   * the exact same persistent earthSpinGroup so it inherits every single slide
   * flight, rotation, scaling, parallax, and lighting animation.
   */
  public async loadCustomGlb(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(dracoLoader);

    const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
      (resolve, reject) => {
        loader.parse(
          buffer,
          '',
          (result) => resolve(result),
          (err) => reject(err ?? new Error('Unable to parse GLB file'))
        );
      }
    ).finally(() => {
      dracoLoader.dispose();
    });

    const root = gltf.scene;
    root.updateMatrixWorld(true);

    const meshes: THREE.Mesh[] = [];
    let maxTexturedRadius = 0;
    let hasAnyTexturedMesh = false;
    const tempBox = new THREE.Box3();
    const tempSize = new THREE.Vector3();

    root.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      meshes.push(mesh);
      tempBox.setFromObject(mesh);
      tempBox.getSize(tempSize);
      const radius = Math.max(tempSize.x, tempSize.y, tempSize.z) * 0.5;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const hasMap = mats.some((m) => Boolean((m as THREE.MeshStandardMaterial).map));
      if (hasMap) {
        hasAnyTexturedMesh = true;
        maxTexturedRadius = Math.max(maxTexturedRadius, radius);
      }
    });

    if (meshes.length === 0) {
      throw new Error('This GLB file contains no 3D meshes.');
    }

    const surfaceBox = new THREE.Box3();
    let visiblePrimaryCount = 0;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    for (const mesh of meshes) {
      tempBox.setFromObject(mesh);
      tempBox.getSize(tempSize);
      const radius = Math.max(tempSize.x, tempSize.y, tempSize.z) * 0.5;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const primaryMat = mats[0] as THREE.MeshStandardMaterial | THREE.MeshBasicMaterial | undefined;
      const matName = primaryMat?.name ?? '';
      const hasColorMap = mats.some((m) => Boolean((m as THREE.MeshStandardMaterial).map));
      const hasVertexColors = Boolean(mesh.geometry?.attributes?.color);
      const color = primaryMat && 'color' in primaryMat ? primaryMat.color : null;
      const colorLum = color ? 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b : 1;
      const emissive =
        primaryMat && 'emissive' in primaryMat ? (primaryMat as THREE.MeshStandardMaterial).emissive : null;
      const emissiveLum = emissive ? 0.2126 * emissive.r + 0.7152 * emissive.g + 0.0722 * emissive.b : 0;
      const hasEmissiveMap = Boolean(
        primaryMat && 'emissiveMap' in primaryMat && (primaryMat as THREE.MeshStandardMaterial).emissiveMap
      );

      const role = classifyGlbMeshRole(
        {
          name: mesh.name ?? '',
          materialName: matName,
          radius,
          hasColorMap,
          hasVertexColors,
          isTransparent: Boolean(primaryMat?.transparent),
          opacity: primaryMat?.opacity ?? 1,
          isBrightUntextured: !hasColorMap && !hasVertexColors && colorLum > 0.72,
          hasWhiteEmissiveWithoutMap: !hasEmissiveMap && emissiveLum > 0.35,
        },
        maxTexturedRadius,
        hasAnyTexturedMesh,
        meshes.length
      );

      if (role === 'atmosphere' && meshes.length > 1) {
        mesh.visible = false;
        continue;
      }

      if (role === 'clouds' && meshes.length > 1) {
        if (!hasColorMap) {
          mesh.visible = false;
          continue;
        }
        mats.forEach((m) => {
          const mat = m as THREE.MeshStandardMaterial;
          if (mat.map) {
            mat.map.colorSpace = THREE.SRGBColorSpace;
            mat.map.anisotropy = Math.min(8, maxAniso);
          }
          mat.transparent = true;
          mat.depthWrite = false;
          mat.opacity = Math.min(mat.opacity ?? 0.65, 0.68);
          mat.blending = THREE.AdditiveBlending;
          mat.roughness = 0.95;
          mat.metalness = 0;
          if ('envMapIntensity' in mat) mat.envMapIntensity = 0.08;
          mat.needsUpdate = true;
        });
        continue;
      }

      mesh.visible = true;
      visiblePrimaryCount += 1;
      surfaceBox.expandByObject(mesh);

      const normalizedMats = mats.map((origMat) => {
        const std = origMat as THREE.MeshStandardMaterial;

        if (origMat.type === 'MeshBasicMaterial') {
          const basic = origMat as THREE.MeshBasicMaterial;
          if (basic.map) {
            basic.map.colorSpace = THREE.SRGBColorSpace;
            basic.map.anisotropy = Math.min(8, maxAniso);
          }
          const bLum = 0.2126 * basic.color.r + 0.7152 * basic.color.g + 0.0722 * basic.color.b;
          const outColor = shouldSoftenPureWhiteMaterial(Boolean(basic.map), hasVertexColors, bLum)
            ? new THREE.Color('#9fb7d4')
            : basic.map
            ? new THREE.Color(0xffffff)
            : basic.color.clone();

          return new THREE.MeshStandardMaterial({
            color: outColor,
            map: basic.map ?? null,
            vertexColors: hasVertexColors,
            roughness: 0.64,
            metalness: 0.08,
            envMapIntensity: 0.22,
          });
        }

        if (std.map) {
          std.map.colorSpace = THREE.SRGBColorSpace;
          std.map.anisotropy = Math.min(8, maxAniso);
          std.color.setHex(0xffffff);
        } else if ('color' in std) {
          const cLum = 0.2126 * std.color.r + 0.7152 * std.color.g + 0.0722 * std.color.b;
          if (shouldSoftenPureWhiteMaterial(false, hasVertexColors, cLum)) {
            // Soft shaded studio finish so untextured pure-white meshes show clear 3D depth instead of a flat blank circle
            std.color.set('#a8bfd8');
          }
        }

        if (hasVertexColors) {
          std.vertexColors = true;
        }

        if (std.emissiveMap) {
          std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          std.emissiveMap.anisotropy = Math.min(8, maxAniso);
        }

        if ('emissive' in std) {
          const eLum = 0.2126 * std.emissive.r + 0.7152 * std.emissive.g + 0.0722 * std.emissive.b;
          std.emissiveIntensity = sanitizeEmissiveIntensity(
            Boolean(std.emissiveMap),
            eLum,
            std.emissiveIntensity
          );
        }

        if ('roughness' in std && 'metalness' in std) {
          const safe = sanitizePbrValues(
            Boolean(std.roughnessMap),
            Boolean(std.metalnessMap),
            std.roughness,
            std.metalness
          );
          std.roughness = safe.roughness;
          std.metalness = safe.metalness;
          std.envMapIntensity = safe.envMapIntensity;
        }

        // Only enable transparency when alpha actually matters
        if (std.opacity >= 0.99 && !std.map) {
          std.transparent = false;
        }
        std.needsUpdate = true;
        return std;
      });

      mesh.material = Array.isArray(mesh.material) ? normalizedMats : normalizedMats[0];
    }

    // Fallback safety: if heuristic filtering hid every mesh, re-show all meshes unconditionally!
    if (visiblePrimaryCount === 0) {
      for (const mesh of meshes) {
        mesh.visible = true;
        surfaceBox.expandByObject(mesh);
      }
    }

    const fitBox = surfaceBox.isEmpty() ? new THREE.Box3().setFromObject(root) : surfaceBox;
    const size = fitBox.getSize(new THREE.Vector3());
    const center = fitBox.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim <= 0 || !Number.isFinite(maxDim)) {
      this.disposeObjectTree(root);
      throw new Error('The GLB model has empty geometry bounds.');
    }

    // Scale cleanly to match the hero Earth diameter (3.04) and center at the spin pivot
    const targetDiameter = 3.04;
    const scaleFactor = targetDiameter / maxDim;
    root.scale.multiplyScalar(scaleFactor);
    root.position.set(
      -center.x * scaleFactor,
      -center.y * scaleFactor,
      -center.z * scaleFactor
    );

    // Clean up any previous custom GLB and its animation mixer
    if (this.customMixer) {
      this.customMixer.stopAllAction();
      this.customMixer = null;
    }
    if (this.customGlbGroup) {
      this.earthSpinGroup.remove(this.customGlbGroup);
      this.disposeObjectTree(this.customGlbGroup);
      this.customGlbGroup = null;
    }

    this.customGlbGroup = new THREE.Group();
    this.customGlbGroup.add(root);
    this.earthSpinGroup.add(this.customGlbGroup);

    // Play any embedded animations inside the uploaded GLB automatically
    if (gltf.animations && gltf.animations.length > 0) {
      this.customMixer = new THREE.AnimationMixer(root);
      gltf.animations.forEach((clip) => {
        this.customMixer?.clipAction(clip).play();
      });
    }

    // Hide procedural Earth layers so ANY uploaded GLB cleanly replaces it
    this.proceduralGlobe.visible = false;
    this.cloudsMesh.visible = false;
    this.innerAtmoMesh.visible = hasAnyTexturedMesh;
    this.outerAtmoMesh.visible = true;

    return file.name;
  }

  public resetToProceduralEarth() {
    if (this.customMixer) {
      this.customMixer.stopAllAction();
      this.customMixer = null;
    }
    if (this.customGlbGroup) {
      this.earthSpinGroup.remove(this.customGlbGroup);
      this.disposeObjectTree(this.customGlbGroup);
      this.customGlbGroup = null;
    }
    this.proceduralGlobe.visible = true;
    this.cloudsMesh.visible = true;
    this.innerAtmoMesh.visible = true;
    this.outerAtmoMesh.visible = true;
  }

  private applyPose(pose: EarthPose, spinY: number, tiltX: number) {
    this.earthAnchor.position.set(pose.x, pose.y, pose.z);
    this.earthAnchor.scale.setScalar(pose.scale);
    this.earthTiltGroup.rotation.x = tiltX;
    this.earthSpinGroup.rotation.y = spinY;

    // Gentle cursor parallax adds tactile depth without moving text or obscuring content
    const parallaxX = this.pointerX * 0.14;
    const parallaxY = -this.pointerY * 0.08;
    this.camera.position.set(pose.camX + parallaxX, pose.camY + parallaxY, pose.camZ);
    this.camera.lookAt(0, 0, 0);
  }

  private applyEnvironment(from: SlideData, to: SlideData, t: number) {
    this._fromAtmo.set(from.atmosphereColor);
    this._toAtmo.set(to.atmosphereColor);
    this._tmpColor.copy(this._fromAtmo).lerp(this._toAtmo, t);

    this.atmosphereMat.uniforms.uColor.value.copy(this._tmpColor);
    this.innerGlowMat.uniforms.uColor.value.copy(this._tmpColor);

    const isDarkTo = to.theme === 'dark';
    const isDarkFrom = from.theme === 'dark';
    const darkMix = (isDarkFrom ? 1 : 0) + ((isDarkTo ? 1 : 0) - (isDarkFrom ? 1 : 0)) * t;
    this.atmosphereMat.uniforms.uIntensity.value = 0.48 + darkMix * 0.45;
    this.innerGlowMat.uniforms.uIntensity.value = 0.16 + darkMix * 0.2;

    // Starfield fades softly on crisp light daylight slides
    const targetStars = from.starOpacity + (to.starOpacity - from.starOpacity) * t;
    this.starsMat.opacity = targetStars * 0.88;
    this.starsPoints.visible = this.starsMat.opacity > 0.02;

    // Smooth Sun key-light direction interpolation
    this._sunFrom.set(from.sunDirection[0], from.sunDirection[1], from.sunDirection[2]);
    this._sunTo.set(to.sunDirection[0], to.sunDirection[1], to.sunDirection[2]);
    this.keyLight.position.copy(this._sunFrom).lerp(this._sunTo, t);

    // Stronger Day/Night contrast on Slide 14 (Day, Night & Seasons)
    const dnFrom = from.isDayNightMode ? 1 : 0;
    const dnTo = to.isDayNightMode ? 1 : 0;
    const dnMix = dnFrom + (dnTo - dnFrom) * t;

    this.keyLight.intensity = 2.6 + dnMix * 1.45;
    this.fillLight.intensity = 0.56 - dnMix * 0.48 + (1 - darkMix) * 0.38;
    this.rimLight.intensity = 1.1 - dnMix * 0.85;

    const globMat = this.proceduralGlobe.material as THREE.MeshStandardMaterial;
    globMat.emissiveIntensity = 0.2 + darkMix * 0.3 + dnMix * 1.05;

    // Keep floating sphere hidden so it never obstructs Slide 14 typography;
    // the real 3D directional Sun light terminator illustrates Day & Night cleanly!
    this.sunDiscGroup.visible = false;
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame() {
    if (this.isDisposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.isDisposed) return;

    const now = performance.now();
    const delta = Math.min(0.1, (now - this.lastTimeMs) / 1000);
    this.lastTimeMs = now;

    // Gentle continuous Earth & cloud rotation (+ any embedded GLB animations)
    if (!this.reducedMotion) {
      const spinSpeed = SLIDES[this.toIndex].isDayNightMode ? 0.24 : 0.085;
      this.idleSpinAngle += delta * spinSpeed;
      this.cloudsMesh.rotation.y += delta * 0.022;
      this.starsPoints.rotation.y += delta * 0.004;
      this.customMixer?.update(delta);
    }

    if (this.isTransitioning) {
      const rawProgress = (now - this.transitionStartMs) / this.transitionDurationMs;
      const clampedProgress = Math.max(0, Math.min(1, rawProgress));
      const phases = computeTransitionPhases(clampedProgress);
      const dir = transitionDirection(this.fromIndex, this.toIndex);

      const pose = interpolateEarthPose(this.fromPose, this.toPose, phases.earthFlightT, dir);
      const spinBase = this.startRotY + (this.targetRotY - this.startRotY) * phases.earthFlightT;
      const tiltX = this.startRotX + (this.targetRotX - this.startRotX) * phases.earthFlightT;

      this.applyPose(pose, spinBase + pose.spinOffsetY + this.idleSpinAngle, tiltX + pose.tiltX - this.toPose.tiltX);
      this.applyEnvironment(SLIDES[this.fromIndex], SLIDES[this.toIndex], phases.environmentT);

      // Throttle React phase callback slightly for smooth 60fps compositor efficiency
      if (Math.abs(clampedProgress - this.lastReportedProgress) > 0.006 || clampedProgress === 1) {
        this.lastReportedProgress = clampedProgress;
        this.callbacks.onTransitionTick(phases, this.fromIndex, this.toIndex);
      }

      if (clampedProgress >= 1) {
        this.isTransitioning = false;
        this.currentIndex = this.toIndex;
        this.callbacks.onTransitionComplete(this.currentIndex);
      }
    } else {
      // Calm idle rotation around tilted axis
      this.applyPose(this.toPose, this.baseRotY + this.idleSpinAngle, this.targetRotX);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private disposeObjectTree(obj: THREE.Object3D) {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m?.dispose());
      }
    });
  }

  public dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    if (this.customMixer) {
      this.customMixer.stopAllAction();
      this.customMixer = null;
    }
    this.textures.dispose();
    this.disposeObjectTree(this.scene);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
