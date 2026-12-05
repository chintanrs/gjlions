import { createClient } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL } from './data'

/** Full Supabase client: only the admin page imports this, so visitors never download it. */
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
