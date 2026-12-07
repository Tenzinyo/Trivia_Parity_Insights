import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export function AuthModal({ onClose }) {
  const [isSignUp, setIsSignUp] = useState(true);
  const [role, setRole] = useState('teacher');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!supabase) {
      setError('Supabase is not connected in this build. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    // if (!normalizedEmail.endsWith('.edu')) {
    //   setError('Please use a valid .edu school or university email address.');
    //   return;
    // }

    setLoading(true);

    try {
      if (isSignUp) {
        const redirectUrl = `${window.location.origin}${window.location.pathname}`;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              role,
              display_name: displayName.trim() || normalizedEmail.split('@')[0],
            },
          },
        });

        if (signUpError) throw signUpError;

        // Supabase returns user with empty identities if the email is already registered
        if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setError('An account with this .edu email already exists. Switch to Sign In below.');
          return;
        }

        // Email confirmation is required: keep modal open and instruct the user
        if (data?.user && !data?.session) {
          setInfoMessage(
            `Registration received! Please check ${normalizedEmail} (including spam/junk) and click the confirmation link before signing in.`
          );
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (signInError) {
          if (signInError.message?.toLowerCase().includes('email not confirmed')) {
            throw new Error(`Please confirm your registration using the link sent to ${normalizedEmail} before signing in.`);
          }
          throw signInError;
        }
      }

      onClose?.();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="trivia-modal" style={{ maxWidth: '420px', zIndex: 90 }}>
      <div className="trivia-header">
        <span>{isSignUp ? 'Create Classroom Account' : 'Sign In'}</span>
        {onClose && (
          <button type="button" onClick={onClose} style={{ cursor: 'pointer' }}>
            ✕
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {isSignUp && (
          <>
            <div className="difficulty-tickets">
              <button
                type="button"
                data-active={role === 'teacher'}
                onClick={() => setRole('teacher')}
              >
                Teacher
              </button>
              <button
                type="button"
                data-active={role === 'student'}
                onClick={() => setRole('student')}
              >
                Student Learner
              </button>
            </div>

            <input
              type="text"
              placeholder="Display Name (e.g. Ms. Uden)"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              style={{ padding: '10px', border: '1.5px solid #3b3731', background: '#fffdf7' }}
            />
          </>
        )}

        <input
          type="email"
          placeholder="University or school email (.edu)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ padding: '10px', border: '1.5px solid #3b3731', background: '#fffdf7' }}
        />

        <input
          type="password"
          placeholder="Password (min 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
          style={{ padding: '10px', border: '1.5px solid #3b3731', background: '#fffdf7' }}
        />

        {error && (
          <p style={{ color: '#9e3119', margin: 0, fontSize: '0.9rem', fontWeight: 'bold' }}>
            {error}
          </p>
        )}

        {infoMessage && (
          <div
            style={{
              padding: '10px',
              border: '1.5px solid #3b6e3c',
              background: '#eef6ea',
              color: '#1f4220',
              fontSize: '0.9rem',
              lineHeight: 1.4,
            }}
          >
            {infoMessage}
          </div>
        )}

        <button type="submit" className="launch-btn" disabled={loading}>
          <span>
            {loading
              ? 'Please wait...'
              : isSignUp
                ? `Register as ${role === 'teacher' ? 'Teacher' : 'Student'}`
                : 'Sign In'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setError('');
            setInfoMessage('');
            setIsSignUp(!isSignUp);
          }}
          style={{
            background: 'none',
            border: 'none',
            textDecoration: 'underline',
            cursor: 'pointer',
            color: '#2c2a26',
          }}
        >
          <span>{isSignUp ? 'Already have an account? Sign in' : 'Need an account? Register'}</span>
        </button>
      </form>
    </div>
  );
}