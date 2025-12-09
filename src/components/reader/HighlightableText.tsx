"use client";

import { useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui";

interface HighlightableTextProps {
  content: string;
  onTextSelected: (selectedText: string, contextSnippet: string) => void;
}

export function HighlightableText({
  content,
  onTextSelected,
}: HighlightableTextProps) {
  const handleMouseUp = useCallback(() => {
    if (typeof window === "undefined") return;

    const selection = window.getSelection();
    if (!selection) return;

    const selectedText = selection.toString().trim();
    if (selectedText.length === 0) return;

    // Get context: the paragraph containing the selection or surrounding text
    const anchorNode = selection.anchorNode;
    let contextSnippet = "";

    if (anchorNode) {
      // Try to get the parent paragraph
      const parentElement =
        anchorNode.nodeType === Node.TEXT_NODE
          ? anchorNode.parentElement
          : (anchorNode as HTMLElement);

      if (parentElement) {
        // Get text from the paragraph or a reasonable context window
        const fullText = parentElement.textContent || "";
        // Limit context to ~300 characters around the selection
        const selectionIndex = fullText.indexOf(selectedText);
        if (selectionIndex !== -1) {
          const start = Math.max(0, selectionIndex - 100);
          const end = Math.min(
            fullText.length,
            selectionIndex + selectedText.length + 100
          );
          contextSnippet = fullText.slice(start, end);
          if (start > 0) contextSnippet = "..." + contextSnippet;
          if (end < fullText.length) contextSnippet = contextSnippet + "...";
        } else {
          contextSnippet = fullText.slice(0, 300);
        }
      }
    }

    // Default to selected text if no context found
    if (!contextSnippet) {
      contextSnippet = selectedText;
    }

    onTextSelected(selectedText, contextSnippet);
  }, [onTextSelected]);

  // Split content into paragraphs
  const paragraphs = content
    .split(/\n\n+/)
    .filter((p) => p.trim().length > 0);

  if (!content.trim()) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Article Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-background mx-auto mb-4 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-text-muted"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <p className="text-text-muted">
              Paste an article in the editor to see the preview here
            </p>
            <p className="text-sm text-text-muted mt-2">
              Then highlight any text to translate
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Article Preview</span>
          <span className="text-sm font-normal text-text-muted">
            Highlight text to translate
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className="prose prose-slate max-w-none select-text cursor-text"
          onMouseUp={handleMouseUp}
        >
          {paragraphs.map((paragraph, index) => (
            <p
              key={index}
              className="text-text-body leading-relaxed mb-4 last:mb-0 hover:bg-primary-light/30 rounded px-1 -mx-1 transition-colors"
            >
              {paragraph}
            </p>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
