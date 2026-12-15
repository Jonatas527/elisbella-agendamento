import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Sem as variáveis de ambiente o site abre em "modo demonstração":
// mostra serviços e horários de exemplo, mas não salva agendamento de verdade.
export const supabase: SupabaseClient | null =
  url && anonKey && !url.includes('SEU-PROJETO')
    ? createClient(url, anonKey)
    : null

export const modoDemo = supabase === null
