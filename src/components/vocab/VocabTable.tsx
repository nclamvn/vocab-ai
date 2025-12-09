"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Card, Button } from "@/components/ui";
import { VocabFilters } from "./VocabFilters";

interface VocabTerm {
  id: string;
  base_form: string;
  notes: string | null;
  tags: string[] | null;
  encounter_count: number;
  last_seen_at: string | null;
  recent_translation: string | null;
}

interface VocabApiResponse {
  terms: VocabTerm[];
  error?: string;
}

export function VocabTable() {
  const [terms, setTerms] = useState<VocabTerm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [minEncounters, setMinEncounters] = useState(0);

  // Editing state
  const [editingNotes, setEditingNotes] = useState<Record<string, string>>({});
  const [editingTags, setEditingTags] = useState<Record<string, string>>({});

  const loadTerms = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (minEncounters > 0) params.set("minEncounters", String(minEncounters));

      const res = await fetch(`/api/vocab?${params}`);
      const data: VocabApiResponse = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to load terms");
      }

      setTerms(data.terms || []);
    } catch (err) {
      console.error("Failed to load vocab:", err);
      setError(err instanceof Error ? err.message : "Failed to load vocabulary");
    } finally {
      setLoading(false);
    }
  }, [search, minEncounters]);

  useEffect(() => {
    loadTerms();
  }, [loadTerms]);

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Filter terms client-side for immediate feedback
  const filteredTerms = useMemo(() => {
    return terms.filter((term) => {
      // Text search
      if (debouncedSearch) {
        const searchLower = debouncedSearch.toLowerCase();
        const matchWord = term.base_form.toLowerCase().includes(searchLower);
        const matchNotes = (term.notes || "").toLowerCase().includes(searchLower);
        const matchTags = (term.tags || []).some((t) =>
          t.toLowerCase().includes(searchLower)
        );
        if (!matchWord && !matchNotes && !matchTags) return false;
      }

      // Min encounters
      if (minEncounters > 0 && term.encounter_count < minEncounters) {
        return false;
      }

      return true;
    });
  }, [terms, debouncedSearch, minEncounters]);

  const updateTerm = async (
    termId: string,
    updates: { notes?: string; tags?: string[] }
  ) => {
    try {
      setSavingId(termId);
      setError(null);

      const res = await fetch("/api/vocab", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: termId, ...updates }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update");
      }

      // Update local state
      setTerms((prev) =>
        prev.map((t) =>
          t.id === termId
            ? {
                ...t,
                notes: updates.notes ?? t.notes,
                tags: updates.tags ?? t.tags,
              }
            : t
        )
      );
    } catch (err) {
      console.error("Failed to update term:", err);
      setError(err instanceof Error ? err.message : "Failed to update");
    } finally {
      setSavingId(null);
    }
  };

  const deleteTerm = async (termId: string) => {
    if (!confirm("Are you sure you want to delete this term?")) return;

    try {
      setSavingId(termId);
      setError(null);

      const res = await fetch("/api/vocab", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: termId }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete");
      }

      setTerms((prev) => prev.filter((t) => t.id !== termId));
    } catch (err) {
      console.error("Failed to delete term:", err);
      setError(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setSavingId(null);
    }
  };

  const handleNotesBlur = (termId: string) => {
    const newNotes = editingNotes[termId];
    if (newNotes !== undefined) {
      const term = terms.find((t) => t.id === termId);
      if (term && newNotes !== (term.notes || "")) {
        updateTerm(termId, { notes: newNotes });
      }
    }
  };

  const handleTagsBlur = (termId: string) => {
    const rawTags = editingTags[termId];
    if (rawTags !== undefined) {
      const tags = rawTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const term = terms.find((t) => t.id === termId);
      const oldTags = (term?.tags || []).join(", ");
      if (term && rawTags !== oldTags) {
        updateTerm(termId, { tags });
      }
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "–";
    const date = new Date(dateStr);
    return date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading && terms.length === 0) {
    return (
      <Card>
        <div className="p-8 text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-muted">Loading vocabulary...</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <VocabFilters
        search={search}
        minEncounters={minEncounters}
        onSearchChange={setSearch}
        onMinEncountersChange={setMinEncounters}
      />

      {error && (
        <div className="p-3 bg-error/10 border border-error/20 rounded-xl">
          <p className="text-sm text-error">{error}</p>
        </div>
      )}

      {savingId && (
        <div className="text-xs text-text-muted">Saving changes...</div>
      )}

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-background">
                <th className="px-4 py-3 text-left font-medium text-text-muted">
                  Word
                </th>
                <th className="px-4 py-3 text-left font-medium text-text-muted">
                  Translation
                </th>
                <th className="px-4 py-3 text-center font-medium text-text-muted w-24">
                  Count
                </th>
                <th className="px-4 py-3 text-left font-medium text-text-muted w-40">
                  Last Seen
                </th>
                <th className="px-4 py-3 text-left font-medium text-text-muted">
                  Tags
                </th>
                <th className="px-4 py-3 text-left font-medium text-text-muted">
                  Notes
                </th>
                <th className="px-4 py-3 text-center font-medium text-text-muted w-20">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredTerms.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-text-muted"
                  >
                    {terms.length === 0
                      ? "No vocabulary yet. Start reading and translating to build your library!"
                      : "No terms match your filters."}
                  </td>
                </tr>
              ) : (
                filteredTerms.map((term) => (
                  <tr
                    key={term.id}
                    className="border-b border-border hover:bg-surface-hover"
                  >
                    <td className="px-4 py-3">
                      <span className="font-medium text-text-primary">
                        {term.base_form}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-text-body text-xs">
                        {term.recent_translation || "–"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-medium">
                        {term.encounter_count}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-text-muted">
                        {formatDate(term.last_seen_at)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        className="w-full px-2 py-1 text-xs bg-transparent border border-transparent hover:border-border focus:border-primary focus:outline-none rounded"
                        placeholder="AI, tech, ..."
                        value={
                          editingTags[term.id] ??
                          (term.tags || []).join(", ")
                        }
                        onChange={(e) =>
                          setEditingTags({
                            ...editingTags,
                            [term.id]: e.target.value,
                          })
                        }
                        onBlur={() => handleTagsBlur(term.id)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        className="w-full px-2 py-1 text-xs bg-transparent border border-transparent hover:border-border focus:border-primary focus:outline-none rounded"
                        placeholder="Add notes..."
                        value={editingNotes[term.id] ?? term.notes ?? ""}
                        onChange={(e) =>
                          setEditingNotes({
                            ...editingNotes,
                            [term.id]: e.target.value,
                          })
                        }
                        onBlur={() => handleNotesBlur(term.id)}
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteTerm(term.id)}
                        disabled={savingId === term.id}
                        className="text-error hover:text-error hover:bg-error/10"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {filteredTerms.length > 0 && (
        <p className="text-xs text-text-muted text-right">
          Showing {filteredTerms.length} of {terms.length} terms
        </p>
      )}
    </div>
  );
}
