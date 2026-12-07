import { useEffect, useState } from 'react';
import {
  generateQuizFromBackend,
  saveQuizToSupabase,
  fetchTeacherQuizzes,
} from '../../services/quizAPI.js';

export function TeacherStudio({ user, profile, onClose, onLaunchLiveRoom }) {
  const [title, setTitle] = useState('');
  const [numQuestions, setNumQuestions] = useState(8);
  const [difficulty, setDifficulty] = useState('medium');
  const [inputMode, setInputMode] = useState('file'); // 'file' | 'text'
  const [selectedFile, setSelectedFile] = useState(null);
  const [rawText, setRawText] = useState('');

  const [questions, setQuestions] = useState([]);
  const [sourceFilename, setSourceFilename] = useState('');
  const [savedQuizzes, setSavedQuizzes] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

  useEffect(() => {
    if (user?.id) {
      fetchTeacherQuizzes(user.id)
        .then(setSavedQuizzes)
        .catch(() => {});
    }
  }, [user?.id]);

  useEffect(() => {
    fetch(`${API_BASE}/api/health`).catch(()=>{})
  },[]);

  async function handleGenerate(e) {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (inputMode === 'file' && !selectedFile) {
      setErrorMsg('Please choose a PDF, PPTX, DOCX, or TXT file first.');
      return;
    }
    if (inputMode === 'text' && !rawText.trim()) {
      setErrorMsg('Please paste your study notes or lecture outline.');
      return;
    }

    setLoading(true);
    try {

      let {data : {session}} = await supabase.auth.getSession();

      // Force a refresh if the token is missing or expires within the next 60 seconds
      const nowSec = Math.floor(Date.now() / 1000);
      if (!session?.access_token || (session.expires_at && session.expires_at - nowSec < 60)) {
        const { data: refreshed } = await supabase.auth.refreshSession();
        session = refreshed?.session ?? null;
      }

      if (!session?.access_token) {
        throw new Error('Your session expired. Please sign out and sign back in.');
      }
      
      const result = await generateQuizFromBackend({
        title: title || (selectedFile ? selectedFile.name.replace(/\.[^/.]+$/, '') : 'Classroom Quiz'),
        numQuestions,
        difficulty,
        file: inputMode === 'file' ? selectedFile : null,
        rawText: inputMode === 'text' ? rawText : null,
      });

      if (!title && result.title) setTitle(result.title);
      setSourceFilename(result.sourceFilename || '');
      setQuestions(result.questions || []);
      setStatusMsg(`Generated ${result.questions?.length || 0} questions from ${result.chunkCount} study sections.`);
    } catch (err) {
      setErrorMsg(err.message || 'Could not generate questions.');
    } finally {
      setLoading(false);
    }
  }

  function updateQuestionField(qIndex, field, value) {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === qIndex ? { ...q, [field]: value } : q))
    );
  }

  function updateOptionText(qIndex, optIndex, value) {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const nextOptions = [...q.options];
        nextOptions[optIndex] = value;
        return { ...q, options: nextOptions };
      })
    );
  }

  function removeQuestion(qIndex) {
    setQuestions((prev) => prev.filter((_, idx) => idx !== qIndex));
  }

  async function handleSaveDeck() {
    if (!questions.length) return;
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');

    try {
      const saved = await saveQuizToSupabase({
        teacherId: user.id,
        title: title || 'Untitled Classroom Quiz',
        sourceFilename,
        questions,
      });
      setSavedQuizzes((prev) => [saved, ...prev]);
      setStatusMsg('Deck saved to your Teacher Library!');
      return saved;
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save deck to Supabase.');
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleHostNow() {
    const saved = await handleSaveDeck();
    if (saved && onLaunchLiveRoom) {
      onLaunchLiveRoom(saved);
    }
  }

  function loadSavedDeck(deck) {
    setTitle(deck.title);
    setSourceFilename(deck.source_filename || '');
    setQuestions(deck.questions_json || []);
    setStatusMsg(`Loaded "${deck.title}" (${deck.questions_json?.length || 0} questions).`);
    setErrorMsg('');
  }

  return (
    <div className="board-overlay" style={{ zIndex: 75 }}>
      <header>
        <div>
          <h1>Teacher Studio — AI Quiz Generator</h1>
          <span style={{ fontSize: '0.88rem', opacity: 0.8 }}>
            Signed in as {profile?.display_name || user?.email} (Teacher)
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          style={{
            padding: '7px 14px',
            border: '1.5px solid #3b3731',
            background: '#fffdf7',
            fontFamily: 'Georgia, serif',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          ← Back to Archipelago
        </button>
      </header>

      <div className="studio-layout">
        {/* Left Column: Upload / Paste Form & Saved Library */}
        <section className="studio-sidebar">
          <form onSubmit={handleGenerate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <label style={{ fontWeight: 'bold', fontSize: '0.92rem' }}>
              Quiz Title
              <input
                type="text"
                placeholder="e.g., Week 4: Thermodynamics & Heat"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="sketch-input"
              />
            </label>

            <div className="difficulty-tickets" style={{ justifyContent: 'flex-start' }}>
              <button
                type="button"
                data-active={inputMode === 'file'}
                onClick={() => setInputMode('file')}
              >
                Upload File
              </button>
              <button
                type="button"
                data-active={inputMode === 'text'}
                onClick={() => setInputMode('text')}
              >
                Paste Notes
              </button>
            </div>

            {inputMode === 'file' ? (
              <label className="file-drop-box">
                <input
                  type="file"
                  accept=".pdf,.pptx,.docx,.txt,.md"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  style={{ display: 'none' }}
                />
                <strong>{selectedFile ? selectedFile.name : 'Choose PDF, PPTX, DOCX, or TXT'}</strong>
                <span style={{ fontSize: '0.82rem', opacity: 0.78 }}>
                  Slides and pages are automatically tagged for citations
                </span>
              </label>
            ) : (
              <textarea
                rows={6}
                placeholder="Paste lecture notes, reading excerpts, or study guide bullet points..."
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="sketch-input"
                style={{ resize: 'vertical' }}
              />
            )}

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <label style={{ flex: 1, minWidth: '110px', fontWeight: 'bold', fontSize: '0.88rem' }}>
                Questions ({numQuestions})
                <input
                  type="range"
                  min={3}
                  max={20}
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#5b7a32' }}
                />
              </label>

              <label style={{ flex: 1, minWidth: '120px', fontWeight: 'bold', fontSize: '0.88rem' }}>
                Difficulty
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="sketch-input"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>
            </div>

            <button type="submit" className="launch-btn" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Synthesizing Questions...' : 'Generate Trivia Deck'}
            </button>
          </form>

          {errorMsg && (
            <p style={{ color: '#9e3119', fontWeight: 'bold', margin: '10px 0 0', fontSize: '0.9rem' }}>
              {errorMsg}
            </p>
          )}
          {statusMsg && (
            <p style={{ color: '#3e561f', fontWeight: 'bold', margin: '10px 0 0', fontSize: '0.9rem' }}>
              {statusMsg}
            </p>
          )}

          {/* Saved Decks List */}
          {savedQuizzes.length > 0 && (
            <div style={{ marginTop: '18px', borderTop: '1px solid rgba(59,55,49,0.3)', paddingTop: '12px' }}>
              <strong style={{ display: 'block', marginBottom: '8px', fontSize: '0.92rem' }}>
                My Saved Decks ({savedQuizzes.length})
              </strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
                {savedQuizzes.map((deck) => (
                  <button
                    key={deck.id}
                    type="button"
                    onClick={() => loadSavedDeck(deck)}
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      border: '1px solid #3b3731',
                      background: '#fffdf7',
                      fontFamily: 'Georgia, serif',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 'bold', fontSize: '0.88rem' }}>{deck.title}</div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.75 }}>
                      {deck.questions_json?.length || 0} Qs • {deck.source_filename}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Editable Watercolor Question Cards */}
        <section className="studio-deck-area">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <strong>Generated Question Cards ({questions.length})</strong>
            {questions.length > 0 && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleSaveDeck}
                  disabled={saving}
                  style={{
                    padding: '8px 14px',
                    border: '1.5px solid #3b3731',
                    background: '#f7f3e8',
                    fontFamily: 'Georgia, serif',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                  }}
                >
                  {saving ? 'Saving...' : 'Save Deck'}
                </button>
                <button
                  type="button"
                  onClick={handleHostNow}
                  disabled={saving}
                  className="launch-btn"
                  style={{ padding: '8px 16px', fontSize: '0.92rem' }}
                >
                  Save & Host Live Game →
                </button>
              </div>
            )}
          </div>

          {questions.length === 0 ? (
            <div className="empty-studio-card">
              Upload your lecture slides or notes on the left to generate editable multiple-choice cards with source citations.
            </div>
          ) : (
            <div className="studio-cards-list">
              {questions.map((q, qIdx) => (
                <article key={q.id || qIdx} className="studio-question-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '0.88rem' }}>
                      Q{qIdx + 1}
                      {q.sourceReference && (
                        <span className="citation-badge">{q.sourceReference}</span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeQuestion(qIdx)}
                      style={{
                        border: '1px solid #9e3119',
                        background: 'transparent',
                        color: '#9e3119',
                        padding: '2px 8px',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                      }}
                    >
                      Remove
                    </button>
                  </div>

                  <input
                    type="text"
                    value={q.prompt}
                    onChange={(e) => updateQuestionField(qIdx, 'prompt', e.target.value)}
                    className="sketch-input"
                    style={{ fontWeight: 'bold' }}
                  />

                  <div className="studio-options-grid">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = q.answerIndex === optIdx;
                      return (
                        <div
                          key={optIdx}
                          className="studio-option-row"
                          data-correct={isCorrect}
                        >
                          <input
                            type="radio"
                            name={`correct-${q.id || qIdx}`}
                            checked={isCorrect}
                            onChange={() => updateQuestionField(qIdx, 'answerIndex', optIdx)}
                            title="Mark as correct answer"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => updateOptionText(qIdx, optIdx, e.target.value)}
                            style={{
                              flex: 1,
                              border: 'none',
                              background: 'transparent',
                              fontFamily: 'Georgia, serif',
                              color: '#2c2a26',
                              outline: 'none',
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}