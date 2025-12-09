"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui";
import { Input } from "@/components/ui";

interface ArticleEditorProps {
  title: string;
  content: string;
  onChangeTitle: (value: string) => void;
  onChangeContent: (value: string) => void;
}

export function ArticleEditor({
  title,
  content,
  onChangeTitle,
  onChangeContent,
}: ArticleEditorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Article Editor</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Input
            label="Title"
            placeholder="Enter article title..."
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
          />

          <div className="w-full">
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Content
            </label>
            <textarea
              className="
                w-full px-4 py-3 min-h-[200px]
                bg-surface border border-border rounded-xl
                text-text-body placeholder:text-text-muted
                focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
                resize-y leading-relaxed
              "
              placeholder="Paste or type your English article here..."
              value={content}
              onChange={(e) => onChangeContent(e.target.value)}
            />
            <p className="mt-1.5 text-sm text-text-muted">
              {content.length} characters
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
