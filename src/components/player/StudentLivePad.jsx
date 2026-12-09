import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { joinRoomByPin, submitStudentAnswer } from '../../services/liveRoomService';

const SWATCH_STYLES = [
  { label: '▲', bg: 'rgba(74, 167, 166, 0.30)' },
  { label: '◆', bg: 'rgba(212, 155, 59, 0.32)' },
  { label: '●', bg: 'rgba(91, 122, 50, 0.28)' },
  { label: '■', bg: 'rgba(217, 75, 43, 0.26)' },
];

export function StudentLivePad({ user, profile, onClose }) {
  const [pinInput, setPinInput] = useState('');
  const [room, setRoom] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [playerRow, setPlayerRow] = useState(null);
  const [rank, setRank] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleJoin(e) {
    e.preventDefault();
    setError('');
    try {
      const { room: joinedRoom, player } = await joinRoomByPin({
        pin: pinInput,
        userId: user.id,
        playerName: profile?.display_name || user.email.split('@')[0],
      });
      setQuiz(
        joinedRoom.quizzes || {
          title: joinedRoom.title || 'Friends Battle',
          questions_json: joinedRoom.questions_json || [],
        }
      );
      setRoom(joinedRoom);
      setPlayerRow(player);
    } catch (err) {
      setError(err.message);
    }
  }

  // Subscribe to teacher's room state updates & player rank
  useEffect(() => {
    if (!room?.id || !user?.id) return;

    const refreshRank = async () => {
      const { data } = await supabase
        .from('room_players')
        .select('id, user_id, score')
        .eq('room_id', room.id)
        .order('score', { ascending: false });

      if (data) {
        const idx = data.findIndex((row) => row.user_id === user.id);
        if (idx !== -1) setRank(idx + 1);
      }
    };

    refreshRank();

    const channel = supabase
      .channel(`student-room-${room.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'game_rooms', filter: `id=eq.${room.id}` },
        (payload) => setRoom((prev) => ({ ...prev, ...payload.new }))
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_players', filter: `room_id=eq.${room.id}` },
        () => refreshRank()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room?.id, user?.id]);

  const questions = quiz?.questions_json || room?.questions_json || [];
  const currentQ = room ? questions[room.current_question_index] : null;
  const hasAnsweredCurrent =
    room && playerRow && playerRow.last_answered_index === room.current_question_index;

  async function handleOptionClick(optIndex) {
    if (!room || !currentQ || !playerRow || hasAnsweredCurrent || submitting) return;
    setSubmitting(true);
    try {
      const updated = await submitStudentAnswer({
        playerRow,
        questionIndex: room.current_question_index,
        selectedOptionIndex: optIndex,
        correctOptionIndex: currentQ.answerIndex,
        questionStartedAt: room.question_started_at,
        timeLimitSec: room.time_per_question || 20,
      });
      setPlayerRow(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="trivia-modal" style={{ zIndex: 85 }}>
      <div className="trivia-header">
        <span>{quiz?.title || room?.title || 'Join Live Classroom Game'}</span>
        <button type="button" onClick={onClose} style={{ cursor: 'pointer' }}>
          ✕
        </button>
      </div>

      {!room ? (
        <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <label style={{ fontWeight: 'bold' }}>
            Enter 6-Digit Room PIN
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="e.g. 482910"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="sketch-input"
              style={{ fontSize: '1.4rem', textAlign: 'center', letterSpacing: '4px' }}
              required
            />
          </label>
          {error && <p style={{ color: '#9e3119', margin: 0 }}>{error}</p>}
          <button type="submit" className="launch-btn">
            Join Room
          </button>
        </form>
      ) : room.status === 'LOBBY' ? (
        <div style={{ textAlign: 'center', padding: '18px 0' }}>
          <h3>You're in, {playerRow?.player_name}!</h3>
          <p>Watch the teacher's screen — the game will start shortly.</p>
        </div>
      ) : room.status === 'QUESTION' && currentQ ? (
        <div>
          <div style={{ fontWeight: 'bold', marginBottom: '10px' }}>
            Q{room.current_question_index + 1}/{questions.length}: {currentQ.prompt}
          </div>

          {hasAnsweredCurrent ? (
            <div style={{ textAlign: 'center', padding: '20px 10px', border: '1.5px solid #3b3731', background: '#fffdf7' }}>
              <strong>Answer locked in!</strong>
              <p style={{ margin: '6px 0 0' }}>Waiting for classmates and timer...</p>
            </div>
          ) : (
            <div className="options-grid">
              {currentQ.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleOptionClick(idx)}
                  style={{ background: SWATCH_STYLES[idx]?.bg || '#fffdf7' }}
                >
                  {SWATCH_STYLES[idx]?.label} {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <h3>{room.status === 'PODIUM' ? 'Final Results' : 'Round Results'}</h3>
          <p style={{ fontSize: '1.15rem', fontWeight: 'bold' }}>
            {playerRow?.last_points_earned > 0
              ? `+${playerRow.last_points_earned} pts!`
              : '0 pts this round'}
          </p>
          <p>
            Total Score: <strong>{playerRow?.score || 0} pts</strong>
            {rank ? ` • Current Rank: #${rank}` : ''}
          </p>
        </div>
      )}
    </div>
  );
}