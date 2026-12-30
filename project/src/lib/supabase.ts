import { createClient } from '@supabase/supabase-js';

const configuredUrl = import.meta.env.VITE_SUPABASE_URL;
const configuredKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!configuredUrl || !configuredKey) {
  console.error(
    'Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then rebuild. Live data is unavailable until then.',
  );
}

// createClient throws on an empty URL or key, which would stop the whole app from rendering.
// The reserved .invalid domain never resolves, so requests fail and each page shows its own error state.
export const supabaseUrl = configuredUrl || 'https://supabase-not-configured.invalid';

export const supabase = createClient(supabaseUrl, configuredKey || 'not-configured');
