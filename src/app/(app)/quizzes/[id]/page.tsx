"use client";

import { use } from "react";
import { QuizRunner } from "@/components/quizzes";

interface QuizPageProps {
  params: Promise<{ id: string }>;
}

export default function QuizPage({ params }: QuizPageProps) {
  const { id } = use(params);

  return (
    <div className="max-w-2xl mx-auto">
      <QuizRunner quizId={id} />
    </div>
  );
}
