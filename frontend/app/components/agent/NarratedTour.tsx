'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Pause, SkipForward, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Property, TourRoom } from '../../lib/types';
import { useTourController } from './TourController';
import * as THREE from 'three';

interface NarratedTourProps {
  property: Property;
  onClose: () => void;
}

// Mini 3D room preview component
function RoomPreview3D({ room }: { room: TourRoom }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const W = 200, H = 140;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch { return; }
    renderer.setSize(W, H);
    renderer.setClearColor(0x1A1A18, 1);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, W / H, 0.1, 100);
    camera.position.set(3, 2.5, 4);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xF2EDE6, 0.5));
    const pointLight = new THREE.PointLight(0xB5481A, 2, 8);
    pointLight.position.set(1, 3, 2);
    scene.add(pointLight);

    // Room box (wire frame inside)
    const roomGeo = new THREE.BoxGeometry(4, 2.5, 3.5);
    const roomMat = new THREE.MeshStandardMaterial({ color: 0x2A2520, side: THREE.BackSide });
    scene.add(new THREE.Mesh(roomGeo, roomMat));

    // Floor
    const floorGeo = new THREE.PlaneGeometry(4, 3.5);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x3A2E20 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.25;
    scene.add(floor);

    // Furniture hint — simple box
    const furniGeo = new THREE.BoxGeometry(1.5, 0.6, 0.8);
    const furniMat = new THREE.MeshStandardMaterial({ color: 0x4A3828 });
    const furniture = new THREE.Mesh(furniGeo, furniMat);
    furniture.position.set(0, -0.95, 0);
    scene.add(furniture);

    // Area label plane
    const clock = new THREE.Clock();
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      furniture.rotation.y = Math.sin(t * 0.4) * 0.2;
      camera.position.x = 3 + Math.sin(t * 0.3) * 0.5;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameRef.current);
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, [room.room]);

  return <div ref={mountRef} style={{ width: 200, height: 140, borderRadius: 4, overflow: 'hidden', flexShrink: 0 }} />;
}

// Typewriter hook
function useTypewriter(text: string, speed = 28) {
  const [displayed, setDisplayed] = useState('');
  useEffect(() => {
    setDisplayed('');
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) clearInterval(interval);
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);
  return displayed;
}

export default function NarratedTour({ property, onClose }: NarratedTourProps) {
  const rooms: TourRoom[] = property.tourRooms ?? [];
  const controller = useTourController(rooms);
  const currentRoom = rooms[controller.currentRoom];
  const narration = useTypewriter(currentRoom?.narration_hi ?? '', 25);

  if (rooms.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 200, backgroundColor: 'var(--bg-dark)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}
    >
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.5rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.1)', flexShrink: 0 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.45)', marginBottom: '0.25rem' }}>VIRTUAL NARRATED TOUR</div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.1rem', color: 'var(--white)' }}>{property.title}</div>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.7)', width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', borderRadius: '50%' }}>
          <X size={16} />
        </button>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Image area */}
        <div style={{ position: 'relative', flex: 1, minHeight: 300, overflow: 'hidden' }}>
          <AnimatePresence mode="sync">
            <motion.img
              key={controller.currentRoom}
              src={currentRoom?.image}
              alt={currentRoom?.room}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </AnimatePresence>

          {/* Gradient overlay */}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(26,26,24,0.95) 0%, rgba(26,26,24,0.2) 40%, transparent 70%)' }} />

          {/* Room name */}
          <div style={{ position: 'absolute', bottom: '8rem', left: '2rem' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.6rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.5)', marginBottom: '0.3rem' }}>
              Room {controller.currentRoom + 1} of {rooms.length}
            </div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '2.2rem', color: 'var(--white)', lineHeight: 1.15 }}>{currentRoom?.room}</div>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)', marginTop: '0.25rem' }}>{currentRoom?.area_sqft} sq.ft</div>
          </div>

          {/* 3D preview inset */}
          <div style={{ position: 'absolute', bottom: '1.5rem', right: '2rem' }}>
            {currentRoom && <RoomPreview3D room={currentRoom} />}
          </div>
        </div>

        {/* Bottom panel */}
        <div style={{ backgroundColor: 'rgba(26,26,24,0.98)', padding: '1.5rem 2rem', flexShrink: 0 }}>
          {/* Progress bar */}
          <div style={{ position: 'relative', marginBottom: '1.25rem' }}>
            {/* Track */}
            <div style={{ height: 2, backgroundColor: 'rgba(255,255,255,0.1)', position: 'relative' }}>
              <motion.div
                animate={{ width: `${controller.progress * 100}%` }}
                style={{ position: 'absolute', left: 0, top: 0, height: '100%', backgroundColor: 'var(--text-accent)' }}
              />
            </div>
            {/* Room dot markers */}
            <div style={{ position: 'absolute', top: -5, left: 0, right: 0, display: 'flex', justifyContent: 'space-between' }}>
              {rooms.map((r, i) => (
                <button
                  key={i}
                  onClick={() => controller.setRoom(i)}
                  title={r.room}
                  style={{
                    width: 12, height: 12, borderRadius: '50%',
                    backgroundColor: i <= controller.currentRoom ? 'var(--text-accent)' : 'rgba(255,255,255,0.2)',
                    border: '2px solid var(--bg-dark)',
                    cursor: 'pointer', transition: 'background-color 0.2s',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Narration */}
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.88rem', color: 'rgba(255,255,255,0.82)', lineHeight: 1.65, minHeight: 60, marginBottom: '1.25rem' }}>
            {narration}<span style={{ opacity: 0.3, animation: 'blink 1s step-end infinite' }}>|</span>
          </p>

          {/* Controls */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <button onClick={controller.prev} disabled={controller.currentRoom === 0} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}><ChevronLeft size={20} /></button>
              <button
                onClick={controller.isPaused ? controller.play : controller.pause}
                style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: 'var(--text-accent)', border: 'none', color: 'var(--white)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                {controller.isPaused ? <Play size={16} fill="white" /> : <Pause size={16} fill="white" />}
              </button>
              <button onClick={controller.next} disabled={controller.currentRoom >= rooms.length - 1} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}><ChevronRight size={20} /></button>
            </div>

            {controller.isComplete && (
              <button
                onClick={controller.reset}
                style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--text-accent)', background: 'none', border: '1px solid var(--text-accent)', padding: '0.5rem 1.25rem', cursor: 'pointer' }}
              >
                Replay Tour
              </button>
            )}
          </div>
        </div>
      </div>

      <style>{`@keyframes blink { 50% { opacity: 0; } }`}</style>
    </motion.div>
  );
}
