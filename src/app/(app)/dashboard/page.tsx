"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent, Button } from "@/components/ui";
import type { DashboardApiResponse } from "@/app/api/dashboard/route";

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch("/api/dashboard");
      const json: DashboardApiResponse = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to load dashboard");
      }

      setData(json);
    } catch (err) {
      console.error("Failed to load dashboard:", err);
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Format date for display
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  // Format relative time
  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Hôm nay";
    if (diffDays === 1) return "Hôm qua";
    if (diffDays < 7) return `${diffDays} ngày trước`;
    return formatDate(dateStr);
  };

  // Loading state
  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
          <p className="text-text-muted mt-1">
            Tổng quan về hành trình học từ vựng của bạn
          </p>
        </div>
        <Card>
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-text-muted">Đang tải dữ liệu...</p>
          </div>
        </Card>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
          <p className="text-text-muted mt-1">
            Tổng quan về hành trình học từ vựng của bạn
          </p>
        </div>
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
              Không thể tải dữ liệu
            </h3>
            <p className="text-text-muted mb-4">{error}</p>
            <Button variant="outline" onClick={loadDashboard}>
              Thử lại
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const { vocabStats, quizStats } = data || {
    vocabStats: { totalTerms: 0, totalTranslationEvents: 0, newTermsLast7Days: 0, topTerms: [] },
    quizStats: { totalQuizzes: 0, totalAnswered: 0, correctAnswers: 0, accuracy: 0, recentQuizResults: [] },
  };

  const hasData = vocabStats.totalTerms > 0 || quizStats.totalQuizzes > 0;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
        <p className="text-text-muted mt-1">
          Tổng quan về hành trình học từ vựng của bạn
        </p>
      </div>

      {/* Stats cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Terms */}
        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-muted">Từ vựng đang theo dõi</p>
                <p className="text-3xl font-bold text-text-primary">
                  {vocabStats.totalTerms}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-primary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Translation Events */}
        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-muted">Lần dịch đã thực hiện</p>
                <p className="text-3xl font-bold text-text-primary">
                  {vocabStats.totalTranslationEvents}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-secondary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
                  />
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* New Terms Last 7 Days */}
        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-muted">Từ mới 7 ngày qua</p>
                <p className="text-3xl font-bold text-text-primary">
                  {vocabStats.newTermsLast7Days}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-accent"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                  />
                </svg>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Accuracy */}
        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-text-muted">Độ chính xác Quiz</p>
                <p className="text-3xl font-bold text-text-primary">
                  {quizStats.accuracy}%
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-success"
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
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main content grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Terms */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Từ hay gặp nhất</CardTitle>
              {vocabStats.topTerms.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push("/vocab")}
                >
                  Xem tất cả
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {vocabStats.topTerms.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 rounded-full bg-primary/10 mx-auto mb-3 flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-primary"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                </div>
                <p className="text-text-muted text-sm mb-3">
                  Chưa có từ vựng nào được lưu
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/reader")}
                >
                  Bắt đầu đọc
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {vocabStats.topTerms.map((term, index) => (
                  <div
                    key={term.id}
                    className="flex items-center justify-between py-2 border-b border-border last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-medium flex items-center justify-center">
                        {index + 1}
                      </span>
                      <span className="font-medium text-text-primary">
                        {term.base_form}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-text-muted">
                        {term.encounter_count} lần
                      </span>
                      {term.last_seen_at && (
                        <span className="text-text-muted text-xs">
                          {formatRelativeTime(term.last_seen_at)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Quizzes */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Quiz gần đây</CardTitle>
              {quizStats.recentQuizResults.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push("/quizzes")}
                >
                  Xem tất cả
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {quizStats.recentQuizResults.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 rounded-full bg-accent/10 mx-auto mb-3 flex items-center justify-center">
                  <svg
                    className="w-6 h-6 text-accent"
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
                <p className="text-text-muted text-sm mb-3">
                  Chưa có quiz nào
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/quizzes")}
                >
                  Tạo quiz đầu tiên
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {quizStats.recentQuizResults.map((quiz) => (
                  <div
                    key={quiz.quizId}
                    className="flex items-center justify-between py-2 border-b border-border last:border-0 cursor-pointer hover:bg-surface/50 -mx-4 px-4 transition-colors"
                    onClick={() => router.push(`/quizzes/${quiz.quizId}`)}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-text-primary truncate">
                        {quiz.quizTitle}
                      </p>
                      <p className="text-xs text-text-muted">
                        {formatDate(quiz.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <span
                        className={`text-sm font-medium ${
                          quiz.accuracy >= 70
                            ? "text-success"
                            : quiz.accuracy >= 50
                            ? "text-warning"
                            : "text-error"
                        }`}
                      >
                        {quiz.accuracy}%
                      </span>
                      <span className="text-xs text-text-muted">
                        ({quiz.correctCount}/{quiz.totalQuestions})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Getting started guide for new users */}
      {!hasData && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bắt đầu hành trình</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-xl bg-surface">
                <div className="w-10 h-10 rounded-full bg-primary/10 mx-auto mb-3 flex items-center justify-center">
                  <span className="text-primary font-bold">1</span>
                </div>
                <h4 className="font-medium text-text-primary mb-1">Đọc bài viết</h4>
                <p className="text-sm text-text-muted">
                  Dán bài tiếng Anh vào Reader và bắt đầu đọc
                </p>
              </div>
              <div className="text-center p-4 rounded-xl bg-surface">
                <div className="w-10 h-10 rounded-full bg-secondary/10 mx-auto mb-3 flex items-center justify-center">
                  <span className="text-secondary font-bold">2</span>
                </div>
                <h4 className="font-medium text-text-primary mb-1">Tra từ mới</h4>
                <p className="text-sm text-text-muted">
                  Highlight bất kỳ từ/cụm từ nào để xem nghĩa
                </p>
              </div>
              <div className="text-center p-4 rounded-xl bg-surface">
                <div className="w-10 h-10 rounded-full bg-accent/10 mx-auto mb-3 flex items-center justify-center">
                  <span className="text-accent font-bold">3</span>
                </div>
                <h4 className="font-medium text-text-primary mb-1">Ôn tập với Quiz</h4>
                <p className="text-sm text-text-muted">
                  Tạo quiz từ từ vựng đã học để củng cố
                </p>
              </div>
            </div>
            <div className="mt-6 text-center">
              <Button onClick={() => router.push("/reader")}>
                Bắt đầu ngay
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
