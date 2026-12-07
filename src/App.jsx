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

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showStudio, setShowStudio] = useState(false);
  const [activeLiveQuiz, setActiveLiveQuiz] = useState(null);
  const [showJoinPad, setShowJoinPad] = useState(false);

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