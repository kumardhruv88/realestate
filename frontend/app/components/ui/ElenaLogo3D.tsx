'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ElenaLogo3DProps {
  size?: { w: number; h: number };
}

export default function ElenaLogo3D({ size = { w: 120, h: 52 } }: ElenaLogo3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(false);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const W = size.w, H = size.h;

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
    const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 100);
    camera.position.set(0, 0, 10);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);
    const fillLight = new THREE.PointLight(0xD4922A, 1.2, 15);
    fillLight.position.set(-2, -3, 3);
    scene.add(fillLight);

    // Build "N" shape using ExtrudeGeometry
    const shape = new THREE.Shape();
    // Left vertical stroke
    shape.moveTo(0, 0);
    shape.lineTo(0, 4);
    shape.lineTo(0.8, 4);
    // Diagonal down-right
    shape.lineTo(2.4, 0.8);
    shape.lineTo(2.4, 4);
    shape.lineTo(3.2, 4);
    // Right vertical stroke down
    shape.lineTo(3.2, 0);
    shape.lineTo(2.4, 0);
    // Diagonal up-left
    shape.lineTo(0.8, 3.2);
    shape.lineTo(0.8, 0);
    shape.closePath();

    const extrudeSettings = { depth: 0.6, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4 };
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.center();
    const mat = new THREE.MeshStandardMaterial({ color: 0xB5481A, metalness: 0.3, roughness: 0.4 });
    const letter = new THREE.Mesh(geo, mat);
    letter.scale.setScalar(0.5);
    scene.add(letter);

    // Intro animation state
    let introProgress = 0; // 0 â†’ 1 over 1.5s
    const introDuration = 1.5;
    const clock = new THREE.Clock();
    let introComplete = false;

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      if (!introComplete) {
        introProgress = Math.min(1, introProgress + delta / introDuration);
        // Ease out cubic
        const eased = 1 - Math.pow(1 - introProgress, 3);
        // Rise from below
        letter.position.y = -2 * (1 - eased);
        // Full 360 Y rotation during intro
        letter.rotation.y = (1 - eased) * Math.PI * 2;
        letter.material.opacity = eased;
        if (introProgress >= 1) {
          introComplete = true;
          letter.position.y = 0;
        }
      } else {
        // Continuous gentle rotation
        const targetSpeed = hoveredRef.current ? 3.14 : 0.785; // Ï€ or Ï€/4 rad/s
        letter.rotation.y += targetSpeed * delta;
      }

      renderer.render(scene, camera);
    };
    animate();

    // Hover listeners
    const onEnter = () => { hoveredRef.current = true; };
    const onLeave = () => { hoveredRef.current = false; };
    container.addEventListener('mouseenter', onEnter);
    container.addEventListener('mouseleave', onLeave);

    return () => {
      cancelAnimationFrame(frameRef.current);
      renderer.dispose();
      container.removeEventListener('mouseenter', onEnter);
      container.removeEventListener('mouseleave', onLeave);
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, [size.w, size.h]);

  return (
    <div ref={mountRef} style={{ width: size.w, height: size.h, cursor: 'default' }} aria-label="Elena logo" />
  );
}
