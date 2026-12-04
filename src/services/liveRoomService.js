import { supabase } from '../lib/supabase';

function generateSixDigitPin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function createLiveRoom({ quizId, hostId, timePerQuestion = 20 }) {
  const pin = generateSixDigitPin();
  const { data, error } = await supabase
    .from('game_rooms')
    .insert({
      pin,
      quiz_id: quizId,
      host_id: hostId,
      status: 'LOBBY',
      current_question_index: 0,
      time_per_question: timePerQuestion,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function joinRoomByPin({ pin, userId, playerName }) {
  const cleanPin = pin.replace(/\D/g, '').slice(0, 6);
  const { data: room, error: roomErr } = await supabase
    .from('game_rooms')
    .select('*, quizzes(id, title, questions_json)')
    .eq('pin', cleanPin)
    .neq('status', 'PODIUM')
    .single();

  if (roomErr || !room) {
    throw new Error('Room PIN not found or game has already ended.');
  }

  const { data: player, error: playerErr } = await supabase
    .from('room_players')
    .upsert(
      {
        room_id: room.id,
        user_id: userId,
        player_name: playerName,
      },
      { onConflict: 'room_id,user_id' }
    )
    .select()
    .single();

  if (playerErr) throw playerErr;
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

export function calculateKahootPoints({ isCorrect, elapsedSec, timeLimitSec, currentStreak }) {
  if (!isCorrect) return { points: 0, nextStreak: 0 };
  const clampedElapsed = Math.max(0, Math.min(elapsedSec, timeLimitSec));
  const speedRatio = 1 - clampedElapsed / Math.max(timeLimitSec, 1);
  const speedBonus = Math.round(500 * speedRatio);
  const streakBonus = Math.min(currentStreak * 100, 300);
  return {
    points: 500 + speedBonus + streakBonus,
    nextStreak: currentStreak + 1,
  };
}

export async function submitStudentAnswer({
  playerRow,
  questionIndex,
  selectedOptionIndex,
  correctOptionIndex,
  questionStartedAt,
  timeLimitSec,
}) {
  if (playerRow.last_answered_index === questionIndex) {
    return playerRow;
  }

  const startedMs = questionStartedAt ? new Date(questionStartedAt).getTime() : Date.now();
  const elapsedSec = (Date.now() - startedMs) / 1000;
  const isCorrect = selectedOptionIndex === correctOptionIndex;

  const { points, nextStreak } = calculateKahootPoints({
    isCorrect,
    elapsedSec,
    timeLimitSec,
    currentStreak: playerRow.streak || 0,
  });

  const { data, error } = await supabase
    .from('room_players')
    .update({
      score: (playerRow.score || 0) + points,
      streak: nextStreak,
      last_answered_index: questionIndex,
      last_points_earned: points,
    })
    .eq('id', playerRow.id)
    .select()
    .single();

  if (error) throw error;
  return data;
}