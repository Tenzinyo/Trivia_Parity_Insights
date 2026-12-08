import { useEffect, useState } from 'react';
import { fetchTeacherQuizzes } from '../../services/quizAPI.js';
import { GENRES } from '../../data/genres.js';
import { QUESTIONS } from '../../data/questions.js';

export function FriendsRoomModal({ user, onClose, onLaunchRoom }) {
  const [sourceTab, setSourceTab] = useState('islands'); // 'islands' | 'saved'
  const [selectedGenreId, setSelectedGenreId] = useState(GENRES?.[0]?.id || 'geography');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(8);
  const [savedDecks, setSavedDecks] = useState([]);
  const [selectedDeckId, setSelectedDeckId] = useState('');

  useEffect(() => {
    if (!user?.id) return;
    fetchTeacherQuizzes(user.id)
      .then((decks) => {
        setSavedDecks(decks || []);
        if (decks?.length) setSelectedDeckId(decks[0].id);
      })
      .catch(() => {});
  }, [user?.id]);

  function handleStartBattle() {
    if (sourceTab === 'saved') {
      const chosen = savedDecks.find((d) => d.id === selectedDeckId);
      if (!chosen) return;
      onLaunchRoom(chosen);
      return;
    }

    const genre = GENRES.find((g) => g.id === selectedGenreId) || GENRES[0];

    const genreQuestions = QUESTIONS.filter((q) => q.genreId === genre.id);
    const exactDifficulty = genreQuestions.filter((q) => q.difficulty === difficulty);
    const pool = exactDifficulty.length >= questionCount ? exactDifficulty : genreQuestions;

    const shuffled = [...pool]
      .sort(() => Math.random() - 0.5)
      .slice(0, questionCount)
      .map((q, idx) => ({
        id: q.id || `friends-${genre.id}-${idx}`,
        prompt: q.prompt || q.question,
        options: q.options || q.choices,
        answerIndex: q.answerIndex ?? q.correctIndex ?? 0,
        explanation: q.explanation || '',
        sourceReference: q.sourceReference || genre.name,
      }));

    if (!shuffled.length) {
      alert(`No questions found for ${genre.name} yet.`);
      return;
    }

    onLaunchRoom({
      id: `friends-${genre.id}-${Date.now()}`,
      title: `${genre.name} — Friends Battle (${difficulty.toUpperCase()})`,
      questions_json: shuffled,
    });
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(44, 42, 38, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          background: '#f7f3e8',
          border: '2px solid #3b3731',
          borderRadius: '6px',
          padding: '22px',
          boxShadow: '5px 6px 0px rgba(59, 55, 49, 0.35)',
          fontFamily: 'Georgia, serif',
          color: '#2c2a26',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Create Friends Trivia Room</h2>
          <button
            type="button"
            onClick={onClose}
            style={{
              border: '1.5px solid #3b3731',
              background: '#fffdf7',
              padding: '4px 10px',
              cursor: 'pointer',
              fontFamily: 'Georgia, serif',
              fontWeight: 'bold',
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ margin: '0 0 14px', fontSize: '0.9rem', opacity: 0.85 }}>
          Host a live 6-digit PIN room and compete head-to-head with friends on any island topic or study deck.
        </p>

        {/* Source Switcher */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
          <button
            type="button"
            onClick={() => setSourceTab('islands')}
            style={{
              flex: 1,
              padding: '8px',
              border: '1.5px solid #3b3731',
              background: sourceTab === 'islands' ? '#5b7a32' : '#fffdf7',
              color: sourceTab === 'islands' ? '#fcfaf2' : '#2c2a26',
              fontFamily: 'Georgia, serif',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Archipelago Islands
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('saved')}
            disabled={!savedDecks.length}
            style={{
              flex: 1,
              padding: '8px',
              border: '1.5px solid #3b3731',
              background: sourceTab === 'saved' ? '#5b7a32' : '#fffdf7',
              color: sourceTab === 'saved' ? '#fcfaf2' : '#2c2a26',
              opacity: savedDecks.length ? 1 : 0.5,
              fontFamily: 'Georgia, serif',
              fontWeight: 'bold',
              cursor: savedDecks.length ? 'pointer' : 'not-allowed',
            }}
          >
            My Saved Decks ({savedDecks.length})
          </button>
        </div>

        {sourceTab === 'islands' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <label style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>
              Choose Island Topic
              <select
                value={selectedGenreId}
                onChange={(e) => setSelectedGenreId(e.target.value)}
                className="sketch-input"
                style={{ marginTop: '4px' }}
              >
                {(GENRES || []).map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>

            <div style={{ display: 'flex', gap: '10px' }}>
              <label style={{ flex: 1, fontWeight: 'bold', fontSize: '0.9rem' }}>
                Difficulty
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="sketch-input"
                  style={{ marginTop: '4px' }}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>

              <label style={{ flex: 1, fontWeight: 'bold', fontSize: '0.9rem' }}>
                Rounds ({questionCount})
                <input
                  type="range"
                  min={5}
                  max={15}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  style={{ width: '100%', marginTop: '10px', accentColor: '#5b7a32' }}
                />
              </label>
            </div>
          </div>
        ) : (
          <label style={{ display: 'block', fontWeight: 'bold', fontSize: '0.9rem' }}>
            Select Your Deck
            <select
              value={selectedDeckId}
              onChange={(e) => setSelectedDeckId(e.target.value)}
              className="sketch-input"
              style={{ marginTop: '4px' }}
            >
              {savedDecks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.questions_json?.length || 0} Qs)
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="button"
          onClick={handleStartBattle}
          className="launch-btn"
          style={{ width: '100%', marginTop: '18px' }}
        >
          Open Lobby & Get Room PIN →
        </button>
      </div>
    </div>
  );
}