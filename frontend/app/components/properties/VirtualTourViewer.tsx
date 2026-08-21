'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { X } from 'lucide-react';

interface Props {
  imageUrl: string;
  onClose: () => void;
}

export default function VirtualTourViewer({ imageUrl, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Prevent body scrolling
    document.body.style.overflow = 'hidden';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    containerRef.current.appendChild(renderer.domElement);

    const geometry = new THREE.SphereGeometry(500, 60, 40);
    geometry.scale(-1, 1, 1); // Invert sphere for interior view

    const textureLoader = new THREE.TextureLoader();
    textureLoader.load(imageUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      const material = new THREE.MeshBasicMaterial({ map: texture });
      const sphere = new THREE.Mesh(geometry, material);
      scene.add(sphere);
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = true;
    controls.enablePan = false;
    controls.rotateSpeed = -0.5; // Invert rotation

    camera.position.set(0, 0, 0.1); // Slightly offset from center
    controls.update();

    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      geometry.dispose();
      renderer.dispose();
    };
  }, [imageUrl]);

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      backgroundColor: 'rgba(26,26,24,0.98)',
    }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0, bottom: '64px' }} />

      {/* Bottom Controls Panel */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: '64px', backgroundColor: 'var(--bg-dark)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '0 32px',
        borderTop: '1px solid rgba(255,255,255,0.1)',
      }}>
        {/* Left */}
        <div style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
          color: 'var(--text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase',
        }}>
          § VIRTUAL TOUR
        </div>

        {/* Center */}
        <div style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
          color: 'var(--text-muted)', fontStyle: 'italic',
        }}>
          Drag to pan · Scroll to zoom
        </div>

        {/* Right */}
        <button
          onClick={onClose}
          style={{
            backgroundColor: 'transparent', border: 'none',
            color: 'var(--text-accent)', fontFamily: 'var(--font-sans)',
            fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em',
            display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer',
          }}
        >
          CLOSE TOUR <X size={16} />
        </button>
      </div>
    </div>
  );
}
