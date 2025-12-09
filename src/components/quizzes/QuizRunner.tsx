"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, Button } from "@/components/ui";

interface QuizQuestion {
  id: string;
  prompt: string;
  options: Record<string, string>;
  correct_option?: string;
}

interface QuizAnswer {
  question_id: string;
  chosen_option: string;
  is_correct: boolean;
}

interface Quiz {
  id: string;
  title: string;
  total_questions: number;
}

interface QuizApiResponse {
  quiz: Quiz;
  questions: QuizQuestion[];
  answers?: QuizAnswer[];
  error?: string;
}

interface SubmitResponse {
  isCorrect: boolean;
  correctOption: string;
  error?: string;
}

interface QuizRunnerProps {
  quizId: string;
}

export function QuizRunner({ quizId }: QuizRunnerProps) {
  const router = useRouter();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [existingAnswers, setExistingAnswers] = useState<QuizAnswer[]>([]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    correctOption: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load quiz
  useEffect(() => {
    const loadQuiz = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`/api/quizzes/${quizId}`);
        const data: QuizApiResponse = await res.json();

        if (!res.ok || data.error) {
          throw new Error(data.error || "Failed to load quiz");
        }

        setQuiz(data.quiz);
        setQuestions(data.questions);

        // Handle existing answers (resume quiz)
        if (data.answers && data.answers.length > 0) {
          setExistingAnswers(data.answers);
          const correct = data.answers.filter((a) => a.is_correct).length;
          setCorrectCount(correct);
          setAnsweredCount(data.answers.length);

          // Find first unanswered question
          const answeredIds = new Set(data.answers.map((a) => a.question_id));
          const firstUnanswered = data.questions.findIndex(
            (q) => !answeredIds.has(q.id)
          );

          if (firstUnanswered === -1) {
            // All questions answered
            setFinished(true);
          } else {
            setCurrentIndex(firstUnanswered);
          }
        }
      } catch (err) {
        console.error("Failed to load quiz:", err);
        setError(err instanceof Error ? err.message : "Failed to load quiz");
      } finally {
        setLoading(false);
      }
    };

    loadQuiz();
  }, [quizId]);

  // Submit answer
  const submitAnswer = useCallback(async () => {
    if (!quiz || !questions[currentIndex] || !selectedOption) return;

    const question = questions[currentIndex];

    try {
      setSubmitting(true);

      const res = await fetch(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          chosenOption: selectedOption,
        }),
      });

      const data: SubmitResponse = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to submit answer");
      }

      // Show feedback
      setFeedback({
        isCorrect: data.isCorrect,
        correctOption: data.correctOption,
      });

      if (data.isCorrect) {
        setCorrectCount((c) => c + 1);
      }
      setAnsweredCount((c) => c + 1);

      // Move to next question after delay
      setTimeout(() => {
        setFeedback(null);
        setSelectedOption(null);

        if (currentIndex + 1 < questions.length) {
          setCurrentIndex((i) => i + 1);
        } else {
          setFinished(true);
        }
      }, 1500);
    } catch (err) {
      console.error("Failed to submit answer:", err);
      setError(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  }, [quiz, questions, currentIndex, selectedOption]);

  // Loading state
  if (loading) {
    return (
      <Card>
        <div className="p-8 text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-muted">Loading quiz...</p>
        </div>
      </Card>
    );
  }

  // Error state
  if (error || !quiz || questions.length === 0) {
    return (
      <Card>
        <div className="p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-error/10 mx-auto mb-4 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-error"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-text-primary mb-2">
            {error || "Quiz not found"}
          </h3>
          <Button variant="outline" onClick={() => router.push("/quizzes")}>
            Back to Quizzes
          </Button>
        </div>
      </Card>
    );
  }

  // Finished state
  if (finished) {
    const percentage = Math.round((correctCount / questions.length) * 100);
    const isPassing = percentage >= 70;

    return (
      <Card>
        <div className="p-8 text-center">
          <div
            className={`w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center ${
              isPassing ? "bg-success/10" : "bg-warning/10"
            }`}
          >
            {isPassing ? (
              <svg
                className="w-10 h-10 text-success"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            ) : (
              <svg
                className="w-10 h-10 text-warning"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            )}
          </div>

          <h2 className="text-2xl font-bold text-text-primary mb-2">
            Quiz Completed!
          </h2>

          <p className="text-text-muted mb-6">{quiz.title}</p>

          <div className="flex items-center justify-center gap-8 mb-8">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">{correctCount}</p>
              <p className="text-sm text-text-muted">Correct</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-text-body">
                {questions.length}
              </p>
              <p className="text-sm text-text-muted">Total</p>
            </div>
            <div className="text-center">
              <p
                className={`text-3xl font-bold ${
                  isPassing ? "text-success" : "text-warning"
                }`}
              >
                {percentage}%
              </p>
              <p className="text-sm text-text-muted">Score</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3">
            <Button variant="outline" onClick={() => router.push("/quizzes")}>
              Back to Quizzes
            </Button>
            <Button onClick={() => router.push("/reader")}>
              Continue Learning
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  // Current question
  const question = questions[currentIndex];
  const optionEntries = Object.entries(question.options);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-text-primary">
            {quiz.title}
          </h2>
          <p className="text-sm text-text-muted mt-1">
            Question {currentIndex + 1} of {questions.length}
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm text-text-muted">Score</p>
          <p className="text-lg font-semibold text-primary">
            {correctCount}/{answeredCount}
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-background rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{
            width: `${((currentIndex + 1) / questions.length) * 100}%`,
          }}
        />
      </div>

      {/* Question card */}
      <Card>
        <div className="p-6 space-y-6">
          <p className="text-lg text-text-primary">{question.prompt}</p>

          <div className="space-y-3">
            {optionEntries.map(([key, value]) => {
              const isSelected = selectedOption === key;
              const isCorrect =
                feedback && feedback.correctOption === key;
              const isWrong =
                feedback && isSelected && !feedback.isCorrect;

              let optionClass =
                "w-full p-4 rounded-xl border-2 text-left transition-all ";

              if (feedback) {
                if (isCorrect) {
                  optionClass +=
                    "border-success bg-success/5 text-success";
                } else if (isWrong) {
                  optionClass += "border-error bg-error/5 text-error";
                } else {
                  optionClass +=
                    "border-border bg-surface text-text-muted opacity-50";
                }
              } else if (isSelected) {
                optionClass +=
                  "border-primary bg-primary/5 text-primary";
              } else {
                optionClass +=
                  "border-border bg-surface text-text-body hover:border-primary/50 hover:bg-primary/5";
              }

              return (
                <button
                  key={key}
                  type="button"
                  disabled={!!feedback || submitting}
                  onClick={() => setSelectedOption(key)}
                  className={optionClass}
                >
                  <span className="font-semibold mr-3">{key}.</span>
                  {value}
                </button>
              );
            })}
          </div>

          {/* Feedback message */}
          {feedback && (
            <div
              className={`p-4 rounded-xl text-center ${
                feedback.isCorrect
                  ? "bg-success/10 text-success"
                  : "bg-error/10 text-error"
              }`}
            >
              {feedback.isCorrect
                ? "Correct! Great job!"
                : `Incorrect. The correct answer is ${feedback.correctOption}.`}
            </div>
          )}

          {/* Submit button */}
          {!feedback && (
            <Button
              className="w-full"
              size="lg"
              disabled={!selectedOption || submitting}
              onClick={submitAnswer}
              isLoading={submitting}
            >
              Submit Answer
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
