import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ChevronDown, ChevronUp, Play, RotateCcw } from 'lucide-react';
import { CatalogProduct, MatEndShape } from '../data/catalog';
import { buildProduct3D, BuiltProduct3D } from '../three/productBuilder';
import { detectSoftwareGl, setupVirtualPhotoStudio } from '../three/studioEngine';

interface Product3DViewerProps {
  product: CatalogProduct;
  selectedColorHex: string;
  endShape?: MatEndShape;
  onSelectColor?: (hex: string) => void;
  heightClass?: string;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3(0, 0.16, 0);

export const Product3DViewer: React.FC<Product3DViewerProps> = ({
  product,
  selectedColorHex,
  endShape = 'rect',
  onSelectColor,
  heightClass = 'h-[420px] sm:h-[500px]',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [animActive, setAnimActive] = useState(false);

  const animTargetRef = useRef(0);
  const animCurrentRef = useRef(0);
  const camTransitionRef = useRef<{ active: boolean; pos: THREE.Vector3 }>({
    active: false,
    pos: new THREE.Vector3(1.8, 1.4, 2.2),
  });
  const builtRef = useRef<BuiltProduct3D | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const baseDistanceRef = useRef(2.4);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        setControlsCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 460;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    const disposeStudio = setupVirtualPhotoStudio(scene, renderer, isSoftwareGl);

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 0.85;
    controls.maxDistance = 5.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.copy(_targetLook);

    const built = buildProduct3D(product, selectedColorHex, endShape);
    builtRef.current = built;
    scene.add(built.group);
    baseDistanceRef.current = built.recommendedDistance;

    const d = built.recommendedDistance;
    camera.position.set(d * 0.68, d * 0.54, d * 0.88);
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    setIsReady(true);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMore = false;

        if (Math.abs(animCurrentRef.current - animTargetRef.current) > 0.003) {
          animCurrentRef.current = THREE.MathUtils.damp(
            animCurrentRef.current,
            animTargetRef.current,
            5.5,
            delta
          );
          built.update(animCurrentRef.current, now / 1000);
          needsMore = true;
        }

        if (camTransitionRef.current.active) {
          _targetPos.copy(camTransitionRef.current.pos);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 6, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 6, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 6, delta);
          if (camera.position.distanceTo(_targetPos) < 0.02) {
            camTransitionRef.current.active = false;
          } else {
            needsMore = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;

    controls.addEventListener('start', () => {
      camTransitionRef.current.active = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      controls.dispose();
      built.dispose();
      disposeStudio();
      renderer.dispose();
    };
  }, [product.id, selectedColorHex, endShape]);

  const handleToggleInteraction = () => {
    const next = !animActive;
    setAnimActive(next);
    animTargetRef.current = next ? 1 : 0;
    requestRenderRef.current();
  };

  const handleResetView = () => {
    setAnimActive(false);
    animTargetRef.current = 0;
    const d = baseDistanceRef.current;
    camTransitionRef.current.pos.set(d * 0.68, d * 0.54, d * 0.88);
    camTransitionRef.current.active = true;
    requestRenderRef.current();
  };

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden bg-[#F8F6F2] border border-[#1C1917]/10 select-none`}>
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {!isReady && !contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F8F6F2] z-10 pointer-events-none">
          <div className="w-9 h-9 rounded-full border-2 border-[#31254D]/25 border-t-[#31254D] animate-spin mb-3" />
          <p className="text-xs font-medium text-[#1C1917]">3D Ürün Modeli Hazırlanıyor</p>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F8F6F2] z-10 p-6 text-center">
          <p className="text-sm font-medium text-[#1C1917]">3D ürün görünümü yeniden başlatılıyor.</p>
        </div>
      )}

      <div className="absolute top-3 left-3 z-10 pointer-events-none">
        <span className="text-[11px] font-medium text-[#57534E] bg-[#FAF8F5]/90 px-2.5 py-1 rounded border border-[#1C1917]/8">
          3D Ürün İnceleme — Sürükle ve Yakınlaştır
        </span>
      </div>

      <div
        className={`absolute left-1/2 -translate-x-1/2 bottom-3 z-10 w-[calc(100%-24px)] max-w-[560px] transition-transform duration-300 ${
          controlsCollapsed ? 'translate-y-[calc(100%-28px)]' : 'translate-y-0'
        }`}
      >
        <div className="flex justify-center mb-1">
          <button
            type="button"
            onClick={() => setControlsCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-medium text-[#57534E] bg-[#FFFFFF] border border-[#1C1917]/10 rounded-t-md shadow-xs hover:text-[#1C1917] cursor-pointer"
            aria-label={controlsCollapsed ? '3D Kontrolleri Göster' : '3D Kontrolleri Gizle'}
          >
            {controlsCollapsed ? (
              <>
                <ChevronUp className="w-3 h-3" /> Kontroller
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3" /> Gizle
              </>
            )}
          </button>
        </div>

        <div className="bg-[#FFFFFF]/95 border border-[#1C1917]/10 rounded-xl px-3 py-2 shadow-sm flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleToggleInteraction}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              animActive
                ? 'bg-[#31254D] text-white'
                : 'bg-[#F3EFEA] text-[#1C1917] hover:bg-[#ECEAF3]'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            {product.interactionLabel}
          </button>

          {product.colors.length > 0 && onSelectColor && (
            <div className="flex items-center gap-1.5" role="group" aria-label="Renk seçenekleri">
              {product.colors.map((c) => {
                const active = c.hex.toLowerCase() === selectedColorHex.toLowerCase();
                return (
                  <button
                    key={c.name}
                    type="button"
                    title={c.name}
                    onClick={() => onSelectColor(c.hex)}
                    className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                      active ? 'scale-110 ring-2 ring-[#31254D] ring-offset-1 border-white' : 'border-[#1C1917]/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={c.name}
                  />
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={handleResetView}
            title="Görünümü Sıfırla"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#57534E] hover:text-[#1C1917] bg-[#F3EFEA] hover:bg-[#ECEAF3] rounded-lg cursor-pointer"
            aria-label="Görünümü Sıfırla"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sıfırla
          </button>
        </div>
      </div>
    </div>
  );
};
