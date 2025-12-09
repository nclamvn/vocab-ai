"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent } from "@/components/ui";
import { QuizCard } from "@/components/quizzes";

interface Quiz {
  id: string;
  title: string;
  total_questions: number;
  created_at: string;
}

interface QuizzesApiResponse {
  quizzes: Quiz[];
  error?: string;
}

interface CreateQuizResponse {
  quiz?: Quiz;
  error?: string;
}

export default function QuizzesPage() {
  const router = useRouter();

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const loadQuizzes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch("/api/quizzes");
      const data: QuizzesApiResponse = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to load quizzes");
      }

      setQuizzes(data.quizzes || []);
    } catch (err) {
      console.error("Failed to load quizzes:", err);
      setError(err instanceof Error ? err.message : "Failed to load quizzes");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const createQuiz = async () => {
    try {
      setCreating(true);
      setError(null);

      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numQuestions: 10 }),
      });

      const data: CreateQuizResponse = await res.json();

      if (!res.ok || data.error || !data.quiz) {
        throw new Error(data.error || "Failed to create quiz");
      }

      // Navigate to the new quiz
      router.push(`/quizzes/${data.quiz.id}`);
    } catch (err) {
      console.error("Failed to create quiz:", err);
      setError(err instanceof Error ? err.message : "Failed to create quiz");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Quizzes</h1>
          <p className="text-text-muted mt-1">
            Test your vocabulary knowledge with AI-generated quizzes
          </p>
        </div>

        <Button onClick={createQuiz} isLoading={creating}>
          <svg
            className="w-4 h-4 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          Create Quiz
        </Button>
      </div>

      {/* Error message */}
      {error && (
        <div className="p-4 bg-error/10 border border-error/20 rounded-xl">
          <p className="text-sm text-error">{error}</p>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <Card>
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-text-muted">Loading quizzes...</p>
          </div>
        </Card>
      )}

      {/* Empty state */}
      {!loading && quizzes.length === 0 && (
        <Card>
          <CardContent>
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 mx-auto mb-4 flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-primary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-text-primary mb-2">
                No quizzes yet
              </h3>
              <p className="text-text-muted mb-6 max-w-sm mx-auto">
                Create your first quiz to test your vocabulary knowledge! You
                need to have some vocabulary saved first.
              </p>
              <div className="flex items-center justify-center gap-3">
                <Button variant="outline" onClick={() => router.push("/reader")}>
                  Start Reading
                </Button>
                <Button onClick={createQuiz} isLoading={creating}>
                  Create Quiz
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quiz grid */}
      {!loading && quizzes.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((quiz) => (
            <QuizCard
              key={quiz.id}
              quiz={quiz}
              onOpen={(id) => router.push(`/quizzes/${id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
