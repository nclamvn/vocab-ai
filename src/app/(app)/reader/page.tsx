"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui";
import {
  ArticleEditor,
  HighlightableText,
  TranslationPanel,
} from "@/components/reader";

interface TranslationResult {
  translatedText: string;
  model: string;
  debugMode: boolean;
}

type ViewMode = "edit" | "read";

export default function ReaderPage() {
  // Article state
  const [articleTitle, setArticleTitle] = useState("");
  const [articleContent, setArticleContent] = useState("");
  // Future: articleId will be set when articles are saved to DB
  const [articleId] = useState<string | null>(null);

  // View mode
  const [viewMode, setViewMode] = useState<ViewMode>("edit");

  // Translation state
  const [selectedText, setSelectedText] = useState<string | null>(null);
  const [contextSnippet, setContextSnippet] = useState<string>("");
  const [translation, setTranslation] = useState<TranslationResult | null>(
    null
  );
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Handle text selection and translation
  const handleTextSelected = useCallback(
    async (text: string, context: string) => {
      setSelectedText(text);
      setContextSnippet(context);
      setTranslation(null);
      setError(null);
      setIsTranslating(true);

      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text,
            context,
            articleId, // Will be used when articles are saved to DB
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Translation failed");
        }

        setTranslation(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Translation failed");
      } finally {
        setIsTranslating(false);
      }
    },
    []
  );

  // Retry translation
  const handleRetry = useCallback(() => {
    if (selectedText && contextSnippet) {
      handleTextSelected(selectedText, contextSnippet);
    }
  }, [selectedText, contextSnippet, handleTextSelected]);

  // Clear translation panel
  const handleClear = useCallback(() => {
    setSelectedText(null);
    setContextSnippet("");
    setTranslation(null);
    setError(null);
  }, []);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Reader</h1>
          <p className="text-text-muted mt-1">
            Read articles and learn vocabulary in context
          </p>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-2 bg-surface rounded-xl p-1 border border-border">
          <button
            onClick={() => setViewMode("edit")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === "edit"
                ? "bg-primary text-white"
                : "text-text-muted hover:text-text-body"
            }`}
          >
            Edit
          </button>
          <button
            onClick={() => setViewMode("read")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              viewMode === "read"
                ? "bg-primary text-white"
                : "text-text-muted hover:text-text-body"
            }`}
          >
            Read
          </button>
        </div>
      </div>

      {/* Main content - 2 column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column - Editor/Preview (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          {viewMode === "edit" ? (
            <>
              <ArticleEditor
                title={articleTitle}
                content={articleContent}
                onChangeTitle={setArticleTitle}
                onChangeContent={setArticleContent}
              />

              {/* Quick action */}
              {articleContent.trim() && (
                <div className="flex justify-end">
                  <Button onClick={() => setViewMode("read")}>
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
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                    Switch to Read Mode
                  </Button>
                </div>
              )}
            </>
          ) : (
            <HighlightableText
              content={articleContent}
              onTextSelected={handleTextSelected}
            />
          )}

          {/* Sample article suggestion */}
          {!articleContent.trim() && viewMode === "edit" && (
            <div className="p-4 bg-accent/5 border border-accent/20 rounded-xl">
              <p className="text-sm text-accent font-medium mb-2">
                Try a sample article:
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setArticleTitle("Introduction to Machine Learning");
                  setArticleContent(`Machine learning is a subset of artificial intelligence (AI) that provides systems the ability to automatically learn and improve from experience without being explicitly programmed.

The process of learning begins with observations or data, such as examples, direct experience, or instruction, in order to look for patterns in data and make better decisions in the future based on the examples that we provide.

Deep learning is part of a broader family of machine learning methods based on artificial neural networks with representation learning. Learning can be supervised, semi-supervised or unsupervised.

Neural networks are computing systems inspired by biological neural networks that constitute animal brains. These systems learn to perform tasks by considering examples, generally without being programmed with task-specific rules.`);
                }}
              >
                Load Sample Article
              </Button>
            </div>
          )}
        </div>

        {/* Right column - Translation Panel (1/3 width) */}
        <div className="lg:col-span-1">
          <TranslationPanel
            selectedText={selectedText}
            translation={translation}
            isTranslating={isTranslating}
            error={error}
            onClear={handleClear}
            onRetry={handleRetry}
          />
        </div>
      </div>
    </div>
  );
}
