import { supabase } from '../lib/supabase';

/**
 * Invokes the server-side `career-ai` Edge Function and extracts detailed JSON error messages.
 */
export async function invokeCareerAi<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.functions.invoke('career-ai', { body });

  if (error) {
    let detailed = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const errBody = (await ctx.json()) as { error?: string };
        if (errBody?.error) detailed = errBody.error;
      } catch {
        // Ignore parse failure
      }
    }
    throw new Error(detailed);
  }

  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String((data as { error: unknown }).error));
  }

  return data as T;
}
