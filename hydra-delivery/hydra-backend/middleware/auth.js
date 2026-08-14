// middleware/auth.js
// Lê o token que o front manda em "Authorization: Bearer <token>", confirma
// com o Supabase que é válido, e pendura em req.user / req.supabase pro
// resto da rota usar. Se não tiver token ou for inválido, corta com 401
// antes de chegar em qualquer lógica de banco.

const { createSupabaseForUser } = require('../lib/supabase');

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Faltou o token de acesso (Authorization: Bearer ...).' });
  }

  const supabase = createSupabaseForUser(token);
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data?.user) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login de novo.' });
  }

  req.user = data.user;       // { id, email, ... }
  req.supabase = supabase;    // já autenticado como esse usuário — RLS cuida do resto
  next();
}

module.exports = { requireAuth };
