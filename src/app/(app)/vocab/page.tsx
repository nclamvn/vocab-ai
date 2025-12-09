"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui";
import { VocabTable } from "@/components/vocab";

export default function VocabPage() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Vocab Library</h1>
        <p className="text-text-muted mt-1">
          All the words you{"'"}ve looked up while reading
        </p>
      </div>

      {/* Vocab table */}
      <VocabTable />

      {/* Tips card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tips for Learning</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-text-muted">
            <li className="flex items-start gap-2">
              <svg
                className="w-4 h-4 text-primary mt-0.5 flex-shrink-0"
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
              <span>
                Words with higher encounter counts are ones you see frequently -
                focus on these first!
              </span>
            </li>
            <li className="flex items-start gap-2">
              <svg
                className="w-4 h-4 text-primary mt-0.5 flex-shrink-0"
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
              <span>
                Add tags (like AI, tech, business) to organize your vocabulary
                by topic.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <svg
                className="w-4 h-4 text-primary mt-0.5 flex-shrink-0"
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
              <span>
                Use notes to write example sentences or memory aids in your own
                words.
              </span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
