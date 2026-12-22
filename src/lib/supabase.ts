import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type StudyNote = {
  id: string
  user_id: string
  title: string
  content: string
  topic: string | null
  difficulty: 'easy' | 'medium' | 'hard'
  created_at: string
  updated_at: string
}

export type Quiz = {
  id: string
  user_id: string
  note_id: string
  title: string
  difficulty: 'easy' | 'medium' | 'hard'
  created_at: string
}

export type QuizQuestion = {
  id: string
  quiz_id: string
  position: number
  question_text: string
  answer_key: string
  hint: string | null
  created_at: string
}

export type QuizSession = {
  id: string
  user_id: string
  quiz_id: string
  score: number
  total_questions: number
  completed_at: string | null
  created_at: string
}

export type SessionAnswer = {
  id: string
  session_id: string
  question_id: string
  user_answer: string
  is_correct: boolean
  feedback: string | null
  answered_at: string
}
