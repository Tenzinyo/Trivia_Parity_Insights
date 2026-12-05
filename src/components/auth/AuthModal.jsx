import { useState } from 'react';
import { supabase } from '../../lib/supabase';

export function AuthModal({ onClose }) {
  const [isSignUp, setIsSignUp] = useState(true);
  const [role, setRole] = useState('teacher');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const normalizeEmail = email.trim().toLowerCase();

  if (!normalizeEmail.endsWith('.edu')) {
    setError('Please use a valid .edu email address.');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSignUp) {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              role,
              display_name: displayName.trim() || email.split('@')[0],
            },
          },
        });
        if (signUpError) throw signUpError;
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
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
          placeholder="School or personal email"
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

        {error && <p style={{ color: '#9e3119', margin: 0, fontSize: '0.9rem' }}>{error}</p>}

        <button type="submit" className="launch-btn" disabled={loading}>
          {loading
            ? 'Please wait...'
            : isSignUp
              ? `Register as ${role === 'teacher' ? 'Teacher' : 'Student'}`
              : 'Sign In'}
        </button>

        <button
          type="button"
          onClick={() => setIsSignUp(!isSignUp)}
          style={{
            background: 'none',
            border: 'none',
            textDecoration: 'underline',
            cursor: 'pointer',
            color: '#2c2a26',
          }}
        >
          {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Register'}
        </button>
      </form>
    </div>
  );
}