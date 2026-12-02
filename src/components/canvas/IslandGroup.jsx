import { Html } from '@react-three/drei';
import { GENRES } from '../../data/genres';
import { useGameStore } from '../../state/useGameStore';

function IslandLandmark({ type }) {
  switch (type) {
    case 'GLOBE':
      return (
        <mesh position={[0, 1.4, 0]}>
          <sphereGeometry args={[0.7, 16, 16]} />
          <meshStandardMaterial color="#38bdf8" wireframe />
        </mesh>
      );
    case 'PILLAR':
      return (
        <mesh position={[0, 1.3, 0]}>
          <cylinderGeometry args={[0.35, 0.45, 1.4, 12]} />
          <meshStandardMaterial color="#f5f5f4" />
        </mesh>
      );
    case 'STADIUM':
      return (
        <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.7, 0.22, 10, 24]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
      );
    case 'MOUNTAIN':
      return (
        <mesh position={[0, 1.45, 0]}>
          <coneGeometry args={[0.9, 1.6, 6]} />
          <meshStandardMaterial color="#e7e5e4" />
        </mesh>
      );
    case 'THEATER':
      return (
        <mesh position={[0, 1.4, 0]}>
          <torusKnotGeometry args={[0.45, 0.14, 48, 8]} />
          <meshStandardMaterial color="#f29261" />
        </mesh>
      );
    case 'LABORATORY':
      return (
        <mesh position={[0, 1.4, 0]}>
          <octahedronGeometry args={[0.7, 0]} />
          <meshStandardMaterial color="#421de7" />
        </mesh>
      );
    case 'MUSEUM':
      return (
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[1.1, 0.9, 1.1]} />
          <meshStandardMaterial color="#d9ef4d" />
        </mesh>
      );
    default:
      return null;
  }
}

export function IslandGroup() {
  const sailToGenre = useGameStore((s) => s.sailToGenre);
  const phase = useGameStore((s) => s.phase);

  return (
    <group>
      {GENRES.map((genre) => (
        <group
          key={genre.id}
          position={genre.position}
          onClick={(e) => {
            e.stopPropagation();
            if (phase === 'GREETING') {
              sailToGenre(genre.id);
            }
          }}
        >
          {/* Sandy Base */}
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[2.2, 2.6, 0.5, 24]} />
            <meshStandardMaterial color="#fde68a" />
          </mesh>

          {/* Genre Terrain Top */}
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[1.8, 2.1, 0.3, 24]} />
            <meshStandardMaterial color={genre.islandColor} />
          </mesh>

          <IslandLandmark type={genre.landmarkType} />

          {/* Floating Island Nameplate (kept below UI overlays via zIndexRange) */}
          {phase === 'GREETING' && (
            <Html position={[0, 2.5, 0]} center distanceFactor={14} zIndexRange={[1, 10]}>
              <button
                onClick={() => sailToGenre(genre.id)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  border: `2px solid ${genre.boardTheme.border}`,
                  background: genre.boardTheme.bg,
                  color: genre.boardTheme.accent,
                  fontWeight: 'bold',
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 3px 8px rgba(0,0,0,0.2)',
                }}
              >
                {genre.label || genre.title || 'World Geography'}
              </button>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}