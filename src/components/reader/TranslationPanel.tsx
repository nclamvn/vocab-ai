"use client";

import { Card, Button } from "@/components/ui";

interface TranslationResult {
  translatedText: string;
  model: string;
  debugMode: boolean;
}

interface TranslationPanelProps {
  selectedText: string | null;
  translation: TranslationResult | null;
  isTranslating: boolean;
  error: string | null;
  onClear: () => void;
  onRetry?: () => void;
}

export function TranslationPanel({
  selectedText,
  translation,
  isTranslating,
  error,
  onClear,
  onRetry,
}: TranslationPanelProps) {
  return (
    <Card className="sticky top-6 h-fit">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-primary/5 rounded-t-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-text-primary flex items-center gap-2">
            <svg
              className="w-5 h-5 text-primary"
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
            Translation
          </h3>
          {(selectedText || translation) && (
            <Button variant="ghost" size="sm" onClick={onClear}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Empty state */}
        {!selectedText && !translation && !isTranslating && (
          <div className="text-center py-8">
            <div className="w-12 h-12 rounded-full bg-background mx-auto mb-3 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-text-muted"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"
                />
              </svg>
            </div>
            <p className="text-text-muted text-sm">
              Highlight text in the article to translate
            </p>
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="mb-4 p-3 bg-error/10 border border-error/20 rounded-xl">
            <p className="text-sm text-error">{error}</p>
            {onRetry && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onRetry}
                className="mt-2 text-error hover:text-error"
              >
                Try again
              </Button>
            )}
          </div>
        )}

        {/* Original text */}
        {selectedText && (
          <div className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-medium text-text-muted uppercase tracking-wide">
                Original
              </span>
              <span className="text-xs px-2 py-0.5 bg-secondary/10 text-secondary rounded-full">
                EN
              </span>
            </div>
            <p className="text-text-body bg-background p-3 rounded-xl text-sm leading-relaxed">
              {selectedText}
            </p>
          </div>
        )}

        {/* Translation result */}
        {(isTranslating || translation) && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-medium text-text-muted uppercase tracking-wide">
                Translation
              </span>
              <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                VI
              </span>
            </div>

            {isTranslating ? (
              <div className="bg-background p-3 rounded-xl">
                <div className="space-y-2 animate-pulse">
                  <div className="h-4 bg-border rounded w-3/4"></div>
                  <div className="h-4 bg-border rounded w-1/2"></div>
                </div>
              </div>
            ) : translation ? (
              <div className="bg-primary-light/50 p-3 rounded-xl">
                <p className="text-text-primary text-base leading-relaxed font-medium">
                  {translation.translatedText}
                </p>
              </div>
            ) : null}
          </div>
        )}

        {/* Footer info */}
        {translation && (
          <div className="mt-4 pt-4 border-t border-border flex items-center gap-2 flex-wrap">
            <span className="text-xs text-text-muted">Model:</span>
            <span className="text-xs px-2 py-0.5 bg-background rounded-full text-text-muted">
              {translation.model}
            </span>
            {translation.debugMode && (
              <span className="text-xs px-2 py-0.5 bg-warning/10 text-warning rounded-full">
                Mock Mode
              </span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
