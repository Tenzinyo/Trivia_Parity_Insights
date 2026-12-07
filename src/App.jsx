import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Experience } from './components/canvas/Experience.jsx';
import { GreetingBanner } from './components/ui/GreetingBanner.jsx';
import { GenreBoardHub } from './components/ui/GenreBoardHub.jsx';
import { TriviaCard } from './components/ui/TriviaCard.jsx';
import { AuthModal } from './components/auth/AuthModal.jsx';
import { TeacherStudio } from './components/studio/TeacherStudio.jsx';
import { supabase } from './lib/supabase.js';
import './App.css';
import { TeacherLiveHost } from './components/host/TeacherLiveHost';
import { StudentLivePad } from './components/player/StudentLivePad';
import { useGameStore } from './state/useGameStore.js';

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showStudio, setShowStudio] = useState(false);
  const [activeLiveQuiz, setActiveLiveQuiz] = useState(null);
  const [showJoinPad, setShowJoinPad] = useState(false);

  const phase = useGameStore((s) => s.phase);
  const selectedGenreId = useGameStore((s) => s.selectedGenreId);

  const isSoloQuizActive = phase === 'PLAYING' || phase === 'SUMMARY';
  const isLiveQuizActive = Boolean(activeLiveQuiz || showJoinPad);
  const showQuizBackdrop = isSoloQuizActive || isLiveQuizActive;

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !user?.id) {
      setProfile(null);
      setShowStudio(false);
      return;
    }

    supabase
      .from('profiles')
      .select('id, email, display_name, role')
      .eq('id', user.id)
      .single()
      .then(({ data }) => setProfile(data || null));
  }, [user?.id]);

  async function handleSignOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setActiveLiveQuiz(null);
    setShowJoinPad(false);
  }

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
      {/* Unified Top Header Bar (prevents banner overlap & aligns all borders) */}
      <div
        style={{
          position: 'absolute',
          top: '14px',
          left: '16px',
          right: '16px',
          zIndex: 65,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}
      >
        <div style={{ pointerEvents: 'auto' }}>
          <GreetingBanner />
        </div>

        <div
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            flexWrap: 'wrap',
            marginLeft: 'auto',
            pointerEvents: 'auto',
          }}
        >
          {user ? (
            <>
              {profile?.role === 'teacher' && (
                <button
                  type="button"
                  onClick={() => setShowStudio(true)}
                  style={{
                    height: '36px',
                    padding: '0 14px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    boxSizing: 'border-box',
                    borderRadius: '4px',
                    border: '1.5px solid #3b3731',
                    background: '#5b7a32',
                    color: '#fcfaf2',
                    fontFamily: 'Georgia, serif',
                    fontWeight: 'bold',
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    boxShadow: '2px 3px 0px rgba(59, 55, 49, 0.25)',
                  }}
                >
                  + Teacher Studio
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowJoinPad(true)}
                style={{
                  height: '36px',
                  padding: '0 14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  boxSizing: 'border-box',
                  borderRadius: '4px',
                  border: '1.5px solid #3b3731',
                  background: '#4aa7a6',
                  color: '#fcfaf2',
                  fontFamily: 'Georgia, serif',
                  fontWeight: 'bold',
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  boxShadow: '2px 3px 0px rgba(59, 55, 49, 0.25)',
                }}
              >
                Join Live Room
              </button>

              <span
                style={{
                  height: '36px',
                  padding: '0 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  boxSizing: 'border-box',
                  borderRadius: '4px',
                  border: '1.5px solid #3b3731',
                  background: '#f7f3e8',
                  color: '#2c2a26',
                  fontFamily: 'Georgia, serif',
                  fontSize: '0.88rem',
                  boxShadow: '2px 3px 0px rgba(59, 55, 49, 0.18)',
                }}
              >
                {profile?.display_name || user.email} ({profile?.role || '...'})
              </span>

              <button
                type="button"
                onClick={handleSignOut}
                style={{
                  height: '36px',
                  padding: '0 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  boxSizing: 'border-box',
                  borderRadius: '4px',
                  border: '1.5px solid #3b3731',
                  background: '#fffdf7',
                  color: '#2c2a26',
                  fontFamily: 'Georgia, serif',
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  boxShadow: '2px 3px 0px rgba(59, 55, 49, 0.18)',
                }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuth(true)}
              style={{
                height: '36px',
                padding: '0 16px',
                display: 'inline-flex',
                alignItems: 'center',
                boxSizing: 'border-box',
                borderRadius: '4px',
                border: '1.5px solid #3b3731',
                background: '#f7f3e8',
                color: '#2c2a26',
                fontFamily: 'Georgia, serif',
                fontWeight: 'bold',
                fontSize: '0.88rem',
                cursor: 'pointer',
                boxShadow: '2px 3px 0px rgba(59, 55, 49, 0.25)',
              }}
            >
              Teacher / Student Sign In
            </button>
          )}
        </div>
      </div>

      <Canvas shadows camera={{ position: [0, 14, 22], fov: 50 }}>
        <color attach="background" args={['#f5f0e1']} />
        <Experience />
      </Canvas>

      <Canvas shadows camera={{ position: [0, 14, 22], fov: 50 }}>
        <color attach="background" args={['#f5f0e1']} />
        <Experience />
      </Canvas>

      {/* Dedicated Quiz Mode Background (hides the 3D islands & boat during quizzes) */}
      {showQuizBackdrop && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 40,
            background: isLiveQuizActive
              ? 'radial-gradient(circle at 20% 20%, #a8e2de 0%, #e4d9b7 55%, #e0c172 100%)'
              : 'radial-gradient(circle at 50% 15%, #d0e4a7 0%, #d1e294 60%, #e4d6b7 100%)',
            backgroundImage: isLiveQuizActive
              ? 'radial-gradient(#4aa7a6 0.75px, transparent 0.75px), radial-gradient(circle at 20% 20%, #e7f2f1 0%, #f5f0e1 55%, #e8dfc8 100%)'
              : 'radial-gradient(#c8b896 0.75px, transparent 0.75px), radial-gradient(circle at 50% 15%, #fffdf7 0%, #f3ead3 60%, #e4d6b7 100%)',
            backgroundSize: '22px 22px, 100% 100%',
            transition: 'opacity 0.25s ease',
          }}
        />
      )}

      <GenreBoardHub />
      <TriviaCard />

      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}

      {activeLiveQuiz && user && (
        <TeacherLiveHost
          quiz={activeLiveQuiz}
          hostId={user.id}
          onExit={() => setActiveLiveQuiz(null)}
        />
      )}

      {showJoinPad && user && (
        <StudentLivePad
          user={user}
          profile={profile}
          onClose={() => setShowJoinPad(false)}
        />
      )}

      {showStudio && profile?.role === 'teacher' && (
        <TeacherStudio
          user={user}
          profile={profile}
          onClose={() => setShowStudio(false)}
          onLaunchLiveRoom={(savedQuiz) => {
            setShowStudio(false);
            setActiveLiveQuiz(savedQuiz);
          }}
        />
      )}
    </div>
  );
}