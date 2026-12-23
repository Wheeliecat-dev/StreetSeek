import type { SupabaseClient } from '@supabase/supabase-js';
import { imagery } from '../providers/imagery';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Accounts are optional. Without a Supabase project the game runs for guests
 * only. The server's places are Panoramax pictures, so other imagery sources
 * are guest-only too.
 */
export const accountsEnabled = Boolean(url && key) && imagery.id === 'panoramax';
export const googleEnabled = import.meta.env.VITE_SUPABASE_GOOGLE === 'true';

let client: Promise<SupabaseClient> | undefined;

/** Loads the library on first use, so guests never download it without accounts. */
export function supabase(): Promise<SupabaseClient> {
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url!, key!, { auth: { flowType: 'pkce' } }));
  return client;
}

export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await (await supabase()).rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
