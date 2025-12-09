-- Quiz schema for Vocab-AI
-- Created: 2024-12-09

-- 1. quizzes - meta info for each quiz session
CREATE TABLE IF NOT EXISTS public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  title text NOT NULL,
  generated_from_terms uuid[] NOT NULL,
  total_questions integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quizzes_user_created_at
  ON public.quizzes (user_id, created_at DESC);

-- 2. quiz_questions - individual quiz questions
CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes (id) ON DELETE CASCADE,
  vocab_term_id uuid REFERENCES public.vocab_terms (id) ON DELETE SET NULL,
  question_type text NOT NULL DEFAULT 'meaning-mc',
  prompt text NOT NULL,
  options jsonb NOT NULL,
  correct_option text NOT NULL,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz
  ON public.quiz_questions (quiz_id, order_index);

-- 3. quiz_answers - user's answers for each question
CREATE TABLE IF NOT EXISTS public.quiz_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes (id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.quiz_questions (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  chosen_option text NOT NULL,
  is_correct boolean NOT NULL,
  answered_at timestamptz DEFAULT now(),
  -- Prevent duplicate answers for the same question
  CONSTRAINT unique_user_question_answer UNIQUE (user_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_quiz_answers_user_quiz
  ON public.quiz_answers (user_id, quiz_id);

CREATE INDEX IF NOT EXISTS idx_quiz_answers_question
  ON public.quiz_answers (question_id);

-- RLS Policies for quiz tables
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;

-- Quizzes: users can only access their own quizzes
DROP POLICY IF EXISTS "Users can view own quizzes" ON public.quizzes;
CREATE POLICY "Users can view own quizzes" ON public.quizzes
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own quizzes" ON public.quizzes;
CREATE POLICY "Users can insert own quizzes" ON public.quizzes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own quizzes" ON public.quizzes;
CREATE POLICY "Users can delete own quizzes" ON public.quizzes
  FOR DELETE USING (auth.uid() = user_id);

-- Quiz questions: users can view questions for their quizzes
DROP POLICY IF EXISTS "Users can view quiz questions" ON public.quiz_questions;
CREATE POLICY "Users can view quiz questions" ON public.quiz_questions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.quizzes q
      WHERE q.id = quiz_id AND q.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert quiz questions" ON public.quiz_questions;
CREATE POLICY "Users can insert quiz questions" ON public.quiz_questions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quizzes q
      WHERE q.id = quiz_id AND q.user_id = auth.uid()
    )
  );

-- Quiz answers: users can only manage their own answers
DROP POLICY IF EXISTS "Users can view own quiz answers" ON public.quiz_answers;
CREATE POLICY "Users can view own quiz answers" ON public.quiz_answers
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own quiz answers" ON public.quiz_answers;
CREATE POLICY "Users can insert own quiz answers" ON public.quiz_answers
  FOR INSERT WITH CHECK (auth.uid() = user_id);
