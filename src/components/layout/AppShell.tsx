"use client";

import { useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { signOut } from "@/lib/auth";

interface AppShellProps {
  children: React.ReactNode;
  userName?: string;
}

export function AppShell({ children, userName = "User" }: AppShellProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar - fixed on left */}
      <Sidebar />

      {/* Main content area - offset by sidebar width */}
      <div className="ml-64">
        {/* Top bar */}
        <Topbar userName={userName} onLogout={handleLogout} />

        {/* Page content */}
        <main className="p-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
