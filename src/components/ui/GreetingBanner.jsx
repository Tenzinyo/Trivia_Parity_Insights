import { useGameStore } from '../../state/useGameStore';
export function GreetingBanner() {
  const phase = useGameStore((s) => s.phase);
  const score = useGameStore((s) => s.score);

  if (phase !== 'GREETING') return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: '14px',
        left: '50%',
        transform: 'translateX(-50%)',
        backgroundColor: '#fef9c3',
        border: '3px double #854d0e',
        borderRadius: '12px',
        padding: '8px 20px',
        textAlign: 'center',
        color: '#422006',
        boxShadow: '0 6px 18px rgba(0,0,0,0.2)',
        zIndex: 15,
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      <div style={{ fontWeight: 'bold', fontSize: '1.05rem' }}>
        Ahoy, Explorer! Click any island to set sail • Score: {score}
      </div>
    </div>
  );
}