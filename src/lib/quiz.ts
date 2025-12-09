import { createSupabaseClient, isMockMode } from "./supabaseClient";
import { generateQuizFromTerms, type QuizTerm } from "./llm/quizGenerator";

// Types
export interface Quiz {
  id: string;
  user_id: string;
  title: string;
  generated_from_terms: string[];
  total_questions: number;
  created_at: string;
}

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  vocab_term_id: string | null;
  question_type: string;
  prompt: string;
  options: Record<string, string>;
  correct_option: string;
  order_index: number;
  created_at: string;
}

export interface QuizAnswer {
  id: string;
  quiz_id: string;
  question_id: string;
  user_id: string;
  chosen_option: string;
  is_correct: boolean;
  answered_at: string;
}

export interface QuizWithQuestions {
  quiz: Quiz;
  questions: QuizQuestion[];
  answers?: QuizAnswer[];
}

export interface RecentQuizResult {
  quizId: string;
  quizTitle: string;
  correctCount: number;
  totalQuestions: number;
  accuracy: number;
  createdAt: string;
}

export interface QuizStats {
  totalQuizzes: number;
  totalAnswered: number;
  correctAnswers: number;
  accuracy: number;
  recentQuizResults: RecentQuizResult[];
}

/**
 * Get all quizzes for a user
 */
export async function getUserQuizzes(userId: string): Promise<Quiz[]> {
  if (isMockMode || !userId) {
    return [];
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("quizzes")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[quiz] getUserQuizzes error:", error);
    return [];
  }

  return data || [];
}

/**
 * Get a quiz with its questions and user's answers
 */
export async function getQuizWithQuestions(
  quizId: string,
  userId: string
): Promise<QuizWithQuestions | null> {
  if (isMockMode || !userId) {
    return null;
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return null;
  }

  // Get quiz
  const { data: quiz, error: quizError } = await supabase
    .from("quizzes")
    .select("*")
    .eq("id", quizId)
    .eq("user_id", userId)
    .single();

  if (quizError || !quiz) {
    console.error("[quiz] getQuizWithQuestions - quiz not found:", quizError);
    return null;
  }

  // Get questions
  const { data: questions, error: questionsError } = await supabase
    .from("quiz_questions")
    .select("*")
    .eq("quiz_id", quizId)
    .order("order_index", { ascending: true });

  if (questionsError) {
    console.error("[quiz] getQuizWithQuestions - questions error:", questionsError);
    return null;
  }

  // Get user's existing answers
  const { data: answers } = await supabase
    .from("quiz_answers")
    .select("*")
    .eq("quiz_id", quizId)
    .eq("user_id", userId);

  return {
    quiz,
    questions: questions || [],
    answers: answers || [],
  };
}

/**
 * Create a new quiz from user's vocabulary
 */
export async function createQuizFromUserVocab(
  userId: string,
  options?: {
    title?: string;
    numTerms?: number;
    numQuestions?: number;
  }
): Promise<Quiz> {
  if (isMockMode) {
    throw new Error("Quiz creation not available in mock mode");
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    throw new Error("Database not available");
  }

  const numTerms = options?.numTerms ?? 20;
  const numQuestions = options?.numQuestions ?? 10;

  // 1. Get user's vocab terms with recent translations
  const { data: termsData, error: termsError } = await supabase
    .from("vocab_terms")
    .select(`
      id,
      base_form,
      translation_events (
        translated_text,
        created_at
      )
    `)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(numTerms);

  if (termsError) {
    console.error("[quiz] createQuiz - terms error:", termsError);
    throw new Error("Failed to fetch vocabulary terms");
  }

  if (!termsData || termsData.length === 0) {
    throw new Error("No vocabulary terms available. Read and translate some text first!");
  }

  // Transform to QuizTerm format with most recent translation
  const quizTerms: QuizTerm[] = termsData.map((term) => {
    const events = term.translation_events as Array<{
      translated_text: string;
      created_at: string;
    }> | null;

    // Get the most recent translation
    const sortedEvents = (events || []).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return {
      id: term.id,
      baseForm: term.base_form,
      translatedSample: sortedEvents[0]?.translated_text,
    };
  });

  // 2. Generate quiz questions using LLM helper
  const generated = await generateQuizFromTerms({
    terms: quizTerms,
    numQuestions,
  });

  if (generated.questions.length === 0) {
    throw new Error("Failed to generate quiz questions");
  }

  // 3. Create quiz record
  const termIds = quizTerms.map((t) => t.id);
  const title =
    options?.title ||
    `Quiz từ vựng - ${new Date().toLocaleDateString("vi-VN")}`;

  const { data: quizRow, error: quizError } = await supabase
    .from("quizzes")
    .insert({
      user_id: userId,
      title,
      generated_from_terms: termIds,
      total_questions: generated.questions.length,
    })
    .select("*")
    .single();

  if (quizError || !quizRow) {
    console.error("[quiz] createQuiz - insert quiz error:", quizError);
    throw new Error("Failed to create quiz");
  }

  // 4. Insert quiz questions
  const questionsPayload = generated.questions.map((q, index) => ({
    quiz_id: quizRow.id,
    vocab_term_id: q.vocabTermId,
    question_type: q.questionType,
    prompt: q.prompt,
    options: q.options,
    correct_option: q.correctOption,
    order_index: index,
  }));

  const { error: questionsInsertError } = await supabase
    .from("quiz_questions")
    .insert(questionsPayload);

  if (questionsInsertError) {
    console.error("[quiz] createQuiz - insert questions error:", questionsInsertError);
    // Delete the quiz if questions failed to insert
    await supabase.from("quizzes").delete().eq("id", quizRow.id);
    throw new Error("Failed to create quiz questions");
  }

  return quizRow;
}

