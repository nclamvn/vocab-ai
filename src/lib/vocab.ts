import { createSupabaseClient, isMockMode } from "./supabaseClient";

export interface TrackTranslationInput {
  userId: string | null;
  articleId?: string | null;
  originalText: string;
  translatedText: string;
  contextSnippet?: string | null;
  modelUsed?: string | null;
  languageFrom?: string;
  languageTo?: string;
}

export interface VocabTerm {
  id: string;
  user_id: string;
  base_form: string;
  language_from: string;
  language_to: string;
  notes: string | null;
  tags: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface TranslationEvent {
  id: string;
  user_id: string;
  article_id: string | null;
  vocab_term_id: string | null;
  original_text: string;
  translated_text: string;
  context_snippet: string | null;
  model_used: string | null;
  created_at: string;
}

/**
 * Normalize text to base form for vocabulary tracking
 * - lowercase
 * - trim whitespace
 * - remove leading/trailing punctuation
 */
function normalizeBaseForm(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^[^a-zA-Z0-9]+/, "")
    .replace(/[^a-zA-Z0-9]+$/, "");

  return cleaned.toLowerCase();
}

/**
 * Track a translation event and update vocabulary
 * This is a best-effort operation - errors are logged but don't throw
 */
export async function trackTranslationEvent(
  input: TrackTranslationInput
): Promise<{ vocabTermId: string | null; eventId: string | null }> {
  const {
    userId,
    articleId = null,
    originalText,
    translatedText,
    contextSnippet = null,
    modelUsed = null,
    languageFrom = "en",
    languageTo = "vi",
  } = input;

  // Skip if no userId (not logged in or mock mode without user)
  if (!userId) {
    console.warn("[vocab] Missing userId, skip DB logging");
    return { vocabTermId: null, eventId: null };
  }

  // Skip if in mock mode (no Supabase)
  if (isMockMode) {
    console.warn("[vocab] Supabase not configured (mock mode), skip DB logging");
    return { vocabTermId: null, eventId: null };
  }

  const baseForm = normalizeBaseForm(originalText);
  if (!baseForm) {
    console.warn("[vocab] Empty baseForm after normalization, skip DB logging");
    return { vocabTermId: null, eventId: null };
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    console.warn("[vocab] Supabase client not available, skip DB logging");
    return { vocabTermId: null, eventId: null };
  }

  let vocabTermId: string | null = null;
  let eventId: string | null = null;

  try {
    // 1. Ensure profile exists (upsert on id)
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert({ id: userId }, { onConflict: "id" });

    if (profileError) {
      console.error("[vocab] Error upserting profile:", profileError);
      // Continue anyway - profile might already exist
    }

    // 2. Upsert vocab_terms - find or create the term
    // First try to find existing term
    const { data: existingTerm } = await supabase
      .from("vocab_terms")
      .select("id")
      .eq("user_id", userId)
      .eq("base_form", baseForm)
      .eq("language_from", languageFrom)
      .eq("language_to", languageTo)
      .single();

    if (existingTerm) {
      vocabTermId = existingTerm.id;
      // Update the updated_at timestamp
      await supabase
        .from("vocab_terms")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", vocabTermId);
    } else {
      // Create new term
      const { data: newTerm, error: insertError } = await supabase
        .from("vocab_terms")
        .insert({
          user_id: userId,
          base_form: baseForm,
          language_from: languageFrom,
          language_to: languageTo,
        })
        .select("id")
        .single();

      if (insertError) {
        console.error("[vocab] Error inserting vocab_terms:", insertError);
      } else if (newTerm) {
        vocabTermId = newTerm.id;
      }
    }

    // 3. Create translation_event
    const { data: eventData, error: eventError } = await supabase
      .from("translation_events")
      .insert({
        user_id: userId,
        article_id: articleId,
        vocab_term_id: vocabTermId,
        original_text: originalText,
        translated_text: translatedText,
        context_snippet: contextSnippet,
        model_used: modelUsed,
      })
      .select("id")
      .single();

    if (eventError) {
      console.error("[vocab] Error inserting translation_event:", eventError);
    } else if (eventData) {
      eventId = eventData.id;
    }
  } catch (err) {
    console.error("[vocab] Unexpected error tracking translation:", err);
  }

  return { vocabTermId, eventId };
}

/**
 * Get vocabulary terms for a user
 */
