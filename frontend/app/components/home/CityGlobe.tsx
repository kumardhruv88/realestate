'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';

interface CityMarker {
  name: string;
  lat: number;
  lng: number;
  state: string;
  avgPSF: number;
  count: number;
}

const CITIES: CityMarker[] = [
  { name: 'Delhi NCR', lat: 28.6, lng: 77.2, state: 'Delhi', avgPSF: 7800, count: 2840 },
  { name: 'Mumbai', lat: 19.07, lng: 72.87, state: 'Maharashtra', avgPSF: 18200, count: 4200 },
  { name: 'Bangalore', lat: 12.97, lng: 77.59, state: 'Karnataka', avgPSF: 9800, count: 3100 },
  { name: 'Pune', lat: 18.52, lng: 73.85, state: 'Maharashtra', avgPSF: 7200, count: 1850 },
  { name: 'Hyderabad', lat: 17.38, lng: 78.47, state: 'Telangana', avgPSF: 6200, count: 2100 },
  { name: 'Chennai', lat: 13.08, lng: 80.27, state: 'Tamil Nadu', avgPSF: 6800, count: 1420 },
  { name: 'Kolkata', lat: 22.57, lng: 88.36, state: 'West Bengal', avgPSF: 5600, count: 980 },
  { name: 'Ahmedabad', lat: 23.02, lng: 72.57, state: 'Gujarat', avgPSF: 5200, count: 820 },
];

// India map approximate bounds: lat 8–37, lng 68–97
function geoToXY(lat: number, lng: number, w: number, h: number) {
  const x = ((lng - 68) / (97 - 68)) * w;
  const y = h - ((lat - 8) / (37 - 8)) * h;
  return { x, y };
}

export default function CityGlobe() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedCity, setSelectedCity] = useState<CityMarker | null>(null);
  const [selectedPos, setSelectedPos] = useState({ x: 0, y: 0 });
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const W = container.offsetWidth || 900;
    const H = 480;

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
    const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 1000);
    camera.position.set(0, 0, 5.5);

    // Ambient and directional light
    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dirLight = new THREE.DirectionalLight(0xffeedd, 1.2);
    dirLight.position.set(4, 5, 4);
    scene.add(dirLight);

    // India map plane — linen colored
    const planeGeo = new THREE.PlaneGeometry(8, 4.5);
    const planeMat = new THREE.MeshStandardMaterial({ color: 0xF2EDE6, transparent: true, opacity: 0.12, side: THREE.DoubleSide });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.rotation.x = -Math.PI * 0.1;
    scene.add(plane);

    // Grid overlay
    const gridHelper = new THREE.GridHelper(8, 16, 0xB5481A, 0x1A1A18);
    (gridHelper.material as THREE.Material & { opacity: number; transparent: boolean }).opacity = 0.05;
    (gridHelper.material as THREE.Material & { transparent: boolean }).transparent = true;
    gridHelper.rotation.x = Math.PI / 2 - 0.1;
    gridHelper.position.z = -0.05;
    scene.add(gridHelper);

    // City markers
    const markerGroup = new THREE.Group();
    const markerMeshes: Array<{ mesh: THREE.Mesh; city: CityMarker; screenPos: { x: number; y: number } }> = [];

    CITIES.forEach(city => {
      const { x: mx, y: my } = geoToXY(city.lat, city.lng, 8, 4.5);
      const posX = mx - 4;
      const posY = my - 2.25;

      // Pulsing dot
      const geo = new THREE.SphereGeometry(0.08, 16, 16);
      const mat = new THREE.MeshStandardMaterial({ color: 0xB5481A, emissive: 0xB5481A, emissiveIntensity: 0.4 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(posX, posY, 0.05);
      markerGroup.add(mesh);

      // Radar ring
      const ringGeo = new THREE.RingGeometry(0.12, 0.16, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xB5481A, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(posX, posY, 0.04);
      markerGroup.add(ring);

      markerMeshes.push({ mesh, city, screenPos: { x: 0, y: 0 } });
    });

    scene.add(markerGroup);
    markerGroup.rotation.x = -Math.PI * 0.1;

    // Raycaster for clicks
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / W) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / H) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(markerMeshes.map(m => m.mesh));
      if (hits.length > 0) {
        const hit = hits[0];
        const found = markerMeshes.find(m => m.mesh === hit.object);
        if (found) {
          setSelectedCity(found.city);
          setSelectedPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        }
      } else {
        setSelectedCity(null);
      }
    };
    renderer.domElement.addEventListener('click', onClick);

    const clock = new THREE.Clock();

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Gentle group float
      markerGroup.position.y = Math.sin(t * 0.4) * 0.04;

      // Pulsing markers
      markerMeshes.forEach(({ mesh }, i) => {
        const scale = 1 + 0.3 * Math.sin(t * 1.5 + i * 0.8);
        mesh.scale.setScalar(scale);
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div style={{ position: 'relative', width: '100%', height: 480 }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* City info card */}
      {selectedCity && (
        <div
          style={{
            position: 'absolute',
            left: Math.min(selectedPos.x + 16, window.innerWidth - 220),
            top: Math.max(selectedPos.y - 80, 10),
            width: 200,
            backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--border)',
            padding: '1rem',
            zIndex: 10,
          }}
        >
          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-accent)', marginBottom: '0.25rem' }}>◆ {selectedCity.state}</div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>{selectedCity.name}</div>
          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <div>₹{selectedCity.avgPSF.toLocaleString('en-IN')}/sq.ft avg.</div>
            <div>{selectedCity.count.toLocaleString('en-IN')} listings</div>
          </div>
        </div>
      )}
    </div>
  );
}
