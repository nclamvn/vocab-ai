import { createClient, SupabaseClient as SupabaseClientType } from "@supabase/supabase-js";

// Environment variables for Supabase
// To use real Supabase, set these in .env.local:
// NEXT_PUBLIC_SUPABASE_URL=your-project-url
// NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Check if we're in mock mode (no Supabase credentials)
export const isMockMode = !supabaseUrl || !supabaseAnonKey;

// Singleton client instance for client-side usage
let clientInstance: SupabaseClientType | null = null;

/**
 * Get Supabase client for browser/client-side usage
 * Returns null if Supabase is not configured
 */
export function getSupabaseClient(): SupabaseClientType | null {
  if (isMockMode) {
    return null;
  }

  if (!clientInstance) {
    clientInstance = createClient(supabaseUrl!, supabaseAnonKey!);
  }

  return clientInstance;
}

/**
 * Create a new Supabase client instance
 * Useful for server-side operations where you need a fresh client
 * Returns null if Supabase is not configured
 */
export function createSupabaseClient(): SupabaseClientType | null {
  if (isMockMode) {
    return null;
  }

  return createClient(supabaseUrl!, supabaseAnonKey!);
}

// Legacy export for backward compatibility
export const supabase = getSupabaseClient();

// Type export
export type SupabaseClient = SupabaseClientType;
