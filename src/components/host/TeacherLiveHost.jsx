import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { createLiveRoom, advanceRoomState } from '../../services/liveRoomService';

export function TeacherLiveHost({ quiz, hostId, onExit }) {
  const [room, setRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(20);
  const [error, setError] = useState('');

  const questions = quiz?.questions_json || [];
  const currentQ = room ? questions[room.current_question_index] : null;

  // Create room on mount (supports both saved quizzes and ad-hoc Friends Rooms)
  useEffect(() => {
    if (!quiz) return;
    const effectiveQuizId = quiz.isAdHoc ? null : (quiz.id ?? null);

    createLiveRoom({
      quizId: effectiveQuizId,
      hostId: hostId ?? null,
      title: quiz.title ?? null,
      questions: quiz.questions_json ?? null,
      timePerQuestion: 20,
    })
      .then((created) => {
        setRoom(created);
        setSecondsLeft(created.time_per_question);
      })
      .catch((err) => setError(err.message));
  }, [quiz, hostId]);

  // Subscribe to players joining & answering in real time
  useEffect(() => {
    if (!room?.id) return;

    const loadPlayers = async () => {
      const { data } = await supabase
        .from('room_players')
        .select('*')
        .eq('room_id', room.id)
        .order('score', { ascending: false });
      setPlayers(data || []);
    };

    loadPlayers();

    const channel = supabase
      .channel(`host-room-${room.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_players', filter: `room_id=eq.${room.id}` },
        () => loadPlayers()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room?.id]);

  // Question countdown timer
  useEffect(() => {
    if (room?.status !== 'QUESTION' || !room?.question_started_at) return;

    const interval = setInterval(() => {
      const elapsed = (Date.now() - new Date(room.question_started_at).getTime()) / 1000;
      const remaining = Math.max(0, Math.ceil(room.time_per_question - elapsed));
      setSecondsLeft(remaining);

      if (remaining === 0) {
        clearInterval(interval);
        advanceRoomState(room.id, { status: 'LEADERBOARD' }).then(setRoom);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [room]);

  async function handleStartOrNext() {
    if (!room) return;
    const nextIndex = room.status === 'LOBBY' ? 0 : room.current_question_index + 1;

    if (nextIndex >= questions.length) {
      const finished = await advanceRoomState(room.id, { status: 'PODIUM' });
      setRoom(finished);
      return;
    }

    const updated = await advanceRoomState(room.id, {
      status: 'QUESTION',
      current_question_index: nextIndex,
      question_started_at: new Date().toISOString(),
    });
    setRoom(updated);
  }

  async function handleShowLeaderboard() {
    if (!room) return;
    const updated = await advanceRoomState(room.id, { status: 'LEADERBOARD' });
    setRoom(updated);
  }

  const answeredCount = room
    ? players.filter((p) => p.last_answered_index === room.current_question_index).length
    : 0;

  return (
    <div className="board-overlay" style={{ zIndex: 82 }}>
      <header>
        <div>
          <h1>{quiz.title} — Live Classroom</h1>
          {room && (
            <span style={{ fontSize: '1.05rem', fontWeight: 'bold' }}>
              Room PIN: <mark style={{ padding: '2px 8px', background: '#e9dc3c' }}>{room.pin}</mark> •{' '}
              {players.length} Joined
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onExit}
          style={{
            padding: '7px 14px',
            border: '1.5px solid #3b3731',
            background: '#fffdf7',
            fontFamily: 'Georgia, serif',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          End Session
        </button>
      </header>

      {error && <p style={{ color: '#9e3119', fontWeight: 'bold' }}>{error}</p>}

      {room?.status === 'LOBBY' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', padding: '16px 0' }}>
          <div style={{ fontSize: '1.1rem' }}>Students: sign in on your device and enter PIN</div>
          <div
            style={{
              fontSize: 'clamp(2.2rem, 5vw, 3.6rem)',
              fontWeight: 'bold',
              letterSpacing: '6px',
              padding: '12px 28px',
              border: '2px solid #3b3731',
              background: '#fffdf7',
            }}
          >
            {room.pin}
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
            {players.length === 0 ? (
              <span style={{ opacity: 0.7 }}>Waiting for students to join...</span>
            ) : (
              players.map((p) => (
                <span
                  key={p.id}
                  style={{
                    padding: '6px 12px',
                    border: '1.5px solid #3b3731',
                    background: 'rgba(74, 167, 166, 0.22)',
                    fontWeight: 'bold',
                  }}
                >
                  {p.player_name}
                </span>
              ))
            )}
          </div>

          <button
            type="button"
            className="launch-btn"
            disabled={questions.length === 0}
            onClick={handleStartOrNext}
          >
            Start Quiz ({questions.length} Questions)
          </button>
        </div>
      )}

      {room?.status === 'QUESTION' && currentQ && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span>
              Question {room.current_question_index + 1} of {questions.length}
            </span>
            <span>
              Time Left: {secondsLeft}s • Answered: {answeredCount}/{players.length}
            </span>
          </div>

          <h2 style={{ margin: '4px 0', fontSize: 'clamp(1.2rem, 2.4vw, 1.65rem)' }}>{currentQ.prompt}</h2>

          <div className="options-grid">
            {currentQ.options.map((opt, idx) => (
              <div
                key={idx}
                style={{
                  padding: '14px',
                  border: '1.5px solid #3b3731',
                  background: '#fffdf7',
                  fontWeight: 'bold',
                }}
              >
                {['▲', '◆', '●', '■'][idx]} {opt}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleShowLeaderboard}
            style={{
              alignSelf: 'flex-end',
              padding: '8px 16px',
              border: '1.5px solid #3b3731',
              background: '#f7f3e8',
              fontFamily: 'Georgia, serif',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Reveal Answer & Standings →
          </button>
        </div>
      )}

      {(room?.status === 'LEADERBOARD' || room?.status === 'PODIUM') && currentQ && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ padding: '10px 14px', border: '1.5px solid #3b3731', background: 'rgba(91, 122, 50, 0.22)' }}>
            <strong>Correct Answer:</strong> {currentQ.options[currentQ.answerIndex]}
            {currentQ.explanation && <div style={{ fontSize: '0.9rem', marginTop: '4px' }}>{currentQ.explanation}</div>}
          </div>

          <strong>{room.status === 'PODIUM' ? 'Final Classroom Podium' : 'Current Standings'}</strong>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {players.slice(0, 10).map((p, idx) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  border: '1.5px solid #3b3731',
                  background: idx === 0 ? 'rgba(233, 220, 60, 0.42)' : '#fffdf7',
                  fontWeight: idx < 3 ? 'bold' : 'normal',
                }}
              >
                <span>
                  #{idx + 1} {p.player_name} {p.streak >= 2 ? `(${p.streak}x streak)` : ''}
                </span>
                <span>{p.score} pts</span>
              </div>
            ))}
          </div>

          {room.status === 'LEADERBOARD' && (
            <button type="button" className="launch-btn" onClick={handleStartOrNext}>
              {room.current_question_index + 1 >= questions.length ? 'Show Final Podium' : 'Next Question →'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}