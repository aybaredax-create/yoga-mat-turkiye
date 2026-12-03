import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CATALOG_PRODUCTS } from '../data/catalog';
import { preloadYmtLogo } from '../three/proceduralTextures';
import { buildProduct3D } from '../three/productBuilder';
import { detectSoftwareGl, setupVirtualPhotoStudio } from '../three/studioEngine';
import { playSyncedHeroJazzIntro } from '../utils/jazzIntroAudio';

interface HeroTartanMatUnrollProps {
  onInspectProduct?: () => void;
}

export const HeroTartanMatUnroll: React.FC<HeroTartanMatUnrollProps> = ({ onInspectProduct }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let frameId = 0;
    let cleanupFns: (() => void)[] = [];
    let jazzAudioHandle: { stop: () => void } | null = null;

    const initScene = async () => {
      await preloadYmtLogo();
      if (disposed || !container) return;

      const seasonalMat =
        CATALOG_PRODUCTS.find((p) => p.slug === 'yilbasina-ozel-ekoseli-yoga-mat') ||
        CATALOG_PRODUCTS[0];
      const burgundyHex = seasonalMat.colors[0]?.hex || '#881837';

      const isSoftwareGl = detectSoftwareGl();
      const width = container.clientWidth || 640;
      const height = container.clientHeight || 500;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const canvas = renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(canvas);

      const onLost = (e: Event) => e.preventDefault();
      canvas.addEventListener('webglcontextlost', onLost);

      const scene = new THREE.Scene();
      // Transparent backdrop so the stage blends seamlessly into #FAF8F5 site cream-white surface
      const disposeStudio = setupVirtualPhotoStudio(scene, renderer, isSoftwareGl, undefined, true);

      const built = buildProduct3D(seasonalMat, burgundyHex, 'oval', {
        startRoll: 1.0,
        endRoll: 0.0,
      });
      // Slight elegant editorial diagonal orientation preserved identically, scaled ~25% larger via closer studio framing
      built.group.rotation.y = -0.32;
      scene.add(built.group);

      const camera = new THREE.PerspectiveCamera(31.5, width / height, 0.1, 30);
      const startCam = new THREE.Vector3(1.01, 0.85, 1.58);
      const endCam = new THREE.Vector3(1.26, 1.22, 1.88);
      camera.position.copy(startCam);
      camera.lookAt(0, 0.06, 0);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (prefersReducedMotion || isSoftwareGl) {
        built.update(1, 0);
        camera.position.copy(endCam);
        camera.lookAt(0, 0.05, 0);
        renderer.render(scene, camera);
        setReady(true);
      } else {
        setReady(true);
        const startDelayMs = 260;
        const durationMs = 2450;
        const startTime = performance.now();
        let hasTriggeredAudio = false;

        const animate = (now: number) => {
          if (disposed) return;
          const elapsed = now - startTime - startDelayMs;

          if (elapsed < 0) {
            built.update(0, now / 1000);
            camera.position.copy(startCam);
            camera.lookAt(0, 0.06, 0);
            renderer.render(scene, camera);
            frameId = requestAnimationFrame(animate);
            return;
          }

          if (!hasTriggeredAudio) {
            hasTriggeredAudio = true;
            jazzAudioHandle = playSyncedHeroJazzIntro(durationMs / 1000);
          }

          const rawT = Math.min(1, elapsed / durationMs);
          // Smooth weighted textile unroll curve (gentle start, controlled deceleration)
          const eased =
            rawT < 0.5
              ? 4 * rawT * rawT * rawT
              : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

          built.update(eased, now / 1000);
          camera.position.lerpVectors(startCam, endCam, eased);
          camera.lookAt(0, THREE.MathUtils.lerp(0.08, 0.04, eased), 0);

          renderer.render(scene, camera);

          if (rawT < 1) {
            frameId = requestAnimationFrame(animate);
          }
        };

        frameId = requestAnimationFrame(animate);
      }

      const onResize = () => {
        if (!container || disposed) return;
        const w = container.clientWidth || 640;
        const h = container.clientHeight || 500;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.render(scene, camera);
      };
      window.addEventListener('resize', onResize);

      cleanupFns = [
        () => cancelAnimationFrame(frameId),
        () => jazzAudioHandle?.stop(),
        () => window.removeEventListener('resize', onResize),
        () => canvas.removeEventListener('webglcontextlost', onLost),
        () => built.dispose(),
        () => disposeStudio(),
        () => renderer.dispose(),
      ];
    };

    initScene();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      jazzAudioHandle?.stop();
      cleanupFns.forEach((fn) => fn());
    };
  }, []);

  return (
    <div
      onClick={onInspectProduct}
      role={onInspectProduct ? 'button' : undefined}
      tabIndex={onInspectProduct ? 0 : undefined}
      onKeyDown={(e) => {
        if (onInspectProduct && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onInspectProduct();
        }
      }}
      aria-label="Yılbaşına özel bordo ekose oval uçlu yoga matı"
      className="relative w-full min-h-[340px] sm:min-h-[460px] lg:min-h-[500px] flex items-center justify-center cursor-pointer"
    >
      <div ref={containerRef} className="w-full h-full min-h-[340px] sm:min-h-[460px] lg:min-h-[500px]" />
      {!ready && (
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <div className="w-44 h-16 rounded-full bg-[#881837]/15" />
        </div>
      )}
    </div>
  );
};
