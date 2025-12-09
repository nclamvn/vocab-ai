import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { submitQuizAnswer } from "@/lib/quiz";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface SubmitBody {
  questionId: string;
  chosenOption: string;
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: quizId } = await context.params;
    const body: SubmitBody = await request.json();

    if (!body.questionId || !body.chosenOption) {
      return NextResponse.json(
        { error: "Missing questionId or chosenOption" },
        { status: 400 }
      );
    }

    // Validate chosenOption
    if (!["A", "B", "C", "D"].includes(body.chosenOption)) {
      return NextResponse.json(
        { error: "Invalid option. Must be A, B, C, or D" },
        { status: 400 }
      );
    }

    const result = await submitQuizAnswer(user.id, {
      quizId,
      questionId: body.questionId,
      chosenOption: body.chosenOption,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[api/quizzes/[id]/submit] POST error:", error);
    const message = error instanceof Error ? error.message : "Failed to submit answer";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
