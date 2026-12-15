/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabase, isSupabaseConfigured } from './supabase';

export interface OAuthSignInResult {
  success: boolean;
  error?: string;
  url?: string;
}

/**
 * Initiates OAuth 2.0 / OpenID Connect login with Google via Supabase Auth.
 */
export async function signInWithGoogle(): Promise<OAuthSignInResult> {
  if (!isSupabaseConfigured() || !supabase) {
    return {
      success: false,
      error: 'Servicio no disponible',
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });

    if (error) {
      return { success: false, error: 'Servicio no disponible' };
    }

    return { success: true, url: data.url };
  } catch (err: any) {
    return {
      success: false,
      error: 'Servicio no disponible',
    };
  }
}

/**
 * Initiates OpenID Connect login with LinkedIn via Supabase Auth.
 */
export async function signInWithLinkedIn(): Promise<OAuthSignInResult> {
  if (!isSupabaseConfigured() || !supabase) {
    return {
      success: false,
      error: 'Servicio no disponible',
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'linkedin_oidc',
      options: {
        redirectTo: window.location.origin,
        scopes: 'openid profile email',
      },
    });

    if (error) {
      return { success: false, error: 'Servicio no disponible' };
    }

    return { success: true, url: data.url };
  } catch (err: any) {
    return {
      success: false,
      error: 'Servicio no disponible',
    };
  }
}

/**
 * Signs out from Supabase Auth session.
 */
export async function signOutOAuth(): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured() || !supabase) {
    return { success: true };
  }

  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { success: false, error: 'Servicio no disponible' };
    }
    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: 'Servicio no disponible',
    };
  }
}
