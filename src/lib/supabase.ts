/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const runtimeConfig = (
  globalThis as { __RECOMMEND_CONFIG__?: Record<string, string | undefined> }
).__RECOMMEND_CONFIG__;

const supabaseUrl = (
  runtimeConfig?.VITE_SUPABASE_URL ||
  (import.meta.env?.VITE_SUPABASE_URL as string) ||
  ''
).trim();
const supabaseAnonKey = (
  runtimeConfig?.VITE_SUPABASE_ANON_KEY ||
  (import.meta.env?.VITE_SUPABASE_ANON_KEY as string) ||
  ''
).trim();

let supabaseInstance: SupabaseClient | null = null;

/**
 * Checks if valid Supabase environment variables are provided.
 */
export const isSupabaseConfigured = (): boolean => {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== 'https://your-project-id.supabase.co' &&
    supabaseAnonKey !== 'your-anon-key'
  );
};

/**
 * Returns a singleton instance of the Supabase client or null if not configured.
 * Uses lazy initialization to prevent startup crashes when keys are not yet provided.
 */
export const getSupabaseClient = (): SupabaseClient | null => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return supabaseInstance;
};

export const supabase = isSupabaseConfigured() ? getSupabaseClient() : null;
