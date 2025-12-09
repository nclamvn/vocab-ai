"use client";

import { Card } from "@/components/ui";

interface Quiz {
  id: string;
  title: string;
  total_questions: number;
  created_at: string;
}

interface QuizCardProps {
  quiz: Quiz;
  onOpen: (id: string) => void;
}

export function QuizCard({ quiz, onOpen }: QuizCardProps) {
  const createdDate = new Date(quiz.created_at).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Card hoverable padding="none" onClick={() => onOpen(quiz.id)}>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-text-primary truncate">
              {quiz.title}
            </h3>
            <p className="text-xs text-text-muted mt-1">{createdDate}</p>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span className="inline-flex items-center px-2 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium">
              {quiz.total_questions} câu
            </span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-border">
          <span className="text-xs text-text-muted flex items-center gap-1">
            <svg
              className="w-3 h-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M14 5l7 7m0 0l-7 7m7-7H3"
              />
            </svg>
            Click to start quiz
          </span>
        </div>
      </div>
    </Card>
  );
}
