// routes/connections.js
// Uma "connection" é uma aresta da árvore: liga uma skill pré-requisito
// (source) a uma skill que ela desbloqueia (target).

const express = require('express');
const { recomputeAvailability } = require('../treeLogic');

const router = express.Router();

// POST /api/connections { source_id, target_id } -> cria um novo elo de pré-requisito
router.post('/connections', async (req, res) => {
  const { source_id, target_id } = req.body;

  if (!source_id || !target_id) {
    return res.status(400).json({ error: 'source_id e target_id são obrigatórios.' });
  }
  if (source_id === target_id) {
    return res.status(400).json({ error: 'Uma skill não pode ser pré-requisito dela mesma.' });
  }

  const { data: existing, error: checkErr } = await req.supabase
    .from('skills').select('id').in('id', [source_id, target_id]);
  if (checkErr) return res.status(500).json({ error: checkErr.message });
  if ((existing || []).length < 2) return res.status(404).json({ error: 'source_id ou target_id não existe.' });

  const { data, error } = await req.supabase
    .from('connections')
    .insert({ user_id: req.user.id, source_id, target_id })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') return res.status(400).json({ error: 'Essa conexão já existe.' });
    return res.status(500).json({ error: error.message });
  }

  try { await recomputeAvailability(req.supabase, req.user.id); } catch (e) { /* não bloqueia a resposta */ }
  res.status(201).json(data);
});

// DELETE /api/connections/:id -> remove um elo (a skill volta a ficar bloqueada se for o caso)
router.delete('/connections/:id', async (req, res) => {
  const { error, count } = await req.supabase.from('connections').delete({ count: 'exact' }).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  if (!count) return res.status(404).json({ error: 'Conexão não encontrada.' });

  try { await recomputeAvailability(req.supabase, req.user.id); } catch (e) { /* não bloqueia a resposta */ }
  res.status(204).send();
});

module.exports = router;
