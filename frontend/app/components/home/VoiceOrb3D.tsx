'use client';

import { useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import type { AgentState } from '../agent/VoiceWaveform';


interface VoiceOrb3DProps {
  state: AgentState;
  realtimeAmplitude?: number; // 0.0 to 1.0 from AudioContext
}

const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uAmplitude;
  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vNormal = normal;
    vPosition = position;

    vec3 displaced = position;
    float wave1 = sin(position.x * 3.0 + uTime * 1.2) * uAmplitude;
    float wave2 = sin(position.y * 2.5 + uTime * 0.9) * uAmplitude * 0.8;
    float wave3 = cos(position.z * 2.0 + uTime * 1.5) * uAmplitude * 0.5;
    displaced += normal * (wave1 + wave2 + wave3);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  uniform float uTime;
  uniform float uIntensity;

  void main() {
    // Fresnel effect
    vec3 viewDir = normalize(cameraPosition - vPosition);
    float fresnel = pow(1.0 - abs(dot(viewDir, vNormal)), 2.5);

    // Base rust color
    vec3 rustColor = vec3(0.706, 0.282, 0.102);       // #B5481A
    vec3 warmColor = vec3(0.95, 0.78, 0.60);           // warm cream

    // Center to edge gradient
    float centerDist = length(vPosition) / 1.25;
    vec3 baseColor = mix(rustColor, warmColor * 1.2, centerDist * 0.6);

    // Fresnel rim glow
    vec3 rimColor = rustColor * 1.8;
    vec3 finalColor = mix(baseColor, rimColor, fresnel * 0.7);

    // Subtle pulsing brightness
    float pulse = 0.9 + sin(uTime * 1.5) * 0.1 * uIntensity;
    finalColor *= pulse;

    gl_FragColor = vec4(finalColor, 0.95);
  }
`;

export default function VoiceOrb3D({ state, realtimeAmplitude = 0 }: VoiceOrb3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const frameRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const realtimeAmpRef = useRef(realtimeAmplitude);

  // Sync prop to ref for animation loop
  useEffect(() => {
    realtimeAmpRef.current = realtimeAmplitude;
  }, [realtimeAmplitude]);

  // Target animation params based on state
  const stateParams = useMemo(() => ({
    idle:       { amplitude: 0.06, ringSpeed: 0.3, particleSpeed: 0.004, lightIntensity: 0.8 },
    listening:  { amplitude: 0.14, ringSpeed: 0.9, particleSpeed: 0.012, lightIntensity: 2.5 },
    speaking:   { amplitude: 0.18, ringSpeed: 1.3, particleSpeed: 0.010, lightIntensity: 3.0 },
    processing: { amplitude: 0.03, ringSpeed: 0.15, particleSpeed: 0.002, lightIntensity: 0.5 },
  }), []);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const W = 360, H = 360;
    
    startTimeRef.current = performance.now();

    // Renderer
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // WebGL not supported
    }
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));  // Cap at 1.5x to reduce GPU load
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Scene + Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 5);

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dirLight = new THREE.DirectionalLight(0xffd0a0, 1.5);
    dirLight.position.set(3, 4, 3);
    scene.add(dirLight);
    const pointLight = new THREE.PointLight(0xB5481A, 2.5, 8);
    scene.add(pointLight);

    // Main orb â€” custom shader
    const uniforms = {
      uTime: { value: 0 },
      uAmplitude: { value: 0.06 },
      uIntensity: { value: 1 },
    };
    const orbGeo = new THREE.SphereGeometry(1.25, 48, 48);  // Reduced from 72 for performance
    const orbMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
    });
    const orb = new THREE.Mesh(orbGeo, orbMat);
    scene.add(orb);

    // Rings
    const ringData = [
      { radius: 1.75, tube: 0.009, speed: 0.004, axis: new THREE.Vector3(1, 0, 0) },
      { radius: 2.15, tube: 0.007, speed: 0.003, axis: new THREE.Vector3(0, 1, 0.3).normalize() },
      { radius: 2.6, tube: 0.005, speed: 0.002, axis: new THREE.Vector3(0.3, 0.5, 1).normalize() },
    ];
    const rings = ringData.map(rd => {
      const geo = new THREE.TorusGeometry(rd.radius, rd.tube, 8, 128);
      const mat = new THREE.MeshBasicMaterial({ color: 0xB5481A, transparent: true, opacity: 0.35 });
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);
      return { mesh, ...rd };
    });

    // Particles
    const PARTICLE_COUNT = 120;  // Reduced from 220 for performance
    const posArr = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 1.9 + Math.random() * 0.8;
      posArr[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      posArr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      posArr[i * 3 + 2] = r * Math.cos(phi);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const particleMat = new THREE.PointsMaterial({ color: 0xB5481A, size: 0.028, transparent: true, opacity: 0.45 });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Animation loop â€” throttled to 30fps when idle to reduce CPU/GPU load
    let currentAmplitude = 0.06;
    let currentRingSpeed = 0.3;
    let lastFrameTime = 0;

    const animate = (now: number) => {
      frameRef.current = requestAnimationFrame(animate);
      // Throttle to ~30fps when idle (every 33ms)
      const isActive = state === 'listening' || state === 'speaking';
      const frameInterval = isActive ? 16 : 33;
      if (now - lastFrameTime < frameInterval) return;
      lastFrameTime = now;
      const t = (performance.now() - startTimeRef.current) / 1000;
      const params = stateParams[state as keyof typeof stateParams] ?? stateParams.idle;
      const rAmp = realtimeAmpRef.current;

      // When realtime amplitude is active, boost the target amplitude
      const targetAmp = rAmp > 0.01 ? (params.amplitude + rAmp * 0.5) : params.amplitude;
      const targetLight = rAmp > 0.01 ? (params.lightIntensity + rAmp * 3.0) : params.lightIntensity;

      // Lerp amplitude
      currentAmplitude += (targetAmp - currentAmplitude) * 0.1;
      currentRingSpeed += (params.ringSpeed - currentRingSpeed) * 0.04;

      uniforms.uTime.value = t;
      uniforms.uAmplitude.value = currentAmplitude;
      uniforms.uIntensity.value = targetLight;

      // Point light pulse
      pointLight.intensity = targetLight * (0.85 + Math.sin(t * 2) * 0.15);

      // Orb slow idle spin
      orb.rotation.y += 0.003;

      // Rings rotate on their axes
      rings.forEach(r => {
        r.mesh.quaternion.setFromAxisAngle(r.axis, t * r.speed * currentRingSpeed * 2);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = state === 'processing' ? 0.15 : 0.3 + Math.sin(t + r.radius) * 0.1;
      });

      // Particles orbit
      particles.rotation.y += params.particleSpeed;
      particles.rotation.x += params.particleSpeed * 0.4;

      renderer.render(scene, camera);
    };
    requestAnimationFrame(animate);  // Start with rAF so `now` parameter is provided

    return () => {
      cancelAnimationFrame(frameRef.current);
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, []); // Only mount once

  // Update state params each render without re-mounting
  useEffect(() => {
    // State changes are handled inside the animation loop via closure ref
  }, [state, stateParams]);

  return (
    <div
      ref={mountRef}
      style={{ width: 360, height: 360, maxWidth: '100%', margin: '0 auto', cursor: 'default' }}
      aria-label="Elena voice orb visualization"
    />
  );
}
