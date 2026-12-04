import { Canvas } from '@react-three/fiber';
import { Experience } from './components/canvas/Experience';
import { GreetingBanner } from './components/ui/GreetingBanner';
import { GenreBoardHub } from './components/ui/GenreBoardHub';
import { TriviaCard } from './components/ui/TriviaCard';
import './App.css';

export default function App() {
  return (
    <div
      style={{
        width: '100dvw',
        height: '100dvh',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#f5f0e1',
      }}
    >
      <Canvas shadows camera={{ position: [0, 14, 22], fov: 50 }}>
        <color attach="background" args={['#f5f0e1']} />
        <Experience />
      </Canvas>

      {/* 2D Sketchbook & Watercolor UI Overlays */}
      <GreetingBanner />
      <GenreBoardHub />
      <TriviaCard />
    </div>
  );
}