export async function getUserVocabTerms(
  userId: string,
  options?: {
    limit?: number;
    offset?: number;
    search?: string;
  }
): Promise<VocabTerm[]> {
  if (isMockMode) {
    return [];
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return [];
  }

  const { limit = 50, offset = 0, search } = options || {};

  let query = supabase
    .from("vocab_terms")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) {
    query = query.ilike("base_form", `%${search}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[vocab] Error fetching vocab terms:", error);
    return [];
  }

  return data || [];
}

/**
 * Get translation events for a vocab term
 */
export async function getTranslationEventsForTerm(
  vocabTermId: string,
  limit = 10
): Promise<TranslationEvent[]> {
  if (isMockMode) {
    return [];
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("translation_events")
    .select("*")
    .eq("vocab_term_id", vocabTermId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[vocab] Error fetching translation events:", error);
    return [];
  }

  return data || [];
}

/**
 * Get count of translation events for a vocab term (encounter frequency)
 */
export async function getTermEncounterCount(
  vocabTermId: string
): Promise<number> {
  if (isMockMode) {
    return 0;
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return 0;
  }

  const { count, error } = await supabase
    .from("translation_events")
    .select("*", { count: "exact", head: true })
    .eq("vocab_term_id", vocabTermId);

  if (error) {
    console.error("[vocab] Error counting translation events:", error);
    return 0;
  }

  return count || 0;
}

/**
 * Update notes for a vocab term
 */
export async function updateVocabTermNotes(
  termId: string,
  notes: string
): Promise<boolean> {
  if (isMockMode) {
    return false;
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return false;
  }

  const { error } = await supabase
    .from("vocab_terms")
    .update({ notes })
    .eq("id", termId);

  if (error) {
    console.error("[vocab] Error updating vocab term notes:", error);
    return false;
  }

  return true;
}

/**
 * Update tags for a vocab term
 */
export async function updateVocabTermTags(
  termId: string,
  tags: string[]
): Promise<boolean> {
  if (isMockMode) {
    return false;
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return false;
  }

  const { error } = await supabase
    .from("vocab_terms")
    .update({ tags })
    .eq("id", termId);

  if (error) {
    console.error("[vocab] Error updating vocab term tags:", error);
    return false;
  }

  return true;
}

// Dashboard vocab stats interface
export interface VocabDashboardStats {
  totalTerms: number;
  totalTranslationEvents: number;
  newTermsLast7Days: number;
  topTerms: Array<{
    id: string;
    base_form: string;
    encounter_count: number;
    last_seen_at: string | null;
  }>;
}

/**
 * Get user stats for dashboard
 */
export async function getUserVocabStats(
  userId: string
): Promise<VocabDashboardStats> {
  const emptyStats: VocabDashboardStats = {
    totalTerms: 0,
    totalTranslationEvents: 0,
    newTermsLast7Days: 0,
    topTerms: [],
  };

  if (isMockMode) {
    return emptyStats;
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return emptyStats;
  }

  try {
    // Get total terms count
    const { count: totalTerms } = await supabase
      .from("vocab_terms")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);

    // Get total translation events count
    const { count: totalTranslationEvents } = await supabase
      .from("translation_events")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);

    // Get new terms in last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const { count: newTermsLast7Days } = await supabase
      .from("vocab_terms")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", sevenDaysAgo.toISOString());

    // Get top terms with encounter counts (most frequently looked up)
    const { data: termsWithEvents } = await supabase
      .from("vocab_terms")
      .select(`
        id,
        base_form,
        translation_events (
          id,
          created_at
        )
      `)
      .eq("user_id", userId)
      .limit(100);

    // Calculate encounter counts and sort
    const topTerms = (termsWithEvents || [])
      .map((term) => {
        const events = (term.translation_events as Array<{
          id: string;
          created_at: string;
        }>) || [];
        const sortedEvents = events.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        return {
          id: term.id,
          base_form: term.base_form,
          encounter_count: events.length,
          last_seen_at: sortedEvents[0]?.created_at || null,
        };
      })
      .sort((a, b) => b.encounter_count - a.encounter_count)
      .slice(0, 10);

    return {
      totalTerms: totalTerms || 0,
      totalTranslationEvents: totalTranslationEvents || 0,
      newTermsLast7Days: newTermsLast7Days || 0,
      topTerms,
    };
  } catch (err) {
    console.error("[vocab] getUserVocabStats error:", err);
    return emptyStats;
  }
}

// Extended types for vocab with stats
export interface VocabTermWithStats extends VocabTerm {
  encounter_count: number;
  last_seen_at: string | null;
  recent_translation: string | null;
}

/**
 * Get vocabulary terms with encounter stats for a user
 * More efficient query that joins with translation_events
 */
export async function getUserVocabTermsWithStats(
  userId: string,
  options?: {
    limit?: number;
    offset?: number;
    search?: string;
    minEncounters?: number;
  }
): Promise<VocabTermWithStats[]> {
  if (isMockMode || !userId) {
    return [];
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return [];
  }

  const { limit = 50, offset = 0, search } = options || {};

  // Get terms with their translation events
  let query = supabase
    .from("vocab_terms")
    .select(`
      *,
      translation_events (
        id,
        translated_text,
        created_at
      )
    `)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) {
    query = query.ilike("base_form", `%${search}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[vocab] Error fetching vocab terms with stats:", error);
    return [];
  }

  // Transform data to include stats
  const termsWithStats: VocabTermWithStats[] = (data || []).map((term) => {
    const events = (term.translation_events as Array<{
      id: string;
      translated_text: string;
      created_at: string;
    }>) || [];

    // Sort events by date descending
    const sortedEvents = events.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return {
      id: term.id,
      user_id: term.user_id,
      base_form: term.base_form,
      language_from: term.language_from,
      language_to: term.language_to,
      notes: term.notes,
      tags: term.tags,
      created_at: term.created_at,
      updated_at: term.updated_at,
      encounter_count: events.length,
      last_seen_at: sortedEvents[0]?.created_at || null,
      recent_translation: sortedEvents[0]?.translated_text || null,
    };
  });

  // Filter by min encounters if specified
  if (options?.minEncounters && options.minEncounters > 0) {
    return termsWithStats.filter(
      (t) => t.encounter_count >= options.minEncounters!
    );
  }

  return termsWithStats;
}

/**
 * Delete a vocabulary term
 */
export async function deleteVocabTerm(
  termId: string,
  userId: string
): Promise<boolean> {
  if (isMockMode) {
    return false;
  }

  const supabase = createSupabaseClient();
  if (!supabase) {
    return false;
  }

  const { error } = await supabase
    .from("vocab_terms")
    .delete()
    .eq("id", termId)
    .eq("user_id", userId);

  if (error) {
    console.error("[vocab] Error deleting vocab term:", error);
    return false;
  }

  return true;
}
