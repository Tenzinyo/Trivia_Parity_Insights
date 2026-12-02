import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export function Ocean() {
  const waterRef = useRef();

  useFrame((state) => {
    if (!waterRef.current) return;
    const t = state.clock.elapsedTime;
    waterRef.current.position.y = -0.1 + Math.sin(t*1.2) * 0.04;

  });

  return (
    <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
      <planeGeometry args={[120, 120, 32, 32]} />
      <meshStandardMaterial color="#0284c7" roughness={0.25} metalness={0.1} />
    </mesh>
  );
}