import { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../state/useGameStore';
import { GENRES } from '../../data/genres';

function createWatercolorPaperTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Warm cold-press cotton paper base
  ctx.fillStyle = '#f5f0e1';
  ctx.fillRect(0, 0, 1024, 1024);

  // Paper tooth & cotton fiber speckles
  for (let i = 0; i < 24000; i++) {
    const gx = Math.random() * 1024;
    const gy = Math.random() * 1024;
    const size = Math.random() * 2.2 + 0.5;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 253, 245, 0.28)' : 'rgba(138, 126, 104, 0.045)';
    ctx.fillRect(gx, gy, size, size);
  }

  // Translucent wet-on-wet watercolor blooms with darker dried pigment rims
  const washes = [
    { x: 240, y: 260, r: 360, inner: 'rgba(74, 167, 166, 0.16)', rim: 'rgba(61, 90, 124, 0.22)' },
    { x: 760, y: 310, r: 410, inner: 'rgba(61, 90, 124, 0.14)', rim: 'rgba(74, 167, 166, 0.20)' },
    { x: 512, y: 520, r: 450, inner: 'rgba(74, 167, 166, 0.18)', rim: 'rgba(61, 90, 124, 0.24)' },
    { x: 290, y: 780, r: 380, inner: 'rgba(91, 122, 50, 0.08)', rim: 'rgba(74, 167, 166, 0.18)' },
    { x: 750, y: 760, r: 390, inner: 'rgba(38, 72, 168, 0.10)', rim: 'rgba(61, 90, 124, 0.20)' },
  ];

  washes.forEach(({ x, y, r, inner, rim }) => {
    const grad = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.78, rim);
    grad.addColorStop(0.92, 'rgba(61, 90, 124, 0.06)');
    grad.addColorStop(1, 'rgba(245, 240, 225, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createCompassCursorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const cx = 256;
  const cy = 256;

  // Soft chartreuse-lime and aqua watercolor halo
  const glow = ctx.createRadialGradient(cx, cy, 55, cx, cy, 210);
  glow.addColorStop(0, 'rgba(190, 242, 100, 0.0)');
  glow.addColorStop(0.35, 'rgba(190, 242, 100, 0.45)');
  glow.addColorStop(0.75, 'rgba(110, 231, 183, 0.22)');
  glow.addColorStop(1, 'rgba(245, 240, 225, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  // Fine inner ink ring
  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(44, 42, 38, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Radial equalizer / compass tick spokes
  const spokes = 96;
  for (let i = 0; i < spokes; i++) {
    const angle = (i / spokes) * Math.PI * 2;
    const len = 24 + Math.sin(i * 0.7) * 18 + (i % 4 === 0 ? 16 : 0);
    const r1 = 88;
    const r2 = r1 + len;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
    ctx.strokeStyle = 'rgba(44, 42, 38, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Outer hairline arc segments
  ctx.beginPath();
  ctx.arc(cx, cy, 175, -0.35, Math.PI * 0.65);
  ctx.strokeStyle = 'rgba(44, 42, 38, 0.35)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 175, Math.PI * 0.85, Math.PI * 1.85);
  ctx.stroke();

  return new THREE.CanvasTexture(canvas);
}

function createBoatHaloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(233, 220, 60, 0.78)');
  grad.addColorStop(0.42, 'rgba(190, 242, 100, 0.42)');
  grad.addColorStop(0.75, 'rgba(74, 167, 166, 0.22)');
  grad.addColorStop(1, 'rgba(245, 240, 225, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  return new THREE.CanvasTexture(canvas);
}

export function WaterWashAndCursor() {
  const cursorRef = useRef();
  const boatGlowRef = useRef();
  const boatLightRef = useRef();
  const waterRef = useRef();

  const waterTex = useMemo(() => createWatercolorPaperTexture(), []);
  const cursorTex = useMemo(() => createCompassCursorTexture(), []);
  const boatHaloTex = useMemo(() => createBoatHaloTexture(), []);

  const waterPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05), []);
  const hitPoint = useMemo(() => new THREE.Vector3(), []);
  const { raycaster, pointer, camera } = useThree();

  const selectedGenreId = useGameStore((s) => s.selectedGenreId);
  const phase = useGameStore((s) => s.phase);

  useFrame((state, delta) => {
    if (waterRef.current) {
      waterTex.offset.x += delta * 0.004;
      waterTex.offset.y += delta * 0.003;
    }

    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(waterPlane, hitPoint) && cursorRef.current) {
      cursorRef.current.position.lerp(
        new THREE.Vector3(hitPoint.x, 0.06, hitPoint.z),
        Math.min(delta * 14, 1)
      );
      cursorRef.current.rotation.z -= delta * 0.35;

      const nearIsland = GENRES.some(
        (g) => Math.hypot(g.position[0] - hitPoint.x, g.position[2] - hitPoint.z) < 2.6
      );
      const targetScale = nearIsland ? 1.25 : 0.92;
      cursorRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, 1),
        Math.min(delta * 10, 1)
      );
    }

    const [bx, , bz] = useGameStore.getState().boatPos || [0, 0, 2];
    if (boatGlowRef.current) {
      boatGlowRef.current.position.set(bx, 0.04, bz);
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.06;
      boatGlowRef.current.scale.set(pulse, pulse, 1);
    }
    if (boatLightRef.current) {
      boatLightRef.current.position.set(bx, 2.4, bz);
      const activeGenre = GENRES.find((g) => g.id === selectedGenreId);
      boatLightRef.current.color.set(
        phase === 'SAILING' && activeGenre ? activeGenre.islandColor : '#e9dc3c'
      );
    }
  });

  return (
    <>
      <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial map={waterTex} roughness={0.95} metalness={0.0} />
      </mesh>

      <mesh ref={cursorRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 2]}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshBasicMaterial map={cursorTex} transparent depthWrite={false} />
      </mesh>

      <mesh ref={boatGlowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 2]}>
        <planeGeometry args={[4.6, 4.6]} />
        <meshBasicMaterial map={boatHaloTex} transparent depthWrite={false} />
      </mesh>

      <pointLight ref={boatLightRef} position={[0, 2.4, 2]} intensity={2.2} distance={14} decay={2} />
    </>
  );
}