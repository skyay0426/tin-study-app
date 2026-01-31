// lib/supabaseClient.ts

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables!\n' +
    'Please check that .env.local exists in the project root and contains:\n' +
    'NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co\n' +
    'NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...your-anon-key'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);