import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserQuizzes, createQuizFromUserVocab } from "@/lib/quiz";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const quizzes = await getUserQuizzes(user.id);

    return NextResponse.json({ quizzes });
  } catch (error) {
    console.error("[api/quizzes] GET error:", error);
    return NextResponse.json(
      { error: "Failed to load quizzes" },
      { status: 500 }
    );
  }
}

interface CreateBody {
  title?: string;
  numTerms?: number;
  numQuestions?: number;
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: CreateBody = {};
    try {
      body = await request.json();
    } catch {
      // Empty body is OK, will use defaults
    }

    const quiz = await createQuizFromUserVocab(user.id, {
      title: body.title,
      numTerms: body.numTerms,
      numQuestions: body.numQuestions,
    });

    return NextResponse.json({ quiz }, { status: 201 });
  } catch (error) {
    console.error("[api/quizzes] POST error:", error);
    const message = error instanceof Error ? error.message : "Failed to create quiz";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
