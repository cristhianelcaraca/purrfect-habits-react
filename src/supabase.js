import { createClient } from '@supabase/supabase-js'

// O URL e a chave pública vêm do ficheiro .env (variáveis que começam por VITE_)
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_KEY
)
