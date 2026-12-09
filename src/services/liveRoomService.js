import { supabase } from '../lib/supabase';

export async function createLiveRoom({
  quizId = null,
  hostId = null,
  title = null,
  questions = null,
  timePerQuestion = 20,
}) {
  const pin = String(Math.floor(100000 + Math.random() * 900000));

  const { data, error } = await supabase
    .from('game_rooms')
    .insert([
      {
        pin,
        quiz_id: quizId || null,
        host_id: hostId || null,
        title,
        questions_json: questions,
        status: 'LOBBY',
        current_question_index: 0,
        time_per_question: timePerQuestion,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function joinRoomByPin({ pin, userId = null, playerName }) {
  const cleanPin = String(pin || '').trim();

  // Left join quizzes(*) so ad-hoc Friends Rooms (quiz_id = null) still return
  const { data: room, error: roomError } = await supabase
    .from('game_rooms')
    .select('*, quizzes(*)')
    .eq('pin', cleanPin)
    .neq('status', 'PODIUM')
    .single();

  if (roomError || !room) {
    throw new Error('Room not found or already ended.');
  }

  const { data: player, error: playerError } = await supabase
    .from('room_players')
    .insert([
      {
        room_id: room.id,
        user_id: userId || null,
        player_name: playerName || 'Guest Sailor',
        score: 0,
        streak: 0,
        last_answered_index: -1,
        last_points_earned: 0,
      },
    ])
    .select()
    .single();

  if (playerError) throw playerError;
  return { room, player };
}

export async function advanceRoomState(roomId, updates) {
  const { data, error } = await supabase
    .from('game_rooms')
    .update(updates)
    .eq('id', roomId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function submitStudentAnswer({
  playerRow,
  questionIndex,
  selectedOptionIndex,
  correctOptionIndex,
  questionStartedAt,
  timeLimitSec = 20,
}) {
  const isCorrect = selectedOptionIndex === correctOptionIndex;
  let pointsEarned = 0;

  if (isCorrect) {
    const elapsedSec = questionStartedAt
      ? Math.max(0, (Date.now() - new Date(questionStartedAt).getTime()) / 1000)
      : 0;
    const speedRatio = Math.max(0, 1 - elapsedSec / timeLimitSec);
    pointsEarned = Math.round(500 + 500 * speedRatio);
  }

  const nextStreak = isCorrect ? (playerRow.streak || 0) + 1 : 0;
  const nextScore = (playerRow.score || 0) + pointsEarned;

  const { data, error } = await supabase
    .from('room_players')
    .update({
      score: nextScore,
      streak: nextStreak,
      last_answered_index: questionIndex,
      last_points_earned: pointsEarned,
    })
    .eq('id', playerRow.id)
    .select()
    .single();

  if (error) throw error;
  return data;
}