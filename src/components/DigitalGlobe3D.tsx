'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useReducedMotion } from 'motion/react';
import { useSupportsHover } from './MotionPrimitives';

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createProceduralGlobeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#09150F';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(185, 246, 202, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += width / 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += height / 9) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const bands = [
      { cx: 0.22, cy: 0.34, rx: 0.1, ry: 0.14 },
      { cx: 0.28, cy: 0.64, rx: 0.065, ry: 0.16 },
      { cx: 0.51, cy: 0.3, rx: 0.09, ry: 0.11 },
      { cx: 0.53, cy: 0.56, rx: 0.08, ry: 0.16 },
      { cx: 0.7, cy: 0.36, rx: 0.14, ry: 0.15 },
      { cx: 0.81, cy: 0.7, rx: 0.06, ry: 0.08 },
    ];

    const stepX = 10;
    const stepY = 10;
    for (let px = 0; px < width; px += stepX) {
      for (let py = 0; py < height; py += stepY) {
        const u = px / width;
        const v = py / height;
        const insideRegion = bands.some((b) => {
          const dx = (u - b.cx) / b.rx;
          const dy = (v - b.cy) / b.ry;
          const n = Math.sin(u * 29 + v * 17) * 0.18 + Math.cos(u * 19 - v * 23) * 0.14;
          return dx * dx + dy * dy + n < 1;
        });

        if (insideRegion) {
          ctx.fillStyle = (px + py) % 20 === 0 ? 'rgba(185, 246, 202, 0.82)' : 'rgba(16, 185, 129, 0.58)';
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

function latLonToVector3(lat: number, lon: number, radius: number, out: THREE.Vector3): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

export const DigitalGlobe3D: React.FC<{ className?: string }> = ({ className = '' }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const supportsHover = useSupportsHover();
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      const isSoftwareGl = detectSoftwareWebGL();
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));

      const initialW = Math.max(container.clientWidth, 240);
      const initialH = Math.max(container.clientHeight, 240);
      renderer.setSize(initialW, initialH);

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, initialW / initialH, 0.1, 50);
      camera.position.set(0, 0.35, 4.35);
      camera.lookAt(0, 0, 0);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      pmremGenerator.dispose();

      const hemiLight = new THREE.HemisphereLight(0xd9f9e6, 0x09150f, 1.15);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.75);
      keyLight.position.set(4, 3.5, 4);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x10b981, 1.25);
      rimLight.position.set(-4, -2, -3);
      scene.add(rimLight);

      const globeGroup = new THREE.Group();
      scene.add(globeGroup);

      const disposables: { dispose: () => void }[] = [envTexture];

      // 1. Primary Globe Core
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const globeTexture = createProceduralGlobeTexture(maxAniso);
      const coreGeo = new THREE.SphereGeometry(1.18, 48, 48);
      const coreMat = new THREE.MeshPhysicalMaterial({
        map: globeTexture,
        roughness: 0.42,
        metalness: 0.18,
        clearcoat: 0.65,
        clearcoatRoughness: 0.28,
        emissive: new THREE.Color(0x092417),
        emissiveIntensity: 0.45,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      globeGroup.add(coreMesh);
      disposables.push(globeTexture, coreGeo, coreMat);

      // 2. Outer Geodesic Wireframe Lattice
      const latticeSource = new THREE.IcosahedronGeometry(1.26, 2);
      const latticeEdges = new THREE.EdgesGeometry(latticeSource, 1);
      const latticeMat = new THREE.LineBasicMaterial({
        color: 0xb9f6ca,
        transparent: true,
        opacity: 0.2,
      });
      const latticeMesh = new THREE.LineSegments(latticeEdges, latticeMat);
      globeGroup.add(latticeMesh);
      latticeSource.dispose();
      disposables.push(latticeEdges, latticeMat);

      // 3. Outer Orbital Rings (secondary mechanical silhouette)
      const ringGeo1 = new THREE.TorusGeometry(1.52, 0.012, 12, 96);
      const ringMat1 = new THREE.MeshStandardMaterial({
        color: 0xb9f6ca,
        roughness: 0.25,
        metalness: 0.85,
        emissive: 0x10b981,
        emissiveIntensity: 0.45,
      });
      const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      ring1.rotation.set(Math.PI * 0.34, Math.PI * 0.14, 0);
      globeGroup.add(ring1);
      disposables.push(ringGeo1, ringMat1);

      const ringGeo2 = new THREE.TorusGeometry(1.68, 0.008, 10, 96);
      const ringMat2 = new THREE.MeshStandardMaterial({
        color: 0x34d399,
        roughness: 0.52,
        metalness: 0.45,
        transparent: true,
        opacity: 0.55,
      });
      const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      ring2.rotation.set(-Math.PI * 0.28, Math.PI * 0.22, Math.PI * 0.12);
      globeGroup.add(ring2);
      disposables.push(ringGeo2, ringMat2);

      // 4. Instanced City Delivery Hubs
      const hubs: [number, number][] = [
        [31.4, 73.1], // Faisalabad HQ
        [51.5, -0.12], // London
        [40.7, -74.0], // New York
        [25.2, 55.27], // Dubai
        [1.35, 103.8], // Singapore
        [37.77, -122.4], // San Francisco
        [-33.86, 151.2], // Sydney
        [43.65, -79.38], // Toronto
        [52.52, 13.4], // Berlin
        [35.68, 139.65], // Tokyo
        [24.71, 46.67], // Riyadh
        [59.32, 18.06], // Stockholm
        [48.85, 2.35], // Paris
        [-23.55, -46.63], // Sao Paulo
        [34.05, -118.24], // Los Angeles
        [50.11, 8.68], // Frankfurt
        [22.31, 114.17], // Hong Kong
        [45.46, 9.19], // Milan
        [37.56, 126.97], // Seoul
        [39.9, 116.4], // Beijing
        [30.04, 31.23], // Cairo
        [55.75, 37.61], // Moscow
      ];

      const hubGeo = new THREE.SphereGeometry(0.028, 10, 10);
      const hubMat = new THREE.MeshStandardMaterial({
        color: 0xb9f6ca,
        emissive: 0x34d399,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        metalness: 0.1,
      });
      const hubInstances = new THREE.InstancedMesh(hubGeo, hubMat, hubs.length);
      const dummy = new THREE.Object3D();
      const tmpPos = new THREE.Vector3();

      hubs.forEach(([lat, lon], idx) => {
        latLonToVector3(lat, lon, 1.205, tmpPos);
        dummy.position.copy(tmpPos);
        dummy.scale.setScalar(idx === 0 ? 1.55 : 0.95);
        dummy.updateMatrix();
        hubInstances.setMatrixAt(idx, dummy.matrix);
      });
      hubInstances.instanceMatrix.needsUpdate = true;
      hubInstances.computeBoundingSphere();
      globeGroup.add(hubInstances);
      disposables.push(hubGeo, hubMat);

      // 5. Curved Fiber-Optic Delivery Arcs from HQ
      const arcTargets = [1, 2, 3, 4, 5, 6];
      const arcMat = new THREE.MeshStandardMaterial({
        color: 0xb9f6ca,
        emissive: 0x10b981,
        emissiveIntensity: 0.9,
        roughness: 0.3,
        metalness: 0.2,
        transparent: true,
        opacity: 0.8,
      });
      disposables.push(arcMat);

      const startVec = latLonToVector3(hubs[0][0], hubs[0][1], 1.205, new THREE.Vector3()).clone();
      const endVec = new THREE.Vector3();
      const midVec = new THREE.Vector3();

      arcTargets.forEach((targetIdx) => {
        latLonToVector3(hubs[targetIdx][0], hubs[targetIdx][1], 1.205, endVec);
        midVec.copy(startVec).add(endVec).multiplyScalar(0.5);
        const arcHeight = 1.28 + startVec.distanceTo(endVec) * 0.24;
        midVec.normalize().multiplyScalar(arcHeight);

        const curve = new THREE.QuadraticBezierCurve3(startVec.clone(), midVec.clone(), endVec.clone());
        const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.009, 6, false);
        const tubeMesh = new THREE.Mesh(tubeGeo, arcMat);
        globeGroup.add(tubeMesh);
        disposables.push(tubeGeo);
      });

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      globeGroup.rotation.x = 0.22;
      globeGroup.rotation.y = -1.1;

      const pointer = { targetX: 0, targetY: 0 };
      const onPointerMove = (e: MouseEvent) => {
        if (!supportsHover) return;
        const rect = container.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
        const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
        pointer.targetX = THREE.MathUtils.clamp(ny * 0.35, -0.35, 0.35);
        pointer.targetY = THREE.MathUtils.clamp(nx * 0.45, -0.45, 0.45);
      };
      const onPointerLeave = () => {
        pointer.targetX = 0;
        pointer.targetY = 0;
      };

      if (supportsHover && !reduced) {
        container.addEventListener('mousemove', onPointerMove, { passive: true });
        container.addEventListener('mouseleave', onPointerLeave);
      }

      let isVisible = true;
      const observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.05 }
      );
      observer.observe(container);

      const handleResize = () => {
        if (!renderer || !container) return;
        const w = Math.max(container.clientWidth, 200);
        const h = Math.max(container.clientHeight, 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      };
      window.addEventListener('resize', handleResize, { passive: true });

      let frameId = 0;
      let disposed = false;
      let lastTime = performance.now();

      const afterDraw = (cb: () => void) => {
        if (!renderer || disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        gl.flush();
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const renderSingleFrame = () => {
        if (!renderer || disposed) return;
        renderer.render(scene, camera);
      };

      if (reduced) {
        renderSingleFrame();
      } else {
        const tick = () => {
          if (disposed || !renderer) return;
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
          lastTime = now;

          if (isVisible) {
            globeGroup.rotation.y += dt * 0.24;
            globeGroup.rotation.x = THREE.MathUtils.damp(globeGroup.rotation.x, 0.22 + pointer.targetX, 4, dt);
            ring1.rotation.z += dt * 0.16;
            ring2.rotation.z -= dt * 0.11;
            renderer.render(scene, camera);
          }

          if (isSoftwareGl) {
            afterDraw(tick);
          } else {
            frameId = window.requestAnimationFrame(tick);
          }
        };

        if (isSoftwareGl) {
          renderSingleFrame();
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      }

      return () => {
        disposed = true;
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        observer.disconnect();
        window.removeEventListener('resize', handleResize);
        if (supportsHover && !reduced) {
          container.removeEventListener('mousemove', onPointerMove);
          container.removeEventListener('mouseleave', onPointerLeave);
        }
        disposables.forEach((item) => item.dispose());
        renderer?.dispose();
        container.innerHTML = '';
      };
    } catch {
      renderer?.dispose();
      setWebglFailed(true);
    }
  }, [reduced, supportsHover]);

  if (webglFailed) {
    return (
      <div
        className={`relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-[#0b1510] via-[#101B16] to-[#0d2218] border border-white/10 ${className}`}
      >
        <div className="text-center p-6">
          <div className="w-24 h-24 mx-auto rounded-full border-2 border-dashed border-[#B9F6CA]/50 flex items-center justify-center text-[#B9F6CA] font-display font-bold text-sm">
            FSD Global
          </div>
          <p className="mt-3 text-xs text-white/75">Serving clients worldwide from Faisalabad</p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className={`w-full h-full ${className}`} aria-label="Interactive 3D Digital Studio Globe" />;
};
