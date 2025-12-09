import { NextRequest, NextResponse } from "next/server";
import { translateText } from "@/lib/llm/translator";
import { trackTranslationEvent } from "@/lib/vocab";
import { getCurrentUser } from "@/lib/auth";

interface TranslateRequestBody {
  text: string;
  context?: string;
  articleId?: string | null;
  sourceLang?: string;
  targetLang?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: TranslateRequestBody = await request.json();

    // Validate input
    const text = body.text?.trim();
    if (!text) {
      return NextResponse.json(
        { error: "Missing or invalid 'text' field" },
        { status: 400 }
      );
    }

    if (text.length > 1000) {
      return NextResponse.json(
        { error: "Text too long. Maximum 1000 characters allowed." },
        { status: 400 }
      );
    }

    const context = body.context || "";
    const articleId = body.articleId || null;
    const sourceLang = body.sourceLang || "en";
    const targetLang = body.targetLang || "vi";

    // Call translation service
    const result = await translateText({
      text,
      context,
      sourceLang,
      targetLang,
    });

    // Get current user (may be null in mock mode)
    const user = await getCurrentUser();
    const userId = user?.id || null;

    // Track translation event (best-effort, don't block response)
    // Use Promise to run in background without awaiting
    trackTranslationEvent({
      userId,
      articleId,
      originalText: text,
      translatedText: result.translatedText,
      contextSnippet: context || null,
      modelUsed: result.model,
      languageFrom: sourceLang,
      languageTo: targetLang,
    }).catch((err) => {
      console.error("[api/translate] trackTranslationEvent error:", err);
    });

    return NextResponse.json({
      translatedText: result.translatedText,
      model: result.model,
      debugMode: result.debugMode,
    });
  } catch (error) {
    console.error("[api/translate] Unexpected error:", error);

    return NextResponse.json(
      {
        error: "Translation failed. Please try again.",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
