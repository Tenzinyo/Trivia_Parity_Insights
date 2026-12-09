import { useEffect, useMemo, useState } from 'react';
import { fetchTeacherQuizzes } from '../../services/quizAPI.js';
import * as genresModule from '../../data/genres.js';
import { QUESTIONS, getDeckForRound } from '../../data/questions.js';

function formatGenreLabel(id) {
  return String(id)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function FriendsRoomModal({ user, onClose, onLaunchRoom }) {
  const islandTopics = useMemo(() => {
    const rawGenres =
      genresModule.GENRES ||
      genresModule.ISLAND_GENRES ||
      genresModule.default ||
      [];

    if (Array.isArray(rawGenres) && rawGenres.length > 0) {
      return rawGenres.map((g) => ({
        id: g.id,
        label: g.name || g.title || g.label || formatGenreLabel(g.id),
      }));
    }

    const uniqueIds = Array.from(
      new Set((QUESTIONS || []).map((q) => q.genreId).filter(Boolean))
    );
    return uniqueIds.map((id) => ({
      id,
      label: formatGenreLabel(id),
    }));
  }, []);

  const [sourceTab, setSourceTab] = useState('islands');
  const [selectedGenreId, setSelectedGenreId] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(10);
  const [savedDecks, setSavedDecks] = useState([]);
  const [selectedDeckId, setSelectedDeckId] = useState('');

  useEffect(() => {
    if (!selectedGenreId && islandTopics.length > 0) {
      setSelectedGenreId(islandTopics[0].id);
    }
  }, [islandTopics, selectedGenreId]);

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

    const topic =
      islandTopics.find((t) => t.id === selectedGenreId) || islandTopics[0];
    if (!topic) return;

    const deck = getDeckForRound(topic.id, null, difficulty, questionCount);
    const shuffled = deck.map((q) => ({
      id: q.id || crypto.randomUUID(),
      prompt: q.prompt || q.question,
      options: q.options || q.choices,
      answerIndex: q.answerIndex ?? q.correctIndex ?? 0,
      explanation: q.explanation || '',
      sourceReference: q.sourceReference || topic.label,
    }));

    if (!shuffled.length) {
      alert(`No questions found for ${topic.label} yet.`);
      return;
    }

    onLaunchRoom({
      id: null,
      isAdHoc: true,
      title: `${topic.label} — Friends Battle (${difficulty.toUpperCase()})`,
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
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.25rem' }}>
            Create Friends Trivia Room
          </h2>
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
          Host a live 6-digit PIN room and compete head-to-head with friends on
          any island topic or study deck.
        </p>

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
                {islandTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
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

              <div style={{ flex: 1, fontWeight: 'bold', fontSize: '0.9rem' }}>
                Questions
                <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                  {[10, 20, 30].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setQuestionCount(count)}
                      style={{
                        flex: 1,
                        padding: '7px 0',
                        border: '1.5px solid #3b3731',
                        background: questionCount === count ? '#5b7a32' : '#fffdf7',
                        color: questionCount === count ? '#fcfaf2' : '#2c2a26',
                        fontFamily: 'Georgia, serif',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                      }}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <label
            style={{ display: 'block', fontWeight: 'bold', fontSize: '0.9rem' }}
          >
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