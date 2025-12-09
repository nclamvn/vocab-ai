import { NextResponse } from "next/server";
import { getUserVocabStats, type VocabDashboardStats } from "@/lib/vocab";
import { getUserQuizStats, type QuizStats } from "@/lib/quiz";
import { isMockMode } from "@/lib/supabaseClient";

export interface DashboardApiResponse {
  vocabStats: VocabDashboardStats;
  quizStats: QuizStats;
  error?: string;
}

// Mock data for demo purposes
const mockVocabStats: VocabDashboardStats = {
  totalTerms: 47,
  totalTranslationEvents: 156,
  newTermsLast7Days: 12,
  topTerms: [
    { id: "1", base_form: "paradigm", encounter_count: 8, last_seen_at: new Date().toISOString() },
    { id: "2", base_form: "leverage", encounter_count: 6, last_seen_at: new Date().toISOString() },
    { id: "3", base_form: "synergy", encounter_count: 5, last_seen_at: new Date().toISOString() },
    { id: "4", base_form: "scalability", encounter_count: 4, last_seen_at: new Date().toISOString() },
    { id: "5", base_form: "architecture", encounter_count: 4, last_seen_at: new Date().toISOString() },
  ],
};

const mockQuizStats: QuizStats = {
  totalQuizzes: 5,
  totalAnswered: 42,
  correctAnswers: 35,
  accuracy: 83.3,
  recentQuizResults: [
    {
      quizId: "1",
      quizTitle: "Quiz từ vựng - 09/12/2025",
      correctCount: 8,
      totalQuestions: 10,
      accuracy: 80,
      createdAt: new Date().toISOString(),
    },
    {
      quizId: "2",
      quizTitle: "Quiz từ vựng - 08/12/2025",
      correctCount: 9,
      totalQuestions: 10,
      accuracy: 90,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
};

export async function GET(): Promise<NextResponse<DashboardApiResponse>> {
  // Mock user ID (in real app, get from auth)
  const mockUserId = "mock-user-123";

  // In mock mode, return demo data
  if (isMockMode) {
    return NextResponse.json({
      vocabStats: mockVocabStats,
      quizStats: mockQuizStats,
    });
  }

  try {
    // Get stats from both services
    const [vocabStats, quizStats] = await Promise.all([
      getUserVocabStats(mockUserId),
      getUserQuizStats(mockUserId),
    ]);

    return NextResponse.json({
      vocabStats,
      quizStats,
    });
  } catch (err) {
    console.error("[api/dashboard] Error:", err);
    return NextResponse.json(
      {
        vocabStats: mockVocabStats,
        quizStats: mockQuizStats,
        error: "Failed to load dashboard stats",
      },
      { status: 500 }
    );
  }
}
