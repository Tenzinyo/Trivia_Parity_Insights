import { Canvas } from '@react-three/fiber';
import { Experience } from './components/canvas/Experience';
import { GenreBoardHub } from './components/ui/GenreBoardHub';

export default function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <Canvas shadows camera={{ position: [0, 6, 11], fov: 50 }}>
        <Experience />
      </Canvas>

      {/* 2D Ticket-to-Ride Genre Board Overlay */}
      <GenreBoardHub />
    </div>
  );
}