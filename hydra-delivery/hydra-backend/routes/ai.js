// routes/ai.js
// O assistente de IA do Hydra. A chave da Anthropic só existe aqui no
// servidor (nunca no navegador) — o front manda só a mensagem, a gente
// chama a API e guarda a conversa no Supabase, ligada ao usuário logado.
// É esse histórico salvo que faz a IA "lembrar" as conversas de qualquer
// aparelho onde a conta esteja logada.

const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');

const router = express.Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const MODEL = 'claude-sonnet-5';
const HISTORY_LIMIT = 40; // últimas N mensagens mandadas como contexto pra IA

// GET /api/ai/conversations -> lista as conversas do usuário (mais recente primeiro)
router.get('/ai/conversations', async (req, res) => {
  const { data, error } = await req.supabase
    .from('chat_conversations')
    .select('id, title, created_at, updated_at')
    .order('updated_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// GET /api/ai/conversations/:id/messages -> histórico de uma conversa
router.get('/ai/conversations/:id/messages', async (req, res) => {
  const { data, error } = await req.supabase
    .from('chat_messages')
    .select('id, role, content, created_at')
    .eq('conversation_id', req.params.id)
    .order('created_at', { ascending: true });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// DELETE /api/ai/conversations/:id
router.delete('/ai/conversations/:id', async (req, res) => {
  const { error, count } = await req.supabase
    .from('chat_conversations').delete({ count: 'exact' }).eq('id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  if (!count) return res.status(404).json({ error: 'Conversa não encontrada.' });
  res.status(204).send();
});

// POST /api/ai/chat { conversation_id?, message } -> manda a mensagem, recebe a resposta
router.post('/ai/chat', async (req, res) => {
  const { message } = req.body;
  let { conversation_id } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'O campo "message" é obrigatório.' });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY não configurada no servidor.' });
  }

  try {
    // conversa nova? cria uma, com um título provisório a partir da 1ª mensagem
    if (!conversation_id) {
      const title = message.trim().slice(0, 60);
      const { data, error } = await req.supabase
        .from('chat_conversations')
        .insert({ user_id: req.user.id, title })
        .select('id')
        .single();
      if (error) throw error;
      conversation_id = data.id;
    }

    // salva a mensagem do usuário
    const insertUserMsg = await req.supabase
      .from('chat_messages')
      .insert({ conversation_id, user_id: req.user.id, role: 'user', content: message.trim() });
    if (insertUserMsg.error) throw insertUserMsg.error;

    // busca o histórico recente pra dar contexto à IA
    const { data: history, error: historyErr } = await req.supabase
      .from('chat_messages')
      .select('role, content')
      .eq('conversation_id', conversation_id)
      .order('created_at', { ascending: true })
      .limit(HISTORY_LIMIT);
    if (historyErr) throw historyErr;

    const anthropicMessages = history.map((m) => ({ role: m.role, content: m.content }));

    const completion = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      messages: anthropicMessages,
    });

    const reply = completion.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('\n');

    // salva a resposta da IA
    const insertAiMsg = await req.supabase
      .from('chat_messages')
      .insert({ conversation_id, user_id: req.user.id, role: 'assistant', content: reply });
    if (insertAiMsg.error) throw insertAiMsg.error;

    // atualiza "updated_at" da conversa pra ela subir na lista
    await req.supabase.from('chat_conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversation_id);

    res.json({ conversation_id, reply });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Erro ao falar com a IA.' });
  }
});

module.exports = router;
