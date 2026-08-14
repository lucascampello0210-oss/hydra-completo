// routes/bootstrap.js
// Chamar isso uma vez logo depois do login (o front já faz isso sozinho).
// Se o usuário é novo (0 hubs), popula os 7 hubs + ramos + skills placeholder.
// Se já tem dados, a função seed_new_user() do banco não faz nada — seguro
// de chamar toda vez que o app abre.

const express = require('express');
const router = express.Router();

// POST /api/bootstrap
router.post('/bootstrap', async (req, res) => {
  const { error } = await req.supabase.rpc('seed_new_user', { p_user_id: req.user.id });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

module.exports = router;
