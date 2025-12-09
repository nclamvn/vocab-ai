"use client";

import { Input } from "@/components/ui";

interface VocabFiltersProps {
  search: string;
  minEncounters: number;
  onSearchChange: (value: string) => void;
  onMinEncountersChange: (value: number) => void;
}

export function VocabFilters({
  search,
  minEncounters,
  onSearchChange,
  onMinEncountersChange,
}: VocabFiltersProps) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end">
      <div className="flex-1">
        <Input
          label="Search"
          placeholder="Search by word or notes..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="w-full md:w-48">
        <label className="block text-sm font-medium text-text-primary mb-1.5">
          Min. encounters
        </label>
        <input
          type="number"
          min={0}
          className="
            w-full px-4 py-2.5
            bg-surface border border-border rounded-xl
            text-text-body
            focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent
          "
          value={minEncounters}
          onChange={(e) => onMinEncountersChange(parseInt(e.target.value) || 0)}
        />
      </div>
    </div>
  );
}
