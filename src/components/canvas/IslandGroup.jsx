import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { GENRES } from '../../data/genres';
import { useGameStore } from '../../state/useGameStore';

function IslandLandmark({ type }) {
  switch (type) {
    case 'GLOBE':
      return (
        <mesh position={[0, 1.4, 0]} castShadow>
          <sphereGeometry args={[0.7, 16, 16]} />
          <meshStandardMaterial color="#4aa7a6" wireframe />
        </mesh>
      );
    case 'PILLAR':
      return (
        <mesh position={[0, 1.3, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.45, 1.4, 12]} />
          <meshStandardMaterial color="#f5f0e1" roughness={0.85} />
        </mesh>
      );
    case 'STADIUM':
      return (
        <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.7, 0.22, 10, 24]} />
          <meshStandardMaterial color="#e8e2d0" roughness={0.85} />
        </mesh>
      );
    case 'MOUNTAIN':
      return (
        <mesh position={[0, 1.45, 0]} castShadow>
          <coneGeometry args={[0.9, 1.6, 6]} />
          <meshStandardMaterial color="#e6dfd1" roughness={0.9} />
        </mesh>
      );
    case 'THEATER':
      return (
        <mesh position={[0, 1.4, 0]} castShadow>
          <torusKnotGeometry args={[0.45, 0.14, 48, 8]} />
          <meshStandardMaterial color="#d98a7c" roughness={0.8} />
        </mesh>
      );
    case 'LABORATORY':
      return (
        <mesh position={[0, 1.4, 0]} castShadow>
          <octahedronGeometry args={[0.7, 0]} />
          <meshStandardMaterial color="#3d5a7c" roughness={0.75} />
        </mesh>
      );
    case 'MUSEUM':
      return (
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[1.1, 0.9, 1.1]} />
          <meshStandardMaterial color="#e9dc3c" roughness={0.8} />
        </mesh>
      );
    default:
      return null;
  }
}

function InteractiveIsland({ genre, idx, phase, sailToGenre, controlsRef }) {
  const islandRef = useRef();
  const isDragging = useRef(false);
  const didDrag = useRef(false);
  const lastX = useRef(0);
  const [hovered, setHovered] = useState(false);

  // Gentle idle spin on hover when not actively dragging
  useFrame((_, delta) => {
    if (hovered && !isDragging.current && islandRef.current) {
      islandRef.current.rotation.y += delta * 0.6;
    }
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? 'grab' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  const handlePointerDown = (e) => {
    e.stopPropagation();
    isDragging.current = true;
    didDrag.current = false;
    lastX.current = e.clientX;
    document.body.style.cursor = 'grabbing';
    if (controlsRef?.current) {
      controlsRef.current.enabled = false;
    }
  };

  const handlePointerMove = (e) => {
    if (!isDragging.current || !islandRef.current) return;
    e.stopPropagation();
    const deltaX = e.clientX - lastX.current;
    if (Math.abs(deltaX) > 2) {
      didDrag.current = true;
    }
    lastX.current = e.clientX;
    islandRef.current.rotation.y += deltaX * 0.018;
  };

  const handlePointerUp = (e) => {
    if (!isDragging.current) return;
    e.stopPropagation();
    isDragging.current = false;
    document.body.style.cursor = hovered ? 'grab' : 'auto';
    if (controlsRef?.current) {
      controlsRef.current.enabled = true;
    }
  };

  return (
    <group position={genre.position}>
      {/* Rotatable Island Mesh + Landmark */}
      <group
        ref={islandRef}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          if (isDragging.current) {
            isDragging.current = false;
            if (controlsRef?.current) controlsRef.current.enabled = true;
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={(e) => {
          e.stopPropagation();
          // Only sail if the user clicked rather than dragged to rotate
          if (!didDrag.current && phase === 'GREETING') {
            sailToGenre(genre.id);
          }
        }}
      >
        {/* Warm Paper-Sand Base */}
        <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[2.2, 2.6, 0.5, 24]} />
          <meshStandardMaterial color="#eadcb9" roughness={0.95} />
        </mesh>

        {/* Watercolor Pigment Terrain Top */}
        <mesh position={[0, 0.55, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[1.8, 2.1, 0.3, 24]} />
          <meshStandardMaterial color={genre.islandColor} roughness={0.9} />
        </mesh>

        <IslandLandmark type={genre.landmarkType} />
      </group>

      {/* Non-rotating floating nameplate above the island */}
      {phase === 'GREETING' && (
        <Html
          key={`label-${genre.id}-${idx}`}
          position={[0, 1.95, 0]}
          center
          zIndexRange={[50, 10]}
          style={{ pointerEvents: 'auto' }}
        >
          <button
            type="button"
            onClick={() => sailToGenre(genre.id)}
            style={{
              padding: '5px 13px',
              borderRadius: '3px',
              border: '1.5px solid #3b3731',
              outline: '1px solid rgba(59, 55, 49, 0.45)',
              outlineOffset: '2px',
              background: `radial-gradient(circle at 30% 35%, rgba(255,255,255,0.45), ${genre.boardTheme?.wash || '#4aa7a6'} 85%), #f7f3e8`,
              color: '#2c2a26',
              fontFamily: "'Georgia', serif",
              fontWeight: 'bold',
              fontSize: '0.84rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: '2px 3px 0px rgba(59, 55, 49, 0.22)',
            }}
          >
            {genre.label || 'World Geography'}
          </button>
        </Html>
      )}
    </group>
  );
}

export function IslandGroup({ controlsRef }) {
  const sailToGenre = useGameStore((s) => s.sailToGenre);
  const phase = useGameStore((s) => s.phase);
  const groupRef = useRef();
  const [matricesReady, setMatricesReady] = useState(false);

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.updateMatrixWorld(true);
      setMatricesReady(true);
    }
  }, []);

  return (
    <group ref={groupRef}>
      {matricesReady &&
        GENRES.map((genre, idx) => (
          <InteractiveIsland
            key={genre.id}
            genre={genre}
            idx={idx}
            phase={phase}
            sailToGenre={sailToGenre}
            controlsRef={controlsRef}
          />
        ))}
    </group>
  );
}