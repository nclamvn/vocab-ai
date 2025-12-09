import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getUserVocabTermsWithStats,
  updateVocabTermNotes,
  updateVocabTermTags,
  deleteVocabTerm,
} from "@/lib/vocab";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search") || undefined;
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);
    const minEncounters = parseInt(searchParams.get("minEncounters") || "0", 10);

    const terms = await getUserVocabTermsWithStats(user.id, {
      search,
      limit,
      offset,
      minEncounters: minEncounters > 0 ? minEncounters : undefined,
    });

    return NextResponse.json({ terms });
  } catch (error) {
    console.error("[api/vocab] GET error:", error);
    return NextResponse.json(
      { error: "Failed to load vocabulary terms" },
      { status: 500 }
    );
  }
}

interface UpdateBody {
  id: string;
  notes?: string;
  tags?: string[];
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: UpdateBody = await request.json();

    if (!body.id) {
      return NextResponse.json(
        { error: "Missing vocab term id" },
        { status: 400 }
      );
    }

    let updated = false;

    if (body.notes !== undefined) {
      updated = await updateVocabTermNotes(body.id, body.notes);
    }

    if (body.tags !== undefined) {
      updated = await updateVocabTermTags(body.id, body.tags);
    }

    if (!updated && body.notes === undefined && body.tags === undefined) {
      return NextResponse.json(
        { error: "No updates provided" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[api/vocab] PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update vocabulary term" },
      { status: 500 }
    );
  }
}

interface DeleteBody {
  id: string;
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: DeleteBody = await request.json();

    if (!body.id) {
      return NextResponse.json(
        { error: "Missing vocab term id" },
        { status: 400 }
      );
    }

    const deleted = await deleteVocabTerm(body.id, user.id);

    if (!deleted) {
      return NextResponse.json(
        { error: "Failed to delete term" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[api/vocab] DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete vocabulary term" },
      { status: 500 }
    );
  }
}
