'use client';
import { useEffect, useRef } from 'react';

// Configuration
const CANVAS_SIZE = 600;
const SPHERE_RADIUS = 200;
const TOTAL_NODES = 180;
const NUM_HUB_NODES = 10;
const NUM_MID_NODES = 50;
const MAX_FPS = 60;
const FRAME_MIN_TIME = (1000 / MAX_FPS) * (60 / MAX_FPS) - (1000 / MAX_FPS) * 0.5;

const HUB_LABELS = [
  "MARKET PRICES", "PROPERTY DB", "RERA DATA", "LOAN RATES", "CITY INTEL",
  "BUILDERS", "NRI GUIDE", "LOCALITIES", "LEGAL DATA", "TRENDS"
];

interface Node {
  id: number;
  type: 'hub' | 'mid' | 'peripheral';
  label?: string;
  baseX: number;
  baseY: number;
  baseZ: number;
  x: number;
  y: number;
  z: number;
  r: number; // radius offset
  pulsePhase: number; // for hub nodes
}

interface Edge {
  source: number;
  target: number;
  type: 'local' | 'long-range';
}

export default function ElenaBrain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // State refs (to avoid re-renders)
  const nodesRef = useRef<Node[]>([]);
  const edgesRef = useRef<Edge[]>([]);
  const rotationYRef = useRef(0);
  const rotationXRef = useRef(0.25);
  const isDraggingRef = useRef(false);
  const interactionModeRef = useRef<'distort' | 'rotate'>('distort');
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const grabbedNodeRef = useRef<Node | null>(null);
  const hoverNodeRef = useRef<Node | null>(null);
  const dragResumeTimerRef = useRef<number>(0);
  const lastFrameTimeRef = useRef(0);
  const requestRef = useRef<number>(0);
  
  // Mouse state in canvas coordinates
  const mouseRef = useRef({ x: 0, y: 0 });

  // Initialize nodes and edges
  useEffect(() => {
    const nodes: Node[] = [];
    const phi = Math.PI * (3 - Math.sqrt(5)); // Golden angle

    for (let i = 0; i < TOTAL_NODES; i++) {
      const y = -1 + (i / (TOTAL_NODES - 1)) * 2; // y goes from -1 to 1
      const radiusAtY = Math.sqrt(1 - y * y); // radius at y
      const theta = phi * i; // golden angle increment

      let type: 'hub' | 'mid' | 'peripheral' = 'peripheral';
      let label;
      const hubSpacing = Math.floor(TOTAL_NODES / NUM_HUB_NODES);
      if (i % hubSpacing === 0) {
        type = 'hub';
        label = HUB_LABELS[Math.floor(i / hubSpacing) % HUB_LABELS.length];
      } else if (i % 3 === 0) {
        type = 'mid';
      }

      // Random offset of Â±15% to radius
      const rOffset = 1 + (Math.random() * 0.3 - 0.15);
      const r = SPHERE_RADIUS * rOffset;

      const baseX = Math.cos(theta) * radiusAtY * r;
      const baseY = y * r;
      const baseZ = Math.sin(theta) * radiusAtY * r;

      nodes.push({
        id: i,
        type,
        label,
        baseX, baseY, baseZ,
        x: baseX, y: baseY, z: baseZ,
        r,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    // Generate edges
    const edges: Edge[] = [];
    const distThreshold = SPHERE_RADIUS * 0.38;
    const distThresholdSq = distThreshold * distThreshold;

    for (let i = 0; i < nodes.length; i++) {
      const n1 = nodes[i];
      
      // Local connections
      for (let j = i + 1; j < nodes.length; j++) {
        const n2 = nodes[j];
        const dx = n1.baseX - n2.baseX;
        const dy = n1.baseY - n2.baseY;
        const dz = n1.baseZ - n2.baseZ;
        const distSq = dx*dx + dy*dy + dz*dz;
        
        if (distSq < distThresholdSq) {
          edges.push({ source: i, target: j, type: 'local' });
        }
      }

      // Long-range connections (2-3 random distant nodes)
      const numLong = 2 + Math.floor(Math.random() * 2);
      let added = 0;
      let attempts = 0;
      while (added < numLong && attempts < 20) {
        const j = Math.floor(Math.random() * nodes.length);
        if (i !== j) {
          const n2 = nodes[j];
          const dx = n1.baseX - n2.baseX;
          const dy = n1.baseY - n2.baseY;
          const dz = n1.baseZ - n2.baseZ;
          const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
          
          if (dist > SPHERE_RADIUS * 0.4 && dist < SPHERE_RADIUS * 0.7) {
            edges.push({ source: i, target: j, type: 'long-range' });
            added++;
          }
        }
        attempts++;
      }
    }

    nodesRef.current = nodes;
    edgesRef.current = edges;
  }, []);

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = (time: number) => {
      if (time - lastFrameTimeRef.current < FRAME_MIN_TIME) {
        requestRef.current = requestAnimationFrame(render);
        return;
      }
      lastFrameTimeRef.current = time;

      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      const cx = CANVAS_SIZE / 2;
      const cy = CANVAS_SIZE / 2;

      // Handle Rotation
      let currentRotationSpeed = 0.004;
      if (isDraggingRef.current) {
        currentRotationSpeed = 0;
        dragResumeTimerRef.current = 2.0; // 2 seconds to resume
      } else if (dragResumeTimerRef.current > 0) {
        dragResumeTimerRef.current -= 1/60;
        currentRotationSpeed = 0.004 * (1 - dragResumeTimerRef.current / 2.0);
        if (currentRotationSpeed < 0) currentRotationSpeed = 0;
      }

      rotationYRef.current += currentRotationSpeed;
      const cosY = Math.cos(rotationYRef.current);
      const sinY = Math.sin(rotationYRef.current);
      const cosX = Math.cos(rotationXRef.current);
      const sinX = Math.sin(rotationXRef.current);

      // Transform nodes
      const projectedNodes: any[] = [];
      
      for (let i = 0; i < nodesRef.current.length; i++) {
        const node = nodesRef.current[i];

        // Apply spring back to base position if not grabbed
        if (grabbedNodeRef.current?.id !== node.id) {
          node.x = node.baseX + (node.x - node.baseX) * 0.94;
          node.y = node.baseY + (node.y - node.baseY) * 0.94;
          node.z = node.baseZ + (node.z - node.baseZ) * 0.94;
        }

        // Apply rotation to base position to get projected position for rendering
        // First rotate around Y axis
        const x1 = node.x * cosY - node.z * sinY;
        const z1 = node.z * cosY + node.x * sinY;
        
        // Then rotate around X axis
        const y2 = node.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + node.y * sinX;

        projectedNodes.push({
          ...node,
          px: cx + x1,
          py: cy + y2,
          pz: z2,
        });
      }

      // Find hover node (closest hub node)
      if (!isDraggingRef.current) {
        let closestNode = null;
        let minDist = 60;
        for (let i = 0; i < projectedNodes.length; i++) {
          const pn = projectedNodes[i];
          if (pn.type === 'hub') {
            const dx = pn.px - mouseRef.current.x;
            const dy = pn.py - mouseRef.current.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < minDist) {
              minDist = dist;
              closestNode = pn;
            }
          }
        }
        hoverNodeRef.current = closestNode;
      }

      // Draw Edges
      for (let i = 0; i < edgesRef.current.length; i++) {
        const edge = edgesRef.current[i];
        const n1 = projectedNodes[edge.source];
        const n2 = projectedNodes[edge.target];
        
        const avgZ = (n1.pz + n2.pz) / 2;
        // Depth-based opacity mapping
        let baseOpacity = 0;
        if (avgZ > 0) {
          baseOpacity = 0.3 + (avgZ / SPHERE_RADIUS) * (0.8 - 0.3);
        } else {
          baseOpacity = 0.1 + ((avgZ + SPHERE_RADIUS) / SPHERE_RADIUS) * (0.3 - 0.1);
        }
        if (baseOpacity < 0) baseOpacity = 0;
        if (baseOpacity > 1) baseOpacity = 1;

        let isHoveredEdge = false;
        if (hoverNodeRef.current && (edge.source === hoverNodeRef.current.id || edge.target === hoverNodeRef.current.id)) {
          isHoveredEdge = true;
        }

        ctx.lineWidth = 0.3;
        
        if (edge.type === 'long-range') {
          ctx.strokeStyle = `rgba(181, 72, 26, ${isHoveredEdge ? baseOpacity : baseOpacity * 0.4})`;
        } else if (n1.type === 'hub' || n2.type === 'hub') {
          ctx.strokeStyle = `rgba(181, 72, 26, ${isHoveredEdge ? baseOpacity * 1.5 : baseOpacity * 0.8})`;
        } else {
          ctx.strokeStyle = `rgba(107, 101, 96, ${baseOpacity * 0.6})`;
        }

        ctx.beginPath();
        ctx.moveTo(n1.px, n1.py);
        ctx.lineTo(n2.px, n2.py);
        ctx.stroke();
      }

      // Sort nodes by z for correct drawing order (back to front)
      const sortedNodes = [...projectedNodes].sort((a, b) => a.pz - b.pz);

      // Draw Nodes
      for (let i = 0; i < sortedNodes.length; i++) {
        const pn = sortedNodes[i];
        const isHovered = hoverNodeRef.current?.id === pn.id;
        
        let opacity = 0;
        if (pn.pz > 0) {
          opacity = 0.6 + (pn.pz / SPHERE_RADIUS) * 0.4;
        } else {
          opacity = 0.3 + ((pn.pz + SPHERE_RADIUS) / SPHERE_RADIUS) * 0.3;
        }

        ctx.beginPath();
        
        if (pn.type === 'hub') {
          const r = isHovered ? 4.5 : 3.5;
          ctx.arc(pn.px, pn.py, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(181, 72, 26, ${opacity})`;
          ctx.fill();

          // Pulse ring
          pn.pulsePhase += 0.03;
          const pulseR = r + 1.5 + Math.sin(pn.pulsePhase) * 2;
          const pulseOpacity = opacity * (1 - (pulseR - r) / 5) * 0.5;
          if (pulseOpacity > 0) {
            ctx.beginPath();
            ctx.arc(pn.px, pn.py, pulseR, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(181, 72, 26, ${pulseOpacity})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          // Label
          if (isHovered) {
            ctx.font = '500 9px Inter, sans-serif';
            ctx.fillStyle = '#B5481A';
            ctx.letterSpacing = '0.08em';
            ctx.fillText(pn.label.toUpperCase(), pn.px + 12, pn.py + 3);
          }

        } else if (pn.type === 'mid') {
          ctx.arc(pn.px, pn.py, 2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(107, 101, 96, ${opacity})`;
          ctx.fill();
        } else {
          ctx.arc(pn.px, pn.py, 0.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(217, 210, 200, ${opacity})`;
          ctx.fill();
        }
      }

      requestRef.current = requestAnimationFrame(render);
    };

    requestRef.current = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(requestRef.current);
    };
  }, []);

  // Event Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    
    if (interactionModeRef.current === 'rotate') {
      isDraggingRef.current = true;
      lastMousePosRef.current = { x: mx, y: my };
      e.currentTarget.setPointerCapture(e.pointerId);
      if (canvasRef.current) canvasRef.current.style.cursor = 'grabbing';
      return;
    }

    // Convert back from projected coords to 3D coords is complex, 
    // but since we want to grab by projected distance:
    const cx = CANVAS_SIZE / 2;
    const cy = CANVAS_SIZE / 2;
    const cosY = Math.cos(rotationYRef.current);
    const sinY = Math.sin(rotationYRef.current);
    const cosX = Math.cos(rotationXRef.current);
    const sinX = Math.sin(rotationXRef.current);

    let closestNode = null;
    let minDist = 40;

    for (let i = 0; i < nodesRef.current.length; i++) {
      const node = nodesRef.current[i];
      // project
      const x1 = node.x * cosY - node.z * sinY;
      const z1 = node.z * cosY + node.x * sinY;
      const y2 = node.y * cosX - z1 * sinX;
      
      const px = cx + x1;
      const py = cy + y2;
      
      const dx = px - mx;
      const dy = py - my;
      const dist = Math.sqrt(dx*dx + dy*dy);
      
      if (dist < minDist) {
        minDist = dist;
        closestNode = node;
      }
    }

    if (closestNode) {
      isDraggingRef.current = true;
      grabbedNodeRef.current = closestNode;
      mouseRef.current = { x: mx, y: my };
      e.currentTarget.setPointerCapture(e.pointerId);
      if (canvasRef.current) canvasRef.current.style.cursor = 'grabbing';
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    mouseRef.current = { x: mx, y: my };

    if (canvasRef.current && !isDraggingRef.current) {
      if (interactionModeRef.current === 'rotate') {
        canvasRef.current.style.cursor = 'grab';
      } else {
        canvasRef.current.style.cursor = hoverNodeRef.current ? 'pointer' : 'grab';
      }
    }

    if (isDraggingRef.current) {
      if (interactionModeRef.current === 'rotate') {
        const dx = mx - lastMousePosRef.current.x;
        const dy = my - lastMousePosRef.current.y;
        
        rotationYRef.current += dx * 0.01;
        rotationXRef.current -= dy * 0.01;
        
        lastMousePosRef.current = { x: mx, y: my };
        return;
      }

      if (grabbedNodeRef.current) {
        const cx = CANVAS_SIZE / 2;
        const cy = CANVAS_SIZE / 2;
        
        // Inverse projection roughly for x and y
        // Since it's a 2D mouse moving a 3D object, we assume z stays same for grabbed node
        // For a perfect accurate inverse, we need the math, but a reasonable approximation:
        
        const cosY = Math.cos(rotationYRef.current);
        const sinY = Math.sin(rotationYRef.current);
        const cosX = Math.cos(rotationXRef.current);
        const sinX = Math.sin(rotationXRef.current);

      // desired projected x, y
      // Just moving the node towards the mouse in 3D space:
      // Current projected pos:
      const x1 = grabbedNodeRef.current.x * cosY - grabbedNodeRef.current.z * sinY;
      const z1 = grabbedNodeRef.current.z * cosY + grabbedNodeRef.current.x * sinY;
      const y2 = grabbedNodeRef.current.y * cosX - z1 * sinX;
      
      const dpx = mx - (cx + x1);
      const dpy = my - (cy + y2);

      // Convert screen delta back to 3D delta roughly
      const deltaX3D = dpx * cosY; 
      const deltaY3D = dpy * cosX;
      const deltaZ3D = -dpx * sinY + dpy * sinX;

      grabbedNodeRef.current.x += deltaX3D;
      grabbedNodeRef.current.y += deltaY3D;
      grabbedNodeRef.current.z += deltaZ3D;

      // Apply spring force to other nodes
      for (let i = 0; i < nodesRef.current.length; i++) {
        const node = nodesRef.current[i];
        if (node.id !== grabbedNodeRef.current.id) {
          const dx = grabbedNodeRef.current.x - node.x;
          const dy = grabbedNodeRef.current.y - node.y;
          const dz = grabbedNodeRef.current.z - node.z;
          const distSq = dx*dx + dy*dy + dz*dz;
          
          if (distSq > 0) {
            // Force proportional to 1/distance^2
            // Scale force to look nice
            const force = 10000 / (distSq + 1000); 
            if (force > 0.01) {
              node.x += (deltaX3D * force * 0.1);
              node.y += (deltaY3D * force * 0.1);
              node.z += (deltaZ3D * force * 0.1);
            }
          }
        }
      }
    }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = false;
    grabbedNodeRef.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
    if (canvasRef.current) {
      canvasRef.current.style.cursor = interactionModeRef.current === 'rotate' ? 'grab' : (hoverNodeRef.current ? 'pointer' : 'grab');
    }
  };

  const handleDoubleClick = () => {
    interactionModeRef.current = interactionModeRef.current === 'distort' ? 'rotate' : 'distort';
    if (canvasRef.current) {
      canvasRef.current.style.cursor = interactionModeRef.current === 'rotate' ? 'grab' : 'grab';
    }
  };

  return (
    <div className="elena-brain-container" style={{ position: 'relative', width: '100%', maxWidth: '600px', margin: '0 auto', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        style={{ 
          width: '100%', 
          height: 'auto', 
          cursor: 'grab',
          touchAction: 'none',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
      />
      <style jsx>{`
        @media (max-width: 768px) {
          .elena-brain-container {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
