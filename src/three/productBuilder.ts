import * as THREE from 'three';
import { CatalogProduct, MatEndShape } from '../data/catalog';
import {
  createBallTexture,
  createCorkMatTextures,
  createDumbbellLabelTexture,
  createEvaGridTexture,
  createFabricTexture,
  createPrintedMatTextures,
  createRubberMatTextures,
  createStoneMatTextures,
  createTartanMatTextures,
  ProceduralTextureSet,
  RubberSurfaceKind,
} from './proceduralTextures';

export interface BuildProductOptions {
  startRoll?: number;
  endRoll?: number;
}

export interface BuiltProduct3D {
  group: THREE.Group;
  update: (animProgress: number, elapsed: number) => void;
  dispose: () => void;
  recommendedDistance: number;
}

function makeMat(params: THREE.MeshPhysicalMaterialParameters): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial(params);
}

function trackDisposable<T extends { dispose: () => void }>(
  disposables: { dispose: () => void }[],
  item: T
): T {
  disposables.push(item);
  return item;
}

function createRoundedMatStripGeometry(
  length: number,
  width: number,
  thickness: number,
  segX = 128,
  segZ = 44,
  cornerRadius = 0.068
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(length, thickness, width, segX, 1, segZ);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;
  const hx = length / 2;
  const hz = width / 2;
  const r = Math.min(cornerRadius, hx * 0.44, hz * 0.96);

  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i];
    const z = arr[i + 2];
    const ix = Math.max(-hx + r, Math.min(hx - r, x));
    const iz = Math.max(-hz + r, Math.min(hz - r, z));
    if (x !== ix && z !== iz) {
      const dx = x - ix;
      const dz = z - iz;
      const dist = Math.hypot(dx, dz);
      if (dist > r) {
        const s = r / dist;
        arr[i] = ix + dx * s;
        arr[i + 2] = iz + dz * s;
      }
    }
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Physically accurate continuous spiral unroll deformation.
 * Supports full tight coil (rollFactor = 1.0) -> partial studio display (~0.45) -> flat resting mat (rollFactor = 0.0)
 * while keeping the mass nicely balanced near studio center X = 0.
 */
