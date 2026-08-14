// routes/hubs.js
// Mesma ideia de sempre: um "hub" é a grande categoria (Programação, Marketing...).
// A diferença pro original é que agora tudo passa pelo cliente autenticado
// (req.supabase), então o RLS garante sozinho que cada request só vê/edita
// os hubs do próprio usuário — não precisamos checar isso na mão aqui.

const express = require('express');
const router = express.Router();

// GET /api/hubs -> lista os hubs do usuário logado
router.get('/hubs', async (req, res) => {
  const { data, error } = await req.supabase.from('hubs').select('*').order('created_at');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// POST /api/hubs { name, world_x, world_y } -> cria um novo hub
router.post('/hubs', async (req, res) => {
  const { name, world_x = 0, world_y = 0 } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'O campo "name" é obrigatório.' });

  const { data, error } = await req.supabase
    .from('hubs')
    .insert({ user_id: req.user.id, name: name.trim(), world_x, world_y })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// PUT /api/hubs/:id -> edita nome/posição de um hub
router.put('/hubs/:id', async (req, res) => {
  const { name, world_x, world_y } = req.body;
  const patch = {};
  if (name !== undefined) patch.name = name;
  if (world_x !== undefined) patch.world_x = world_x;
  if (world_y !== undefined) patch.world_y = world_y;

  const { data, error } = await req.supabase
    .from('hubs')
    .update(patch)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Hub não encontrado.' });
  res.json(data);
});

// DELETE /api/hubs/:id -> remove o hub e (cascade) tudo que é dele
router.delete('/hubs/:id', async (req, res) => {
  const { error, count } = await req.supabase
    .from('hubs')
    .delete({ count: 'exact' })
    .eq('id', req.params.id);

  if (error) return res.status(500).json({ error: error.message });
  if (!count) return res.status(404).json({ error: 'Hub não encontrado.' });
  res.status(204).send();
});

module.exports = router;
