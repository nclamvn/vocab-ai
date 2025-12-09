"use client";

import { Button } from "@/components/ui";

interface TopbarProps {
  userName?: string;
  onLogout?: () => void;
}

export function Topbar({ userName = "User", onLogout }: TopbarProps) {
  return (
    <header className="h-16 bg-surface border-b border-border flex items-center justify-between px-6">
      {/* Left - Page title or breadcrumb (optional) */}
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold text-text-primary">
          {/* Dynamic title can be added here */}
        </h1>
      </div>

      {/* Right - User info and actions */}
      <div className="flex items-center gap-4">
        {/* User avatar and name */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
            <span className="text-sm font-medium text-white">
              {userName.charAt(0).toUpperCase()}
            </span>
          </div>
          <span className="text-sm font-medium text-text-body hidden sm:block">
            {userName}
          </span>
        </div>

        {/* Logout button */}
        <Button variant="ghost" size="sm" onClick={onLogout}>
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
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
            />
          </svg>
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
