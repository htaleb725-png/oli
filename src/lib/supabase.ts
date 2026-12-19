import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { updateFirebaseHealth, pushCloudSyncAlert } from '../services/cloudSyncAlerts';

/**
 * Authoritative Pinned Supabase Configuration (Primary Real-Time Database)
 * ------------------------------------------------------------------------
 * Uses the 6 core tables:
 *   citizens | requests | blacklist | users | departments | system_settings
 * with Supabase Realtime (postgres_changes) enabled alongside Google Sheets dual-sync.
 */
export const SUPABASE_URL = 'https://omwcrhwmjeutdyyyaqps.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_egWtP2Da7eFSZOPhpaLgWA_b7jGn8RD';

export const SUPABASE_TABLES = {
  CITIZENS: 'citizens',
  REQUESTS: 'requests',
  BLACKLIST: 'blacklist',
  USERS: 'users',
  DEPARTMENTS: 'departments',
  SYSTEM_SETTINGS: 'system_settings'
} as const;

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
});

/**
 * Lightweight startup & diagnostic connectivity check with silent auto-retry (2 retries, 2s apart).
 */
export async function testSupabaseConnection(): Promise<{ ok: boolean; error?: string }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, error: 'لا يوجد اتصال بالإنترنت حالياً.' };
  }

  const maxAttempts = 3; // initial attempt + 2 automatic retries
  let lastErrorMsg = '';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const { error } = await supabase
        .from(SUPABASE_TABLES.SYSTEM_SETTINGS)
        .select('key')
        .limit(1);

      if (!error) {
        updateFirebaseHealth('connected', null);
        return { ok: true };
      }
      lastErrorMsg = error.message || 'تأخر استجابة الخادم';
    } catch (err) {
      lastErrorMsg = err instanceof Error ? err.message : String(err);
    }

    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  const msg = 'تعذر الاتصال بقاعدة البيانات حالياً. يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً.';
  updateFirebaseHealth('error', msg);
  pushCloudSyncAlert({
    severity: 'error',
    target: 'firebase',
    title: 'تعذر جلب البيانات من قاعدة البيانات',
    message: msg,
    details: lastErrorMsg
  });
  return { ok: false, error: msg };
}

if (typeof window !== 'undefined') {
  void testSupabaseConnection();
}
