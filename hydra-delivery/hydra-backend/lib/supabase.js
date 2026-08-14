// lib/supabase.js
// Dois jeitos de falar com o Supabase:
//
// 1. createSupabaseForUser(accessToken) — cliente "autenticado como o usuário".
//    Toda query feita com ele passa pelas regras de RLS do banco (cada um só
//    vê/mexe nas próprias linhas). É o que a maioria das rotas usa.
//
// 2. supabaseAdmin — cliente com a service role key, que ignora RLS. Só usar
//    quando for estritamente necessário (nenhuma rota deste projeto precisa,
//    mas fica disponível caso um dia precise de uma tarefa administrativa).

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn('⚠️  SUPABASE_URL / SUPABASE_ANON_KEY não configurados — veja o .env.example');
}

function createSupabaseForUser(accessToken) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const supabaseAdmin = SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

module.exports = { createSupabaseForUser, supabaseAdmin };
