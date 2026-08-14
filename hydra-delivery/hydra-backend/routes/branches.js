// routes/branches.js
// Um "branch" é só o título de uma seção dentro de um hub (ex: "Fundamentos").

const express = require('express');
const router = express.Router();

// PUT /api/branches/:id { title } -> renomeia um ramo
router.put('/branches/:id', async (req, res) => {
  const title = (req.body.title ?? '').trim();
  if (!title) return res.status(400).json({ error: 'O título não pode ficar vazio.' });

  const { data, error } = await req.supabase
    .from('branches')
    .update({ title })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Ramo não encontrado.' });
  res.json(data);
});

module.exports = router;
