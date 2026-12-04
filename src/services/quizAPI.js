import { supabase } from '../lib/supabase';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

export async function generateQuizFromBackend({
  title,
  numQuestions,
  difficulty,
  file,
  rawText,
}) {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const formData = new FormData();
  formData.append('title', title || 'Untitled Classroom Quiz');
  formData.append('num_questions', String(numQuestions || 10));
  formData.append('difficulty', difficulty || 'medium');

  if (file) {
    formData.append('file', file);
  } else if (rawText) {
    formData.append('raw_text', rawText);
  }

  const headers = {};
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/quizzes/generate`, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (!response.ok) {
    const errPayload = await response.json().catch(() => ({}));
    throw new Error(errPayload.detail || `Generation failed (${response.status})`);
  }

  return response.json();
}

export async function saveQuizToSupabase({ teacherId, title, sourceFilename, questions }) {
  const { data, error } = await supabase
    .from('quizzes')
    .insert({
      teacher_id: teacherId,
      title: title.trim() || 'Untitled Classroom Quiz',
      source_filename: sourceFilename || 'Manual / Notes',
      questions_json: questions,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function fetchTeacherQuizzes(teacherId) {
  const { data, error } = await supabase
    .from('quizzes')
    .select('id, title, source_filename, questions_json, created_at')
    .eq('teacher_id', teacherId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}