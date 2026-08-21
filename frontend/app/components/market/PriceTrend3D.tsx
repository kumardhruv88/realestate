'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { PricePoint } from '../../lib/types';

interface PriceTrend3DProps {
  data: PricePoint[];
  city: string;
}

export default function PriceTrend3D({ data, city }: PriceTrend3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number>(0);
  const isDragging = useRef(false);
  const lastX = useRef(0);
  const cameraAngle = useRef(Math.PI * 0.25);
  const [tooltip, setTooltip] = useState<{ label: string; price: string; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!mountRef.current || data.length === 0) return;
    const container = mountRef.current;
    const W = container.offsetWidth || 700;
    const H = 340;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 500);

    // Normalize data
    const prices = data.map(d => d.price);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);

    const barCount = data.length;
    const barWidth = 0.35;
    const barGap = 0.18;
    const totalWidth = barCount * (barWidth + barGap);

    // Bars
    const barGroup = new THREE.Group();
    const barMeshes: THREE.Mesh[] = [];

    data.forEach((point, i) => {
      const normalized = (point.price - minP) / (maxP - minP);
      const targetH = 0.3 + normalized * 3.5;

      const geo = new THREE.BoxGeometry(barWidth, 1, barWidth); // height scaled
      const isRecent = i >= barCount - 4;
      const mat = new THREE.MeshStandardMaterial({
        color: isRecent ? 0xB5481A : 0x6B4A30,
        roughness: 0.5,
        metalness: 0.2,
      });
      const bar = new THREE.Mesh(geo, mat);

      bar.position.set(i * (barWidth + barGap) - totalWidth / 2, 0, 0);
      bar.scale.y = 0.001; // starts flat for animation
      bar.userData = { targetH, idx: i, point };
      barGroup.add(bar);
      barMeshes.push(bar);
    });
    scene.add(barGroup);

    // Floor grid
    const gridHelper = new THREE.GridHelper(totalWidth + 2, barCount, 0x1A1A18, 0x1A1A18);
    (gridHelper.material as THREE.Material & { opacity: number; transparent: boolean }).opacity = 0.08;
    (gridHelper.material as THREE.Material & { transparent: boolean }).transparent = true;
    gridHelper.position.y = -1.75;
    scene.add(gridHelper);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const dirLight = new THREE.DirectionalLight(0xffeedd, 1.8);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);
    const backLight = new THREE.DirectionalLight(0x4488ff, 0.3);
    backLight.position.set(-5, 3, -5);
    scene.add(backLight);

    // Camera orbit radius
    const orbitRadius = totalWidth * 0.75;
    const cameraY = 3.5;

    // Raycaster for hover
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onMouseMove = (e: MouseEvent) => {
      if (isDragging.current) {
        const dx = e.movementX;
        cameraAngle.current -= dx * 0.01;
        return;
      }
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / W) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / H) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(barMeshes);
      if (hits.length > 0) {
        const hit = hits[0];
        const { point } = hit.object.userData;
        setTooltip({
          label: point.month,
          price: `₹${point.price.toLocaleString('en-IN')}`,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
        const hitMesh = hit.object as THREE.Mesh;
        (hitMesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x4A1A08);
        (hitMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.3;
      } else {
        setTooltip(null);
        barMeshes.forEach(m => {
          (m.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
        });
      }
    };

    const onMouseDown = () => { isDragging.current = true; };
    const onMouseUp = () => { isDragging.current = false; };
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('mouseup', onMouseUp);

    const clock = new THREE.Clock();
    let animProgress = 0;

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      animProgress = Math.min(1, animProgress + delta * 0.7);

      // Camera orbit
      camera.position.x = Math.sin(cameraAngle.current) * orbitRadius;
      camera.position.z = Math.cos(cameraAngle.current) * orbitRadius;
      camera.position.y = cameraY;
      camera.lookAt(0, 0.5, 0);

      // Staggered bar grow animation
      barMeshes.forEach((bar, i) => {
        const delay = i / barCount * 0.6;
        const progress = Math.max(0, Math.min(1, (animProgress - delay) / (1 - delay) * 2));
        const eased = 1 - Math.pow(1 - progress, 3);
        const targetH = bar.userData.targetH;
        bar.scale.y = Math.max(0.001, eased * targetH);
        bar.position.y = -1.75 + bar.scale.y / 2;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('mouseup', onMouseUp);
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, [data, city]);

  return (
    <div style={{ position: 'relative', width: '100%', cursor: 'grab' }}>
      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
        ← Drag to rotate · Hover bars for price
      </div>
      <div ref={mountRef} style={{ width: '100%', height: 340 }} />
      {tooltip && (
        <div style={{ position: 'absolute', left: tooltip.x + 12, top: tooltip.y - 40, backgroundColor: 'var(--bg-dark)', color: 'var(--white)', padding: '6px 12px', fontFamily: 'var(--font-sans)', fontSize: '0.78rem', pointerEvents: 'none', zIndex: 10 }}>
          <div style={{ opacity: 0.6, fontSize: '0.62rem', marginBottom: '2px' }}>{tooltip.label}</div>
          <div style={{ fontWeight: 700 }}>{tooltip.price}/sq.ft</div>
        </div>
      )}
    </div>
  );
}
