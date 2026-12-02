import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../state/useGameStore';
import { GENRES } from '../../data/genres';

export function BananaBoatRig() {
  const boatGroupRef = useRef();
  const armRef = useRef();
  const mascotBodyRef = useRef();

  const phase = useGameStore((s) => s.phase);
  const selectedGenreId = useGameStore((s) => s.selectedGenreId);
  const mascotMood = useGameStore((s) => s.mascotMood);
  const arriveAtGenreHub = useGameStore((s) => s.arriveAtGenreHub);

  // Track sailing progress from 0.0 to 1.0
  const sailProgress = useRef(0);

  // Build a curved path whenever a new genre island is selected
  const sailCurve = useMemo(() => {
    const target = GENRES.find((g) => g.id === selectedGenreId);
    if (!target) return null;

    const start = boatGroupRef.current
      ? boatGroupRef.current.position.clone()
      : new THREE.Vector3(0, 0, 2);

    const islandCenter = new THREE.Vector3(...target.position);

    // Stop ~3.2 units before the island center so the boat docks beside the beach
    const direction = islandCenter.clone().sub(start).normalize();
    const dockPoint = islandCenter.clone().sub(direction.multiplyScalar(3.2));

    // TODO: Offset `mid` sideways (e.g., cross product or perpendicular x/z offset)
    // so the banana boat arcs gracefully instead of moving in a straight line
    const mid = start.clone().lerp(dockPoint, 0.5);
    const diff = dockPoint.clone().sub(start);
    // Offset 25% perpendicular to the path so the boat curves across the water
    mid.x += -diff.z * 0.25;
    mid.z += diff.x * 0.25;


    return new THREE.CatmullRomCurve3([start, mid, dockPoint]);
  }, [selectedGenreId]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (!boatGroupRef.current) return;

    // 1. Ambient ocean bobbing (always active)
    boatGroupRef.current.position.y = Math.sin(t * 2.5) * 0.08;
    boatGroupRef.current.rotation.z = Math.cos(t * 2.0) * 0.05;

    // 2. Greeting wave animation
    if (armRef.current) {
      if (phase === 'GREETING' || mascotMood === 'WAVING') {
        // TODO: Oscillate armRef.current.rotation.z using Math.sin(t * 6) to wave
        armRef.current.rotation.z = 0.3 + Math.sin(t * 6) * 0.2;
      } else {
        // TODO: Smoothly return armRef.current.rotation.z back to a resting angle (e.g., 0.3)
        armRef.current.rotation.z = THREE.MathUtils.lerp(armRef.current.rotation.z, 0.3, delta * 4);
      }
    }

    // 3. Sailing along the spline
    if (phase === 'SAILING' && sailCurve) {
      sailProgress.current = Math.min(sailProgress.current + delta * 0.45, 1);

      // TODO: Sample `const point = sailCurve.getPoint(sailProgress.current)`
      // and update `boatGroupRef.current.position.x` and `.z`
      const point = sailCurve.getPoint(sailProgress.current)
      boatGroupRef.current.position.x = point.x;
      boatGroupRef.current.position.z = point.z;

      // TODO: Sample `const tangent = sailCurve.getTangent(sailProgress.current)`
      // and set `boatGroupRef.current.rotation.y` using `Math.atan2(tangent.x, tangent.z)`
      // (Note: add or subtract Math.PI / 2 if your banana capsule faces sideways!)
      const tangent = sailCurve.getTangent(sailProgress.current)
      boatGroupRef.current.rotation.y = Math.atan2(tangent.x, tangent.z);

      if (sailProgress.current >= 1) {
        sailProgress.current = 0;
        arriveAtGenreHub();
      }
    }

    // 4. Mascot reaction squash-and-stretch (CHEER / OOPS)
    if (mascotBodyRef.current) {
      // TODO: If mascotMood === 'CHEER', bounce scale.y with Math.sin(t * 14);
      // otherwise lerp scale.y back to 1
      if (mascotMood === 'CHEER') {
        mascotBodyRef.current.scale.y = 1 + Math.sin(t * 14) * 0.2;
      } else {
        mascotBodyRef.current.scale.y = THREE.MathUtils.lerp(mascotBodyRef.current.scale.y, 1, delta * 4);
      }
    }
  });

  return (
    <group ref={boatGroupRef} position={[0, 0, 2]}>
      {/* Banana Boat Hull (oriented along the Z axis so rotation.y steers cleanly) */}
      <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.45, 1.8, 8, 16]} />
        <meshStandardMaterial color="#facc15" roughness={0.3} />
      </mesh>

      {/* Mascot Group */}
      <group ref={mascotBodyRef} position={[0, 0.85, 0]}>
        {/* Capsule Body */}
        <mesh>
          <capsuleGeometry args={[0.35, 0.55, 8, 16]} />
          <meshStandardMaterial color="#fde047" />
        </mesh>

        {/* Goggle Rim */}
        <mesh position={[0, 0.2, 0.33]}>
          <torusGeometry args={[0.14, 0.035, 12, 24]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
        </mesh>

        {/* Waving Arm */}
        <mesh ref={armRef} position={[0.42, 0.05, 0]}>
          <capsuleGeometry args={[0.07, 0.3, 4, 8]} />
          <meshStandardMaterial color="#fde047" />
        </mesh>
      </group>
    </group>
  );
}