import { supabase, isMockMode } from "./supabaseClient";

export interface User {
  id: string;
  email: string;
  name?: string;
}

// Mock user storage key
const MOCK_USER_KEY = "vocab-ai-mock-user";

// Mock user for development
const createMockUser = (email: string): User => ({
  id: "mock-user-" + Date.now(),
  email,
  name: email.split("@")[0],
});

/**
 * Sign in with email and password
 * Uses Supabase if configured, otherwise falls back to mock mode
 */
export async function signIn(
  email: string,
  password: string
): Promise<{ user: User | null; error: string | null }> {
  if (isMockMode) {
    // Mock mode: accept any email/password
    const mockUser = createMockUser(email);
    if (typeof window !== "undefined") {
      localStorage.setItem(MOCK_USER_KEY, JSON.stringify(mockUser));
    }
    return { user: mockUser, error: null };
  }

  // Real Supabase auth
  const { data, error } = await supabase!.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { user: null, error: error.message };
  }

  if (data.user) {
    return {
      user: {
        id: data.user.id,
        email: data.user.email || "",
        name: data.user.user_metadata?.name,
      },
      error: null,
    };
  }

  return { user: null, error: "Unknown error" };
}

/**
 * Sign up with email and password
 * Uses Supabase if configured, otherwise falls back to mock mode
 */
export async function signUp(
  email: string,
  password: string
): Promise<{ user: User | null; error: string | null }> {
  if (isMockMode) {
    // Mock mode: create user immediately
    const mockUser = createMockUser(email);
    if (typeof window !== "undefined") {
      localStorage.setItem(MOCK_USER_KEY, JSON.stringify(mockUser));
    }
    return { user: mockUser, error: null };
  }

  // Real Supabase auth
  const { data, error } = await supabase!.auth.signUp({
    email,
    password,
  });

  if (error) {
    return { user: null, error: error.message };
  }

  if (data.user) {
    return {
      user: {
        id: data.user.id,
        email: data.user.email || "",
        name: data.user.user_metadata?.name,
      },
      error: null,
    };
  }

  return { user: null, error: "Unknown error" };
}

/**
 * Sign out the current user
 */
export async function signOut(): Promise<{ error: string | null }> {
  if (isMockMode) {
    if (typeof window !== "undefined") {
      localStorage.removeItem(MOCK_USER_KEY);
    }
    return { error: null };
  }

  const { error } = await supabase!.auth.signOut();
  return { error: error?.message || null };
}

/**
 * Get the current logged in user
 */
export async function getCurrentUser(): Promise<User | null> {
  if (isMockMode) {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(MOCK_USER_KEY);
      if (stored) {
        try {
          return JSON.parse(stored) as User;
        } catch {
          return null;
        }
      }
    }
    return null;
  }

  const { data } = await supabase!.auth.getUser();

  if (data.user) {
    return {
      id: data.user.id,
      email: data.user.email || "",
      name: data.user.user_metadata?.name,
    };
  }

  return null;
}

/**
 * Check if running in mock mode (no Supabase)
 */
export function isAuthMockMode(): boolean {
  return isMockMode;
}
