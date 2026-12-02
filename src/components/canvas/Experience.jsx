import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, Sky } from '@react-three/drei';
import * as THREE from 'three';
import { Ocean } from './Ocean';
import { IslandGroup } from './IslandGroup';
import { BananaBoatRig } from './BananaBoatRig';
import { useGameStore } from '../../state/useGameStore';
import { GENRES } from '../../data/genres';

export function Experience() {
  const controlsRef = useRef();
  const phase = useGameStore((s) => s.phase);
  const selectedGenreId = useGameStore((s) => s.selectedGenreId);

  useFrame((state, delta) => {
  const step = Math.min(delta * 2, 1);
  const targetPos = new THREE.Vector3(0, 6, 11);
  const lookAtTarget = new THREE.Vector3(0, 0, 0);

  if (phase === 'SAILING' || phase === 'GENRE_HUB') {
    const genre = GENRES.find((g) => g.id === selectedGenreId);
    if (genre) {
      targetPos.set(genre.position[0], genre.position[1] + 5, genre.position[2] + 8);
      lookAtTarget.set(...genre.position);
    }
  }

  state.camera.position.lerp(targetPos, step);

  if (controlsRef.current) {
    controlsRef.current.target.lerp(lookAtTarget, step);
    controlsRef.current.update();
  }
    });
}