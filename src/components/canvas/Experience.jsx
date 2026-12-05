import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { WaterWashAndCursor } from './WaterWashAndCursor';
import { IslandGroup } from './IslandGroup';
import { BananaBoatRig } from './BananaBoatRig';
import { useGameStore } from '../../state/useGameStore';
import { GENRES } from '../../data/genres';

export function Experience() {
  const controlsRef = useRef();
  const isUserInteracting = useRef(false);
  const phase = useGameStore((s) => s.phase);
  const selectedGenreId = useGameStore((s) => s.selectedGenreId);
  const aspect = useThree((s) => s.viewport.aspect);

  // Re-enable smooth camera framing whenever phase or selected island changes
  useEffect(() => {
    isUserInteracting.current = false;
  }, [phase, selectedGenreId]);

  useFrame((state, delta) => {
    const step = Math.min(delta * 2.5, 1);

    const narrowScale = aspect < 1.3 ? 1.3 / Math.max(aspect, 0.6) : 1;
    const targetFov = aspect < 1.2 ? 58 : 50;
    if (Math.abs(state.camera.fov - targetFov) > 0.1) {
      state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, targetFov, step);
      state.camera.updateProjectionMatrix();
    }

    // Let the user freely drag, pan, and zoom once they grab the scene in IDLE/HUB mode
    if (isUserInteracting.current) {
      controlsRef.current?.update();
      return;
    }

    const targetPos = new THREE.Vector3(0, 13 * narrowScale, 21 * narrowScale);
    const lookAtTarget = new THREE.Vector3(0, 0, -0.5);

    const [bx, , bz] = useGameStore.getState().boatPos || [0, 0, 2];
    const genre = GENRES.find((g) => g.id === selectedGenreId);

    if (phase === 'SAILING' && genre) {
      targetPos.set(bx * 0.85, 7 * narrowScale, bz + 10 * narrowScale);
      lookAtTarget.set(
        THREE.MathUtils.lerp(bx, genre.position[0], 0.35),
        0.5,
        THREE.MathUtils.lerp(bz, genre.position[2], 0.35)
      );
    } else if ((phase === 'GENRE_HUB' || phase === 'PLAYING' || phase === 'SUMMARY') && genre) {
      targetPos.set(genre.position[0], genre.position[1] + 5.5, genre.position[2] + 9);
      lookAtTarget.set(genre.position[0], 0.8, genre.position[2]);
    }

    state.camera.position.lerp(targetPos, step);

    if (controlsRef.current) {
      controlsRef.current.target.lerp(lookAtTarget, step);
      controlsRef.current.update();
    }
  });

  return (
    <>
      <fog attach="fog" args={['#f5f0e1', 35, 75]} />
      <ambientLight intensity={0.85} color="#fffdf7" />
      <directionalLight
        castShadow
        position={[10, 18, 10]}
        intensity={1.1}
        color="#fff9eb"
        shadow-mapSize={[1024, 1024]}
        shadow-radius={6}
      />

      <WaterWashAndCursor />
      <IslandGroup controlsRef={controlsRef} />
      <BananaBoatRig />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableRotate={true}
        enablePan={true}
        enableZoom={true}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={4}
        maxDistance={55}
        onStart={() => {
          isUserInteracting.current = true;
        }}
      />
    </>
  );
}