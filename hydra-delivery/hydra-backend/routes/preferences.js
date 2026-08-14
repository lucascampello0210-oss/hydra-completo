// routes/preferences.js
// Tema (claro/escuro) e as 4 cores base do Hydra/Núcleo, uma linha por
// usuário. É isso que faz a personalização de cor aparecer igual em
// qualquer aparelho onde a conta esteja logada.

const express = require('express');
const router = express.Router();

const FIELDS = ['theme_mode', 'dark_bg', 'dark_ink', 'dark_teal', 'dark_gold', 'light_bg', 'light_ink', 'light_teal', 'light_gold'];

// GET /api/preferences -> lê (ou cria com padrão, se ainda não existir)
router.get('/preferences', async (req, res) => {
  let { data, error } = await req.supabase.from('user_preferences').select('*').eq('user_id', req.user.id).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });

  if (!data) {
    const insert = await req.supabase.from('user_preferences').insert({ user_id: req.user.id }).select().single();
    if (insert.error) return res.status(500).json({ error: insert.error.message });
    data = insert.data;
  }
  res.json(data);
});

// PUT /api/preferences -> atualiza qualquer subconjunto dos campos
router.put('/preferences', async (req, res) => {
  const patch = {};
  for (const f of FIELDS) if (req.body[f] !== undefined) patch[f] = req.body[f];

  const { data, error } = await req.supabase
    .from('user_preferences')
    .upsert({ user_id: req.user.id, ...patch }, { onConflict: 'user_id' })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