function deformRollVertices(
  geo: THREE.BufferGeometry,
  origPos: Float32Array,
  length: number,
  thickness: number,
  rollFactor: number
) {
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;

  const rf = THREE.MathUtils.clamp(rollFactor, 0, 1);
  const rollStart = length * (1 - rf * 0.96);
  const baseRadius = 0.072;
  const pitch = thickness * 1.38;
  const xOffset = rf * length * 0.44;
  const liftY = rf > 0.008 ? thickness * 0.08 : 0;

  for (let i = 0; i < arr.length; i += 3) {
    const x0 = origPos[i];
    const y0 = origPos[i + 1];
    const z0 = origPos[i + 2];

    const s = x0 + length / 2;
    if (s <= rollStart || rf < 0.004) {
      arr[i] = x0 + (rf < 0.004 ? 0 : xOffset);
      arr[i + 1] = y0 + thickness / 2;
      arr[i + 2] = z0;
    } else {
      const arc = s - rollStart;
      const theta = arc / (baseRadius + arc * 0.028);
      const r = baseRadius + (theta / (Math.PI * 2)) * pitch + y0;
      const cx = rollStart - length / 2 + xOffset;
      const cy = baseRadius + thickness + liftY;

      arr[i] = cx + Math.sin(theta) * r;
      arr[i + 1] = cy - Math.cos(theta) * r;
      arr[i + 2] = z0;
    }
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
}

function getRubberSurfaceKind(slug: string): RubberSurfaceKind {
  if (slug.includes('tpe')) return 'tpe';
  if (slug.includes('pvc')) return 'pvc';
  if (slug.includes('nbr') || slug.includes('ekstra-kalin') || slug.includes('pilates-mat')) return 'nbr';
  if (slug.includes('pu-kaucuk')) return 'pu';
  if (slug.includes('suet') || slug.includes('suede')) return 'suede';
  if (slug.includes('dogal-kaucuk')) return 'rubber';
  return 'standard';
}

export function buildProduct3D(
  product: CatalogProduct,
  colorHex: string,
  endShape: MatEndShape = 'rect',
  options?: BuildProductOptions
): BuiltProduct3D {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  let update: (animProgress: number, elapsed: number) => void = () => {};
  let recommendedDistance = 2.55;

  const t = product.model3dType;

  // 1. ROLLING YOGA & PILATES MATS
  if (
    t === 'mat-rolled' ||
    t === 'mat-tartan' ||
    t === 'mat-stone' ||
    t === 'mat-printed' ||
    t === 'mat-cork' ||
    t === 'mat-suede'
  ) {
    const isLong = product.slug === 'extra-long-yoga-mat';
    const isThin = product.slug === 'ince-seyahat-yoga-mat';
    const isStudioThick = product.slug === 'studyo-tipi-pilates-mati';
    const isThick =
      isStudioThick ||
      product.slug === 'nbr-yoga-mat' ||
      product.slug === 'ekstra-kalin-yoga-mat' ||
      product.slug === 'pilates-mati';

    const matLength = isLong ? 2.48 : 2.12;
    const matWidth = 0.86;
    const matThickness = isThin
      ? 0.011
      : isStudioThick
      ? 0.044
      : isThick
      ? 0.036
      : 0.022;

    let topTex: ProceduralTextureSet;
    let roughness = 0.78;
    let sheen = 0;
    let clearcoat = 0;
    let clearcoatRoughness = 0.45;
    let surfaceKind: RubberSurfaceKind = 'standard';

    if (t === 'mat-tartan') {
      topTex = createTartanMatTextures(colorHex);
      roughness = 0.86;
      sheen = 0.1;
    } else if (t === 'mat-stone') {
      topTex = createStoneMatTextures(colorHex);
      roughness = 0.86;
    } else if (t === 'mat-cork') {
      topTex = createCorkMatTextures(colorHex);
      roughness = 0.85;
    } else if (t === 'mat-printed') {
      topTex = createPrintedMatTextures(colorHex);
      roughness = 0.76;
    } else if (t === 'mat-suede') {
      topTex = createRubberMatTextures(colorHex, true, false, 'suede');
      roughness = 0.9;
      sheen = 0.24;
    } else {
      surfaceKind = getRubberSurfaceKind(product.slug);
      const hasAlign =
        product.slug === 'profesyonel-kaymaz-yoga-mat' ||
        product.slug === 'extra-long-yoga-mat' ||
        product.slug === 'pu-kaucuk-yoga-mat';
      const hasEmblemLogo = product.slug === 'ozel-logolu-yoga-mat';
      topTex = createRubberMatTextures(colorHex, hasAlign, hasEmblemLogo, surfaceKind);
      roughness =
        surfaceKind === 'pu'
          ? 0.48
          : surfaceKind === 'pvc'
          ? 0.58
          : surfaceKind === 'nbr'
          ? 0.82
          : surfaceKind === 'tpe'
          ? 0.78
          : surfaceKind === 'rubber'
          ? 0.84
          : 0.76;
      if (surfaceKind === 'pu') {
        clearcoat = 0.14;
        clearcoatRoughness = 0.36;
      } else if (surfaceKind === 'pvc') {
        clearcoat = 0.14;
        clearcoatRoughness = 0.44;
      }
    }

    trackDisposable(disposables, topTex.map);
    trackDisposable(disposables, topTex.bumpMap);
    if (topTex.roughnessMap) trackDisposable(disposables, topTex.roughnessMap);

    const bumpScale =
      surfaceKind === 'nbr' || isThick
        ? 0.024
        : t === 'mat-cork'
        ? 0.019
        : surfaceKind === 'tpe'
        ? 0.016
        : t === 'mat-stone' || surfaceKind === 'rubber'
        ? 0.015
        : t === 'mat-tartan' || surfaceKind === 'pvc'
        ? 0.014
        : surfaceKind === 'pu'
        ? 0.006
        : 0.011;

    const topMat = trackDisposable(
      disposables,
      makeMat({
        map: topTex.map,
        bumpMap: topTex.bumpMap,
        bumpScale,
        roughnessMap: topTex.roughnessMap,
        roughness,
        metalness: 0.01,
        sheen,
        sheenRoughness: 0.85,
        sheenColor: new THREE.Color(colorHex).lerp(new THREE.Color('#ffffff'), 0.3),
        clearcoat,
        clearcoatRoughness,
      })
    );

    const hasDarkRubberBacking =
      t === 'mat-cork' ||
      t === 'mat-suede' ||
      t === 'mat-tartan' ||
      product.slug === 'pu-kaucuk-yoga-mat';

    const backingColor = hasDarkRubberBacking ? '#1E1D20' : colorHex;
    const backingMat = trackDisposable(
      disposables,
      makeMat({
        color: backingColor,
        bumpMap: isThick ? topTex.bumpMap : undefined,
        bumpScale: isThick ? 0.014 : 0,
        roughness: 0.88,
        metalness: 0.01,
      })
    );

    const cornerRadius = endShape === 'oval' ? matWidth * 0.45 : 0.068;
    const geo = trackDisposable(
      disposables,
      createRoundedMatStripGeometry(
        matLength,
        matWidth,
        matThickness,
        140,
        endShape === 'oval' ? 48 : 30,
        cornerRadius
      )
    );
    const origPos = new Float32Array(geo.attributes.position.array as Float32Array);

    const matMesh = new THREE.Mesh(geo, [
      backingMat,
      backingMat,
      topMat,
      backingMat,
      backingMat,
      backingMat,
    ]);
    matMesh.castShadow = true;
    matMesh.receiveShadow = true;
    group.add(matMesh);

    const startRoll = options?.startRoll ?? 0.5;
    const endRoll = options?.endRoll ?? 0.0;
    deformRollVertices(geo, origPos, matLength, matThickness, startRoll);

    recommendedDistance = 2.52;
    update = (animProgress: number) => {
      const rollFactor = THREE.MathUtils.lerp(startRoll, endRoll, animProgress);
      deformRollVertices(geo, origPos, matLength, matThickness, rollFactor);
    };
  }

  // 2. FOLDABLE YOGA MAT (4-panel sculpted Z-accordion studio pose — ZERO text cover photo)
  else if (t === 'mat-foldable') {
    const tex = createRubberMatTextures(colorHex, false, false, 'tpe');
    trackDisposable(disposables, tex.map);
    trackDisposable(disposables, tex.bumpMap);
    if (tex.roughnessMap) trackDisposable(disposables, tex.roughnessMap);

    const panelMat = trackDisposable(
      disposables,
      makeMat({
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: 0.013,
        roughnessMap: tex.roughnessMap,
        roughness: 0.78,
      })
    );

    const edgeColor = new THREE.Color(colorHex).multiplyScalar(0.82);
    const seamMat = trackDisposable(
      disposables,
      makeMat({ color: edgeColor, roughness: 0.88 })
    );

    const pLen = 0.48;
    const pWid = 0.74;
    const pThick = 0.021;
    const panelGeo = trackDisposable(
      disposables,
      createRoundedMatStripGeometry(pLen, pWid, pThick, 28, 20, 0.032)
    );
    const hingeGeo = trackDisposable(
      disposables,
      new THREE.CylinderGeometry(pThick * 0.48, pThick * 0.48, pWid * 0.96, 12)
    );
    const panelMaterials = [seamMat, seamMat, panelMat, panelMat, seamMat, seamMat];

    const rootFold = new THREE.Group();
    group.add(rootFold);

    const panel0 = new THREE.Mesh(panelGeo, panelMaterials);
    panel0.position.set(pLen / 2, pThick / 2, 0);
    panel0.castShadow = true;
    panel0.receiveShadow = true;
    rootFold.add(panel0);

    const pivot1 = new THREE.Group();
    pivot1.position.set(pLen, pThick, 0);
    rootFold.add(pivot1);

    const hinge1 = new THREE.Mesh(hingeGeo, seamMat);
    hinge1.rotation.x = Math.PI / 2;
    pivot1.add(hinge1);

    const panel1 = new THREE.Mesh(panelGeo, panelMaterials);
    panel1.position.set(pLen / 2, -pThick / 2, 0);
    panel1.castShadow = true;
    panel1.receiveShadow = true;
    pivot1.add(panel1);

    const pivot2 = new THREE.Group();
    pivot2.position.set(pLen, -pThick, 0);
    pivot1.add(pivot2);

    const hinge2 = new THREE.Mesh(hingeGeo, seamMat);
    hinge2.rotation.x = Math.PI / 2;
    pivot2.add(hinge2);

    const panel2 = new THREE.Mesh(panelGeo, panelMaterials);
    panel2.position.set(pLen / 2, pThick / 2, 0);
    panel2.castShadow = true;
    panel2.receiveShadow = true;
    pivot2.add(panel2);

    const pivot3 = new THREE.Group();
    pivot3.position.set(pLen, pThick, 0);
    pivot2.add(pivot3);

    const hinge3 = new THREE.Mesh(hingeGeo, seamMat);
    hinge3.rotation.x = Math.PI / 2;
    pivot3.add(hinge3);

    const panel3 = new THREE.Mesh(panelGeo, panelMaterials);
    panel3.position.set(pLen / 2, -pThick / 2, 0);
    panel3.castShadow = true;
    panel3.receiveShadow = true;
    pivot3.add(panel3);

    recommendedDistance = 1.98;
    update = (animProgress: number) => {
      // At resting photo state (animProgress=0), show sculptural Z-accordion folds (angle ~ 134 deg)
      const u = THREE.MathUtils.lerp(0.74, 0.0, animProgress);
      pivot1.rotation.z = u * Math.PI;
      pivot2.rotation.z = -u * Math.PI;
      pivot3.rotation.z = u * Math.PI;
      const spanX = pLen * (1 + Math.cos(u * Math.PI) * 3);
      rootFold.position.x = -spanX * 0.5;
    };
    update(0, 0);
  }

  // 3. PILATES RING
  else if (t === 'pilates-ring') {
    const ringPivot = new THREE.Group();
    const hoopGeo = trackDisposable(disposables, new THREE.TorusGeometry(0.42, 0.025, 26, 80));
    const hoopMat = trackDisposable(
      disposables,
      makeMat({ color: colorHex, roughness: 0.38, metalness: 0.04, clearcoat: 0.24 })
    );
    const hoop = new THREE.Mesh(hoopGeo, hoopMat);
    hoop.castShadow = true;
    ringPivot.add(hoop);

    const padGeo = trackDisposable(disposables, new THREE.CapsuleGeometry(0.035, 0.14, 12, 20));
    const padMat = trackDisposable(
      disposables,
      makeMat({ color: '#262529', roughness: 0.88, metalness: 0.02 })
    );

    const leftPad = new THREE.Mesh(padGeo, padMat);
    leftPad.position.set(-0.42, 0, 0);
    leftPad.castShadow = true;
    ringPivot.add(leftPad);

    const rightPad = new THREE.Mesh(padGeo, padMat);
    rightPad.position.set(0.42, 0, 0);
    rightPad.castShadow = true;
    ringPivot.add(rightPad);

    const collarGeo = trackDisposable(disposables, new THREE.BoxGeometry(0.07, 0.095, 0.072));
    const collarMat = trackDisposable(
      disposables,
      makeMat({ color: '#3B3940', roughness: 0.56, metalness: 0.18 })
    );
    const lCollar = new THREE.Mesh(collarGeo, collarMat);
    lCollar.position.set(-0.42, 0, 0);
    const rCollar = new THREE.Mesh(collarGeo, collarMat);
    rCollar.position.set(0.42, 0, 0);
    ringPivot.add(lCollar, rCollar);

    ringPivot.position.y = 0.44;
    ringPivot.rotation.x = -0.28;
    group.add(ringPivot);

    recommendedDistance = 1.75;
    update = (animProgress: number) => {
      const squeeze = Math.sin(animProgress * Math.PI) * 0.18;
      ringPivot.scale.set(1 - squeeze, 1 + squeeze * 0.72, 1);
    };
  }

  // 4. GYM BALL / MINI PILATES BALL
  else if (t === 'gym-ball') {
    const isMini = product.slug.includes('mini');
    const radius = isMini
      ? 0.36
      : product.slug.includes('75')
      ? 0.5
      : product.slug.includes('65')
      ? 0.46
      : 0.43;

    const ballTex = createBallTexture(colorHex);
    trackDisposable(disposables, ballTex.map);
    trackDisposable(disposables, ballTex.bumpMap);

    const ballGroup = new THREE.Group();
    const sphereGeo = trackDisposable(disposables, new THREE.SphereGeometry(radius, 56, 42));
    const ballMat = trackDisposable(
      disposables,
      makeMat({
        map: ballTex.map,
        bumpMap: ballTex.bumpMap,
        bumpScale: 0.005,
        roughness: 0.38,
        metalness: 0.02,
        clearcoat: 0.28,
        clearcoatRoughness: 0.36,
      })
    );
    const sphere = new THREE.Mesh(sphereGeo, ballMat);
    sphere.rotation.y = -Math.PI * 0.38;
    sphere.castShadow = true;
    sphere.receiveShadow = true;
    ballGroup.add(sphere);

    const ribMat = trackDisposable(
      disposables,
      makeMat({ color: colorHex, roughness: 0.4, clearcoat: 0.25 })
    );
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const lat = (i / 4) * (Math.PI * 0.38);
      const rRing = Math.cos(lat) * radius * 1.003;
      const yRing = Math.sin(lat) * radius;
      const ribGeo = trackDisposable(disposables, new THREE.TorusGeometry(rRing, 0.0035, 8, 56));
      const rib = new THREE.Mesh(ribGeo, ribMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = yRing;
      ballGroup.add(rib);
    }

    ballGroup.position.y = radius;
    group.add(ballGroup);

    if (!isMini) {
      const pumpGroup = new THREE.Group();
      const bodyGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.036, 0.036, 0.32, 18));
      const pumpMat = trackDisposable(
        disposables,
        makeMat({ color: '#2E2D32', roughness: 0.52, metalness: 0.08 })
      );
      const pumpBody = new THREE.Mesh(bodyGeo, pumpMat);
      pumpBody.rotation.z = Math.PI / 2;
      pumpBody.castShadow = true;
      pumpGroup.add(pumpBody);

      const handleGeo = trackDisposable(disposables, new THREE.BoxGeometry(0.025, 0.11, 0.025));
      const handle = new THREE.Mesh(handleGeo, pumpMat);
      handle.position.set(0.22, 0, 0);
      pumpGroup.add(handle);

      pumpGroup.position.set(radius * 0.85, 0.04, radius * 0.58);
      pumpGroup.rotation.y = -0.45;
      group.add(pumpGroup);
    }

    recommendedDistance = 1.92;
    update = (animProgress: number) => {
      const squash = Math.sin(animProgress * Math.PI) * 0.16;
      ballGroup.scale.set(1 + squash * 0.65, 1 - squash, 1 + squash * 0.65);
      ballGroup.position.y = radius * (1 - squash);
    };
  }

  // 5. FABRIC GLUTE BAND / MINI LOOP / FLAT / LONG / 5-BAND SET
  else if (
    t === 'fabric-glute-band' ||
    t === 'mini-loop-band' ||
    t === 'flat-band' ||
    t === 'long-band' ||
    t === 'band-set-5'
  ) {
    const bands: THREE.Mesh[] = [];

    if (t === 'fabric-glute-band') {
      const stackColors = [colorHex, '#B69DC4', '#4A494E'];
      stackColors.forEach((c, idx) => {
        const fTex = createFabricTexture(c, true);
        trackDisposable(disposables, fTex.map);
        trackDisposable(disposables, fTex.bumpMap);
        const geo = trackDisposable(
          disposables,
          new THREE.CylinderGeometry(0.32, 0.32, 0.115, 52, 1, true)
        );
        const mat = trackDisposable(
          disposables,
          makeMat({
            map: fTex.map,
            bumpMap: fTex.bumpMap,
            bumpScale: 0.013,
            roughness: 0.88,
            sheen: 0.08,
            side: THREE.DoubleSide,
          })
        );
        const band = new THREE.Mesh(geo, mat);
        band.position.y = 0.062 + idx * 0.128;
        band.scale.set(1.28, 1, 0.72);
        band.castShadow = true;
        band.receiveShadow = true;
        group.add(band);
        bands.push(band);
      });
    } else if (t === 'mini-loop-band' || t === 'band-set-5') {
      const palette = ['#DFB83C', '#D85E91', '#419B9A', '#7E4D94', '#37363A'];
      const count = t === 'band-set-5' ? 5 : 3;
      for (let idx = 0; idx < count; idx++) {
        const geo = trackDisposable(
          disposables,
          new THREE.CylinderGeometry(0.26, 0.26, 0.072, 48, 1, true)
        );
        const mat = trackDisposable(
          disposables,
          makeMat({
            color: palette[idx % palette.length],
            roughness: 0.48,
            side: THREE.DoubleSide,
          })
        );
        const loop = new THREE.Mesh(geo, mat);
        loop.position.set((idx - (count - 1) / 2) * 0.03, 0.045 + idx * 0.08, 0);
        loop.scale.set(1.35, 1, 0.65);
        loop.castShadow = true;
        group.add(loop);
        bands.push(loop);
      }

      if (t === 'band-set-5') {
        const fTex = createFabricTexture('#272629', true);
        trackDisposable(disposables, fTex.map);
        trackDisposable(disposables, fTex.bumpMap);
        const bagGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.14, 0.16, 0.32, 28));
        const bagMat = trackDisposable(
          disposables,
          makeMat({ map: fTex.map, bumpMap: fTex.bumpMap, bumpScale: 0.01, roughness: 0.86 })
        );
        const bag = new THREE.Mesh(bagGeo, bagMat);
        bag.position.set(-0.48, 0.16, 0.1);
        bag.castShadow = true;
        group.add(bag);
      }
    } else {
      const isLong = t === 'long-band';
      const geo = trackDisposable(
        disposables,
        new THREE.CylinderGeometry(0.2, 0.2, isLong ? 0.18 : 0.26, 48, 1, true)
      );
      const mat = trackDisposable(
        disposables,
        makeMat({
          color: colorHex,
          roughness: 0.48,
          side: THREE.DoubleSide,
        })
      );
      const band = new THREE.Mesh(geo, mat);
      band.position.y = isLong ? 0.095 : 0.135;
      band.scale.set(isLong ? 1.6 : 1.4, 1, 0.65);
      band.castShadow = true;
      group.add(band);
      bands.push(band);
    }

    recommendedDistance = 1.68;
    update = (animProgress: number) => {
      const stretch = Math.sin(animProgress * Math.PI) * 0.35;
      bands.forEach((b, i) => {
        const s = i === bands.length - 1 ? stretch : stretch * 0.45;
        b.scale.set(1.32 + s, 1, Math.max(0.38, 0.7 - s * 0.45));
      });
    };
  }

  // 6. RESISTANCE TUBE
  else if (t === 'resistance-tube') {
    const tubeGroup = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, 0.08, 0.22),
      new THREE.Vector3(-0.42, 0.04, -0.1),
      new THREE.Vector3(0, 0.04, -0.35),
      new THREE.Vector3(0.42, 0.04, -0.1),
      new THREE.Vector3(0.35, 0.08, 0.22),
    ]);
    const tubeGeo = trackDisposable(disposables, new THREE.TubeGeometry(curve, 64, 0.018, 16, false));
    const tubeMat = trackDisposable(
      disposables,
      makeMat({ color: colorHex, roughness: 0.5 })
    );
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.castShadow = true;
    tubeGroup.add(tubeMesh);

    const handleMat = trackDisposable(
      disposables,
      makeMat({ color: '#242326', roughness: 0.88 })
    );
    const metalMat = trackDisposable(
      disposables,
      makeMat({ color: '#D2D5DC', metalness: 0.92, roughness: 0.18 })
    );
    const handleGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.026, 0.026, 0.22, 18));
    const clipGeo = trackDisposable(disposables, new THREE.TorusGeometry(0.025, 0.006, 10, 20));

    [-1, 1].forEach((side) => {
      const h = new THREE.Mesh(handleGeo, handleMat);
      h.position.set(side * 0.36, 0.08, 0.35);
      h.rotation.z = Math.PI / 2;
      h.rotation.y = side * 0.4;
      h.castShadow = true;
      tubeGroup.add(h);

      const c = new THREE.Mesh(clipGeo, metalMat);
      c.position.set(side * 0.35, 0.08, 0.25);
      tubeGroup.add(c);
    });

    group.add(tubeGroup);
    recommendedDistance = 1.62;
    update = (animProgress: number) => {
      const pull = Math.sin(animProgress * Math.PI) * 0.22;
      tubeGroup.scale.set(1 + pull, 1, 1 - pull * 0.35);
    };
  }

  // 7. DUMBBELL PAIR (1 kg & 2 kg)
  else if (t === 'dumbbell-pair') {
    const is2kg = product.slug.includes('2-kg');
    const bellR = is2kg ? 0.115 : 0.095;
    const bellL = is2kg ? 0.11 : 0.09;

    const endLabelTex = createDumbbellLabelTexture(colorHex, is2kg ? '2 KG' : '1 KG');
    trackDisposable(disposables, endLabelTex);

    const mat = trackDisposable(
      disposables,
      makeMat({
        color: colorHex,
        roughness: 0.62,
        metalness: 0.02,
        clearcoat: 0.12,
      })
    );
    const capMat = trackDisposable(
      disposables,
      makeMat({
        map: endLabelTex,
        roughness: 0.6,
        metalness: 0.02,
      })
    );

    const bellGeo = trackDisposable(disposables, new THREE.CylinderGeometry(bellR, bellR * 0.96, bellL, 32));
    const gripGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.036, 0.036, 0.26, 24));

    [-0.18, 0.18].forEach((zOff, idx) => {
      const db = new THREE.Group();
      const grip = new THREE.Mesh(gripGeo, mat);
      grip.rotation.z = Math.PI / 2;
      grip.castShadow = true;

      const leftBell = new THREE.Mesh(bellGeo, [mat, capMat, capMat]);
      leftBell.rotation.z = Math.PI / 2;
      leftBell.position.x = -0.15;
      leftBell.castShadow = true;

      const rightBell = new THREE.Mesh(bellGeo, [mat, capMat, capMat]);
      rightBell.rotation.z = Math.PI / 2;
      rightBell.position.x = 0.15;
      rightBell.castShadow = true;

      db.add(grip, leftBell, rightBell);
      db.position.set(idx === 0 ? -0.04 : 0.04, bellR, zOff);
      db.rotation.y = idx === 0 ? 0.14 : -0.16;
      group.add(db);
    });

    recommendedDistance = 1.38;
    update = (animProgress: number) => {
      group.rotation.y = animProgress * Math.PI * 2;
    };
  }

  // 8. WRIST / ANKLE WEIGHTS
  else if (t === 'wrist-ankle-weight') {
    const tex = createFabricTexture(colorHex, true);
    trackDisposable(disposables, tex.map);
    trackDisposable(disposables, tex.bumpMap);

    const cuffMat = trackDisposable(
      disposables,
      makeMat({ map: tex.map, bumpMap: tex.bumpMap, bumpScale: 0.012, roughness: 0.84 })
    );
    const strapMat = trackDisposable(
      disposables,
      makeMat({ color: '#272629', roughness: 0.82 })
    );
    const ringMat = trackDisposable(
      disposables,
      makeMat({ color: '#D4D7DD', metalness: 0.92, roughness: 0.18 })
    );

    const segGeo = trackDisposable(disposables, new THREE.CapsuleGeometry(0.032, 0.09, 10, 16));
    const strapGeo = trackDisposable(disposables, new THREE.TorusGeometry(0.145, 0.012, 8, 32));
    const buckleGeo = trackDisposable(disposables, new THREE.BoxGeometry(0.025, 0.04, 0.01));

    [-0.19, 0.19].forEach((xOff, idx) => {
      const cuff = new THREE.Group();
      for (let s = 0; s < 10; s++) {
        const ang = (s / 10) * Math.PI * 2;
        const seg = new THREE.Mesh(segGeo, cuffMat);
        seg.position.set(Math.cos(ang) * 0.13, 0.075, Math.sin(ang) * 0.13);
        seg.castShadow = true;
        cuff.add(seg);
      }
      const strap = new THREE.Mesh(strapGeo, strapMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.y = 0.075;
      cuff.add(strap);

      const buckle = new THREE.Mesh(buckleGeo, ringMat);
      buckle.position.set(0, 0.075, 0.16);
      cuff.add(buckle);

      cuff.position.set(xOff, 0, idx === 0 ? 0.03 : -0.03);
      group.add(cuff);
    });

    recommendedDistance = 1.38;
    update = (animProgress: number) => {
      group.rotation.y = animProgress * Math.PI * 2;
    };
  }

  // 9. FOAM ROLLER
  else if (t === 'foam-roller') {
    const tex = createEvaGridTexture(colorHex);
    trackDisposable(disposables, tex.map);
    trackDisposable(disposables, tex.bumpMap);

    const rollerGroup = new THREE.Group();
    const outerGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.14, 0.14, 0.72, 48, 1, true));
    const outerMat = trackDisposable(
      disposables,
      makeMat({
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: 0.032,
        roughness: 0.74,
        side: THREE.DoubleSide,
      })
    );
    const outer = new THREE.Mesh(outerGeo, outerMat);
    outer.rotation.z = Math.PI / 2;
    outer.castShadow = true;
    rollerGroup.add(outer);

    const innerGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.095, 0.095, 0.725, 36, 1, true));
    const innerMat = trackDisposable(
      disposables,
      makeMat({ color: '#272629', roughness: 0.68, side: THREE.DoubleSide })
    );
    const inner = new THREE.Mesh(innerGeo, innerMat);
    inner.rotation.z = Math.PI / 2;
    rollerGroup.add(inner);

    const capGeo = trackDisposable(disposables, new THREE.RingGeometry(0.095, 0.14, 48));
    [-0.36, 0.36].forEach((xEnd) => {
      const cap = new THREE.Mesh(capGeo, outerMat);
      cap.position.x = xEnd;
      cap.rotation.y = xEnd > 0 ? Math.PI / 2 : -Math.PI / 2;
      rollerGroup.add(cap);
    });

    rollerGroup.position.y = 0.14;
    rollerGroup.rotation.y = 0.35;
    group.add(rollerGroup);

    recommendedDistance = 1.54;
    update = (animProgress: number) => {
      rollerGroup.rotation.x = animProgress * Math.PI * 2;
    };
  }

  // 10. MASSAGE BALL TRIO & PEANUT BALL
  else if (t === 'massage-ball-trio' || t === 'peanut-ball') {
    const noduleGeo = trackDisposable(disposables, new THREE.SphereGeometry(0.015, 10, 8));

    const addNodules = (parent: THREE.Object3D, radius: number, centerOffsetX: number, mat: THREE.Material) => {
      const count = 96;
      const inst = new THREE.InstancedMesh(noduleGeo, mat, count);
      const dummy = new THREE.Object3D();
      const phi = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2;
        const r = Math.sqrt(1 - y * y);
        const theta = phi * i;
        const dir = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
        dummy.position.copy(dir).multiplyScalar(radius).add(new THREE.Vector3(centerOffsetX, 0, 0));
        dummy.scale.set(1, 1.35, 1);
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.computeBoundingSphere();
      inst.castShadow = true;
      parent.add(inst);
    };

    const mainMat = trackDisposable(
      disposables,
      makeMat({ color: colorHex, roughness: 0.65, metalness: 0.02 })
    );

    if (t === 'peanut-ball') {
      const peanut = new THREE.Group();
      const lobeGeo = trackDisposable(disposables, new THREE.SphereGeometry(0.14, 34, 26));
      const bridgeGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.085, 0.085, 0.22, 26));

      const leftLobe = new THREE.Mesh(lobeGeo, mainMat);
      leftLobe.position.x = -0.11;
      leftLobe.castShadow = true;

      const rightLobe = new THREE.Mesh(lobeGeo, mainMat);
      rightLobe.position.x = 0.11;
      rightLobe.castShadow = true;

      const bridge = new THREE.Mesh(bridgeGeo, mainMat);
      bridge.rotation.z = Math.PI / 2;

      peanut.add(leftLobe, rightLobe, bridge);
      addNodules(peanut, 0.138, -0.11, mainMat);
      addNodules(peanut, 0.138, 0.11, mainMat);
      peanut.position.y = 0.15;
      group.add(peanut);
    } else {
      const spikyGroup = new THREE.Group();
      const b1Geo = trackDisposable(disposables, new THREE.SphereGeometry(0.12, 30, 24));
      const b1 = new THREE.Mesh(b1Geo, mainMat);
      b1.castShadow = true;
      spikyGroup.add(b1);
      addNodules(spikyGroup, 0.118, 0, mainMat);
      spikyGroup.position.set(-0.32, 0.132, 0);
      group.add(spikyGroup);

      const smoothMat = trackDisposable(
        disposables,
        makeMat({ color: '#D48DA0', roughness: 0.5 })
      );
      const b2Geo = trackDisposable(disposables, new THREE.SphereGeometry(0.1, 32, 26));
      const b2 = new THREE.Mesh(b2Geo, smoothMat);
      b2.position.set(0, 0.1, 0.08);
      b2.castShadow = true;
      group.add(b2);

      const pMat = trackDisposable(disposables, makeMat({ color: '#8A6CA0', roughness: 0.72 }));
      const pLobe = trackDisposable(disposables, new THREE.SphereGeometry(0.09, 28, 24));
      const p1 = new THREE.Mesh(pLobe, pMat);
      p1.position.set(0.24, 0.09, 0);
      const p2 = new THREE.Mesh(pLobe, pMat);
      p2.position.set(0.38, 0.09, 0);
      p1.castShadow = true;
      p2.castShadow = true;
      group.add(p1, p2);
    }

    recommendedDistance = 1.34;
    update = (animProgress: number) => {
      group.rotation.y = animProgress * Math.PI * 2;
    };
  }

  // 11. YOGA WHEEL
  else if (t === 'yoga-wheel') {
    const corkTex = createCorkMatTextures('#C69666');
    trackDisposable(disposables, corkTex.map);
    trackDisposable(disposables, corkTex.bumpMap);

    const isDarkInner = colorHex.toUpperCase() === '#A97848';
    const wheelGroup = new THREE.Group();
    const outerGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.38, 0.38, 0.28, 56, 1, true));
    const corkMat = trackDisposable(
      disposables,
      makeMat({
        map: corkTex.map,
        bumpMap: corkTex.bumpMap,
        bumpScale: 0.018,
        roughness: 0.88,
        side: THREE.DoubleSide,
      })
    );
    const outer = new THREE.Mesh(outerGeo, corkMat);
    outer.rotation.x = Math.PI / 2;
    outer.castShadow = true;
    wheelGroup.add(outer);

    const innerGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.34, 0.34, 0.282, 56, 1, true));
    const innerMat = trackDisposable(
      disposables,
      makeMat({
        color: isDarkInner ? '#262529' : '#6A4C93',
        roughness: 0.45,
        metalness: 0.05,
        side: THREE.DoubleSide,
      })
    );
    const inner = new THREE.Mesh(innerGeo, innerMat);
    inner.rotation.x = Math.PI / 2;
    wheelGroup.add(inner);

    const rimGeo = trackDisposable(disposables, new THREE.RingGeometry(0.34, 0.38, 56));
    [-0.141, 0.141].forEach((zOff) => {
      const rim = new THREE.Mesh(rimGeo, innerMat);
      rim.position.z = zOff;
      if (zOff < 0) rim.rotation.y = Math.PI;
      wheelGroup.add(rim);
    });

    wheelGroup.position.y = 0.38;
    group.add(wheelGroup);

    recommendedDistance = 1.65;
    update = (animProgress: number) => {
      wheelGroup.rotation.z = -animProgress * Math.PI * 2;
      wheelGroup.position.x = Math.sin(animProgress * Math.PI * 2) * 0.12;
    };
  }

  // 12. YOGA STRAP
  else if (t === 'yoga-strap') {
    const tex = createFabricTexture(colorHex, true);
    trackDisposable(disposables, tex.map);
    trackDisposable(disposables, tex.bumpMap);

    const strapMat = trackDisposable(
      disposables,
      makeMat({
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: 0.009,
        roughness: 0.9,
        side: THREE.DoubleSide,
      })
    );
    const coilGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.18, 0.18, 0.1, 44));
    const coil = new THREE.Mesh(coilGeo, strapMat);
    coil.position.set(0.08, 0.05, 0);
    coil.castShadow = true;
    group.add(coil);

    const tailGeo = trackDisposable(disposables, new THREE.BoxGeometry(0.34, 0.015, 0.095));
    const tail = new THREE.Mesh(tailGeo, strapMat);
    tail.position.set(-0.18, 0.01, 0.12);
    tail.rotation.y = 0.35;
    tail.castShadow = true;
    group.add(tail);

    const metalMat = trackDisposable(
      disposables,
      makeMat({ color: '#D6D9DF', metalness: 0.94, roughness: 0.16 })
    );
    const ringGeo = trackDisposable(disposables, new THREE.TorusGeometry(0.055, 0.008, 12, 28));
    [-0.01, 0.01].forEach((offset) => {
      const dRing = new THREE.Mesh(ringGeo, metalMat);
      dRing.position.set(-0.34 + offset, 0.025, 0.18);
      dRing.rotation.x = Math.PI / 2;
      dRing.castShadow = true;
      group.add(dRing);
    });

    recommendedDistance = 1.38;
    update = (animProgress: number) => {
      tail.scale.x = 1 + animProgress * 0.85;
      tail.position.x = -0.18 - animProgress * 0.14;
    };
  }

  // 13. YOGA MAT BAG
  else if (t === 'yoga-mat-bag') {
    const tex = createFabricTexture(colorHex, true);
    trackDisposable(disposables, tex.map);
    trackDisposable(disposables, tex.bumpMap);

    const bagMat = trackDisposable(
      disposables,
      makeMat({ map: tex.map, bumpMap: tex.bumpMap, bumpScale: 0.009, roughness: 0.84 })
    );
    const trimMat = trackDisposable(
      disposables,
      makeMat({ color: '#242326', roughness: 0.86 })
    );

    const bodyGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.16, 0.16, 1.05, 36));
    const body = new THREE.Mesh(bodyGeo, bagMat);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.16;
    body.castShadow = true;
    group.add(body);

    const endCapGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.164, 0.164, 0.06, 36));
    [-0.51, 0.51].forEach((xCap) => {
      const cap = new THREE.Mesh(endCapGeo, trimMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(xCap, 0.16, 0);
      group.add(cap);
    });

    const pocketGeo = trackDisposable(disposables, new THREE.BoxGeometry(0.32, 0.18, 0.06));
    const pocket = new THREE.Mesh(pocketGeo, trimMat);
    pocket.position.set(0.12, 0.16, 0.155);
    group.add(pocket);

    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.42, 0.28, 0),
      new THREE.Vector3(0, 0.44, 0.08),
      new THREE.Vector3(0.42, 0.28, 0),
    ]);
    const sGeo = trackDisposable(disposables, new THREE.TubeGeometry(strapCurve, 32, 0.016, 8, false));
    const sMesh = new THREE.Mesh(sGeo, trimMat);
    sMesh.castShadow = true;
    group.add(sMesh);

    recommendedDistance = 1.82;
    update = (animProgress: number) => {
      group.rotation.y = animProgress * Math.PI * 2;
    };
  }

  // 14. SLIDER DISC
  else if (t === 'slider-disc') {
    const topMat = trackDisposable(
      disposables,
      makeMat({ color: colorHex, roughness: 0.36, metalness: 0.04, clearcoat: 0.2 })
    );
    const foamMat = trackDisposable(
      disposables,
      makeMat({ color: '#272629', roughness: 0.9 })
    );

    const discGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.24, 0.23, 0.022, 48));
    const foamGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.225, 0.225, 0.012, 48));

    const d1 = new THREE.Group();
    const m1 = new THREE.Mesh(discGeo, topMat);
    const f1 = new THREE.Mesh(foamGeo, foamMat);
    f1.position.y = 0.014;
    m1.castShadow = true;
    d1.add(m1, f1);
    d1.position.set(-0.18, 0.015, 0.06);

    const d2 = new THREE.Group();
    const m2 = new THREE.Mesh(discGeo, topMat);
    const f2 = new THREE.Mesh(foamGeo, foamMat);
    f2.position.y = 0.014;
    m2.castShadow = true;
    d2.add(m2, f2);
    d2.position.set(0.18, 0.015, -0.06);

    group.add(d1, d2);
    recommendedDistance = 1.38;
    update = (animProgress: number) => {
      const slide = Math.sin(animProgress * Math.PI * 2) * 0.22;
      d1.position.x = -0.18 - slide;
      d2.position.x = 0.18 + slide;
    };
  }

  // 15. BALANCE PAD
  else if (t === 'balance-pad') {
    const tex = createEvaGridTexture(colorHex);
    trackDisposable(disposables, tex.map);
    trackDisposable(disposables, tex.bumpMap);

    const padMat = trackDisposable(
      disposables,
      makeMat({
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: 0.02,
        roughness: 0.88,
      })
    );

    const padGeo = trackDisposable(
      disposables,
      createRoundedMatStripGeometry(0.76, 0.62, 0.12, 28, 28, 0.05)
    );
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = 0.06;
    pad.castShadow = true;
    pad.receiveShadow = true;
    group.add(pad);

    recommendedDistance = 1.48;
    update = (animProgress: number) => {
      const press = Math.sin(animProgress * Math.PI) * 0.35;
      pad.scale.y = 1 - press;
      pad.position.y = 0.06 * (1 - press);
    };
  }

  // 16. PILATES SOCKS
  else if (t === 'pilates-socks') {
    const sockColors = [colorHex, '#232225', '#DE909E'];
    const gripDotGeo = trackDisposable(disposables, new THREE.SphereGeometry(0.0085, 8, 6));
    const gripDotMat = trackDisposable(
      disposables,
      makeMat({ color: '#FAF8F5', roughness: 0.3, clearcoat: 0.3 })
    );

    sockColors.forEach((sc, idx) => {
      const fTex = createFabricTexture(sc, false);
      trackDisposable(disposables, fTex.map);
      trackDisposable(disposables, fTex.bumpMap);

      const sockMat = trackDisposable(
        disposables,
        makeMat({
          map: fTex.map,
          bumpMap: fTex.bumpMap,
          bumpScale: 0.012,
          roughness: 0.88,
          sheen: 0.08,
        })
      );
      const strapMat = trackDisposable(
        disposables,
        makeMat({ color: sc, roughness: 0.72 })
      );

      const sock = new THREE.Group();
      const footGeo = trackDisposable(disposables, new THREE.CapsuleGeometry(0.085, 0.24, 10, 18));
      const foot = new THREE.Mesh(footGeo, sockMat);
      foot.rotation.z = Math.PI / 2;
      foot.scale.set(0.78, 1, 0.85);
      foot.position.y = 0.07;
      foot.castShadow = true;
      sock.add(foot);

      const ankleGeo = trackDisposable(disposables, new THREE.CylinderGeometry(0.072, 0.08, 0.14, 18));
      const ankle = new THREE.Mesh(ankleGeo, sockMat);
      ankle.position.set(-0.11, 0.14, 0);
      ankle.castShadow = true;
      sock.add(ankle);

      const sGeo = trackDisposable(disposables, new THREE.TorusGeometry(0.086, 0.008, 6, 20));
      const s1 = new THREE.Mesh(sGeo, strapMat);
      s1.position.set(0.01, 0.11, 0);
      s1.rotation.set(0.5, 0, 0.4);
      const s2 = new THREE.Mesh(sGeo, strapMat);
      s2.position.set(0.01, 0.11, 0);
      s2.rotation.set(-0.5, 0, 0.4);
      sock.add(s1, s2);

      for (let gx = -0.1; gx <= 0.12; gx += 0.045) {
        for (let gz = -0.036; gz <= 0.036; gz += 0.036) {
          const dot = new THREE.Mesh(gripDotGeo, gripDotMat);
          dot.position.set(gx, 0.008, gz);
          dot.scale.set(1, 0.5, 1);
          sock.add(dot);
        }
      }

      sock.position.set((idx - 1) * 0.28, 0, idx === 1 ? -0.06 : 0.06);
      sock.rotation.y = -0.35;
      if (idx === 1) sock.rotation.x = 0.45;
      group.add(sock);
    });

    recommendedDistance = 1.44;
    update = (animProgress: number) => {
      group.rotation.y = animProgress * Math.PI * 2;
    };
  }

  return {
    group,
    update,
    recommendedDistance,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
