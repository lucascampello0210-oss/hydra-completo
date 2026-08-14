// routes/skills.js
// Listar a árvore inteira (hubs + branches + skills + conexões + estatísticas),
// criar, editar, apagar skills, e mudar o progresso (começar/concluir/resetar).

const express = require('express');
const { recomputeAvailability } = require('../treeLogic');

const router = express.Router();

// GET /api/tree -> tudo que o front precisa pra desenhar o mapa
router.get('/tree', async (req, res) => {
  try {
    await recomputeAvailability(req.supabase, req.user.id);

    const [hubsRes, branchesRes, skillsRes, connsRes] = await Promise.all([
      req.supabase.from('hubs').select('*').order('created_at'),
      req.supabase.from('branches').select('*').order('created_at'),
      req.supabase.from('skills').select('*').order('hub_id').order('radius'),
      req.supabase.from('connections').select('*'),
    ]);
    for (const r of [hubsRes, branchesRes, skillsRes, connsRes]) {
      if (r.error) throw r.error;
    }

    const skills = skillsRes.data;
    const stats = {
      total: skills.length,
      completed: skills.filter((s) => s.status === 'completed').length,
      in_progress: skills.filter((s) => s.status === 'in_progress').length,
      available: skills.filter((s) => s.status === 'available').length,
    };

    res.json({ hubs: hubsRes.data, branches: branchesRes.data, skills, connections: connsRes.data, stats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/skills -> cria uma nova skill dentro de um hub
router.post('/skills', async (req, res) => {
  const { hub_id, branch_id = null, name, description = '', icon = '', color = null, angle = 0, radius = 200 } = req.body;

  if (!name || !name.trim()) return res.status(400).json({ error: 'O campo "name" é obrigatório.' });
  if (!hub_id) return res.status(400).json({ error: 'O campo "hub_id" é obrigatório.' });

  const { data, error } = await req.supabase
    .from('skills')
    .insert({
      user_id: req.user.id, hub_id, branch_id, name: name.trim(),
      description, icon, color, angle, radius, status: 'locked',
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  try { await recomputeAvailability(req.supabase, req.user.id); } catch (e) { /* não bloqueia a resposta */ }
  res.status(201).json(data);
});

// PUT /api/skills/:id -> edita campos de uma skill existente
router.put('/skills/:id', async (req, res) => {
  const { name, description, icon, color, angle, radius, hub_id, branch_id } = req.body;
  const patch = {};
  for (const [k, v] of Object.entries({ name, description, icon, color, angle, radius, hub_id, branch_id })) {
    if (v !== undefined) patch[k] = v;
  }

  const { data, error } = await req.supabase
    .from('skills')
    .update(patch)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Skill não encontrada.' });
  res.json(data);
});

// DELETE /api/skills/:id
router.delete('/skills/:id', async (req, res) => {
  const { error, count } = await req.supabase.from('skills').delete({ count: 'exact' }).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  if (!count) return res.status(404).json({ error: 'Skill não encontrada.' });

  try { await recomputeAvailability(req.supabase, req.user.id); } catch (e) { /* não bloqueia a resposta */ }
  res.status(204).send();
});

async function requireStatus(req, res, allowed) {
  const { data: skill, error } = await req.supabase.from('skills').select('*').eq('id', req.params.id).single();
  if (error || !skill) { res.status(404).json({ error: 'Skill não encontrada.' }); return null; }
  if (!allowed.includes(skill.status)) {
    res.status(400).json({ error: `Não é possível fazer essa ação: status atual é "${skill.status}".` });
    return null;
  }
  return skill;
}

// POST /api/skills/:id/start
router.post('/skills/:id/start', async (req, res) => {
  const skill = await requireStatus(req, res, ['available']);
  if (!skill) return;
  const { data, error } = await req.supabase.from('skills').update({ status: 'in_progress' }).eq('id', skill.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// POST /api/skills/:id/complete
router.post('/skills/:id/complete', async (req, res) => {
  const skill = await requireStatus(req, res, ['available', 'in_progress']);
  if (!skill) return;
  const { data, error } = await req.supabase.from('skills').update({ status: 'completed' }).eq('id', skill.id).select().single();
  if (error) return res.status(500).json({ error: error.message });

  try { await recomputeAvailability(req.supabase, req.user.id); } catch (e) { /* não bloqueia a resposta */ }
  res.json(data);
});

// POST /api/skills/:id/reset
router.post('/skills/:id/reset', async (req, res) => {
  const { data, error } = await req.supabase.from('skills').update({ status: 'locked' }).eq('id', req.params.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Skill não encontrada.' });

  try { await recomputeAvailability(req.supabase, req.user.id); } catch (e) { /* não bloqueia a resposta */ }
  res.json(data);
});

module.exports = router;