/**
 * Submit an answer for a quiz question
 */
export async function submitQuizAnswer(
  userId: string,
  input: {
    quizId: string;
    questionId: string;
    chosenOption: string;
  }
): Promise<{ isCorrect: boolean; correctOption: string }> {
  if (isMockMode) {
    throw new Error("Quiz submission not available in mock mode");
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    throw new Error("Database not available");
  }

  const { quizId, questionId, chosenOption } = input;

  // Get the question to verify and get correct answer
  const { data: question, error: questionError } = await supabase
    .from("quiz_questions")
    .select("id, correct_option, quiz_id")
    .eq("id", questionId)
    .eq("quiz_id", quizId)
    .single();

  if (questionError || !question) {
    throw new Error("Question not found");
  }

  // Verify quiz belongs to user
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("user_id")
    .eq("id", quizId)
    .single();

  if (!quiz || quiz.user_id !== userId) {
    throw new Error("Quiz not found or unauthorized");
  }

  const isCorrect = question.correct_option === chosenOption;

  // Insert or update answer (upsert based on unique constraint)
  const { error: answerError } = await supabase
    .from("quiz_answers")
    .upsert(
      {
        quiz_id: quizId,
        question_id: questionId,
        user_id: userId,
        chosen_option: chosenOption,
        is_correct: isCorrect,
        answered_at: new Date().toISOString(),
      },
      {
        onConflict: "user_id,question_id",
      }
    );

  if (answerError) {
    console.error("[quiz] submitAnswer error:", answerError);
    throw new Error("Failed to save answer");
  }

  return {
    isCorrect,
    correctOption: question.correct_option,
  };
}

/**
 * Get quiz statistics for a user
 */
export async function getUserQuizStats(userId: string): Promise<QuizStats> {
  const emptyStats: QuizStats = {
    totalQuizzes: 0,
    totalAnswered: 0,
    correctAnswers: 0,
    accuracy: 0,
    recentQuizResults: [],
  };

  if (isMockMode || !userId) {
    return emptyStats;
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return emptyStats;
  }

  try {
    // Get total quizzes
    const { count: totalQuizzes } = await supabase
      .from("quizzes")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);

    // Get answers stats
    const { data: answers } = await supabase
      .from("quiz_answers")
      .select("is_correct")
      .eq("user_id", userId);

    const totalAnswered = answers?.length || 0;
    const correctAnswers = answers?.filter((a) => a.is_correct).length || 0;
    const accuracy = totalAnswered > 0 ? (correctAnswers / totalAnswered) * 100 : 0;

    // Get recent quizzes with their results
    const { data: recentQuizzes } = await supabase
      .from("quizzes")
      .select(`
        id,
        title,
        total_questions,
        created_at,
        quiz_answers (
          is_correct
        )
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5);

    const recentQuizResults: RecentQuizResult[] = (recentQuizzes || []).map((quiz) => {
      const quizAnswers = (quiz.quiz_answers as Array<{ is_correct: boolean }>) || [];
      const quizCorrect = quizAnswers.filter((a) => a.is_correct).length;
      const quizTotal = quiz.total_questions;
      return {
        quizId: quiz.id,
        quizTitle: quiz.title,
        correctCount: quizCorrect,
        totalQuestions: quizTotal,
        accuracy: quizTotal > 0 ? Math.round((quizCorrect / quizTotal) * 100) : 0,
        createdAt: quiz.created_at,
      };
    });

    return {
      totalQuizzes: totalQuizzes || 0,
      totalAnswered,
      correctAnswers,
      accuracy: Math.round(accuracy * 10) / 10,
      recentQuizResults,
    };
  } catch (err) {
    console.error("[quiz] getUserQuizStats error:", err);
    return emptyStats;
  }
}

/**
 * Delete a quiz and all related data
 */
export async function deleteQuiz(quizId: string, userId: string): Promise<boolean> {
  if (isMockMode) {
    return false;
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return false;
  }

  const { error } = await supabase
    .from("quizzes")
    .delete()
    .eq("id", quizId)
    .eq("user_id", userId);

  if (error) {
    console.error("[quiz] deleteQuiz error:", error);
    return false;
  }

  return true;
}
