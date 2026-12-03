import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { CatalogProduct, MatEndShape } from '../data/catalog';
import { createContactShadowTexture, preloadYmtLogo } from './proceduralTextures';
import { buildProduct3D } from './productBuilder';

export const STUDIO_BG_HEX = 0xfdfcfb;

let cachedSoftwareGl: boolean | null = null;
export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function setupVirtualPhotoStudio(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  sharedEnvTex?: THREE.Texture,
  transparentBackdrop = false
) {
  scene.fog = null;
  if (!transparentBackdrop) {
    scene.background = new THREE.Color(STUDIO_BG_HEX);
  } else {
    scene.background = null;
  }

  let ownEnvTex: THREE.Texture | null = null;
  if (sharedEnvTex) {
    scene.environment = sharedEnvTex;
  } else {
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    ownEnvTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = ownEnvTex;
    pmremGenerator.dispose();
  }
  scene.environmentIntensity = 0.48;

  const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e0d8, 0.36);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbf4, 2.35);
  keyLight.position.set(2.9, 4.6, 3.3);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    const d = 2.4;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xf6f8ff, 0.85);
  rimLight.position.set(-3.2, 2.5, -2.6);
  scene.add(rimLight);

  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const softbox = new THREE.RectAreaLight(0xffffff, 1.15, 4.0, 2.8);
    softbox.position.set(0, 3.9, 1.3);
    softbox.lookAt(0, 0, 0);
    scene.add(softbox);
  }

  let floorGeo: THREE.PlaneGeometry | null = null;
  let floorMat: THREE.MeshStandardMaterial | null = null;
  if (!transparentBackdrop) {
    floorGeo = new THREE.PlaneGeometry(24, 24);
    floorMat = new THREE.MeshStandardMaterial({
      color: STUDIO_BG_HEX,
      roughness: 0.96,
      metalness: 0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.004;
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);
  }

  const shadowTex = createContactShadowTexture();
  const shadowPlaneGeo = new THREE.PlaneGeometry(2.65, 2.05);
  const shadowPlaneMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.84,
  });
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.001;
  scene.add(shadowPlane);

  return () => {
    if (ownEnvTex) ownEnvTex.dispose();
    floorGeo?.dispose();
    floorMat?.dispose();
    shadowTex.dispose();
    shadowPlaneGeo.dispose();
    shadowPlaneMat.dispose();
  };
}

class StudioThumbnailQueue {
  private cache = new Map<string, string>();
  private queue: {
    key: string;
    product: CatalogProduct;
    colorHex: string;
    endShape: MatEndShape;
    resolve: (url: string) => void;
  }[] = [];
  private running = false;
  private sharedRenderer: THREE.WebGLRenderer | null = null;
  private sharedEnvTex: THREE.Texture | null = null;

  getCached(productId: string, colorHex: string, endShape: MatEndShape = 'rect'): string | undefined {
    return this.cache.get(`${productId}:${colorHex}:${endShape}`);
  }

  enqueue(product: CatalogProduct, colorHex: string, endShape: MatEndShape = 'rect'): Promise<string> {
    const key = `${product.id}:${colorHex}:${endShape}`;
    const existing = this.cache.get(key);
    if (existing) return Promise.resolve(existing);

    return new Promise((resolve) => {
      this.queue.push({ key, product, colorHex, endShape, resolve });
      if (!this.running) {
        this.processNext();
      }
    });
  }

  private ensureRenderer(): { renderer: THREE.WebGLRenderer; envTex: THREE.Texture; isSoftwareGl: boolean } {
    const isSoftwareGl = detectSoftwareGl();
    const width = 960;
    const height = 720;
    if (!this.sharedRenderer) {
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.sharedRenderer = renderer;

      const pmrem = new THREE.PMREMGenerator(renderer);
      this.sharedEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }
    return {
      renderer: this.sharedRenderer,
      envTex: this.sharedEnvTex!,
      isSoftwareGl,
    };
  }

  private async processNext() {
    if (this.queue.length === 0) {
      this.running = false;
      return;
    }
    this.running = true;

    await preloadYmtLogo();

    const runStep = () => {
      const item = this.queue.shift();
      if (!item) {
        this.running = false;
        return;
      }
      if (this.cache.has(item.key)) {
        item.resolve(this.cache.get(item.key)!);
        setTimeout(() => this.processNext(), 0);
        return;
      }

      try {
        const { renderer, envTex, isSoftwareGl } = this.ensureRenderer();
        const width = 960;
        const height = 720;

        const scene = new THREE.Scene();
        const disposeStudio = setupVirtualPhotoStudio(scene, renderer, isSoftwareGl, envTex);

        const built = buildProduct3D(item.product, item.colorHex, item.endShape);
        scene.add(built.group);

        const camera = new THREE.PerspectiveCamera(31, width / height, 0.1, 30);
        const dist = built.recommendedDistance * 0.98;
        camera.position.set(dist * 0.65, dist * 0.54, dist * 0.88);
        camera.lookAt(0, 0.13, 0);

        renderer.render(scene, camera);
        const dataUrl = renderer.domElement.toDataURL('image/webp', 0.96);
        this.cache.set(item.key, dataUrl);
        item.resolve(dataUrl);

        built.dispose();
        disposeStudio();
      } catch {
        item.resolve('');
      }

      setTimeout(() => this.processNext(), 4);
    };

    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(runStep);
    } else {
      setTimeout(runStep, 8);
    }
  }
}

export const studioThumbnailQueue = new StudioThumbnailQueue();
