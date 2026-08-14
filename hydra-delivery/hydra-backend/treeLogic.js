// treeLogic.js
// Mesma regra de negócio de sempre: uma skill fica "available" assim que
// TODAS as suas pré-requisitos (conexões que apontam pra ela) estiverem
// "completed". Skills sem pré-requisito são sempre "available".
// Só mudou o "como" (agora é Supabase/Postgres, então virou assíncrono) —
// o "o quê" é idêntico ao treeLogic.js original do SQLite.

async function recomputeAvailability(supabase, userId) {
  const { data: skills, error: skillsErr } = await supabase
    .from('skills')
    .select('id, status');
  if (skillsErr) throw skillsErr;
  if (!skills.length) return;

  const { data: connections, error: connErr } = await supabase
    .from('connections')
    .select('source_id, target_id');
  if (connErr) throw connErr;

  const prereqsOf = new Map();
  for (const { source_id, target_id } of connections) {
    if (!prereqsOf.has(target_id)) prereqsOf.set(target_id, []);
    prereqsOf.get(target_id).push(source_id);
  }

  const statusById = new Map(skills.map((s) => [s.id, s.status]));
  const toUpdate = [];

  for (const skill of skills) {
    if (skill.status === 'in_progress' || skill.status === 'completed') continue;

    const prereqs = prereqsOf.get(skill.id) || [];
    const allPrereqsDone = prereqs.every((id) => statusById.get(id) === 'completed');
    const newStatus = allPrereqsDone ? 'available' : 'locked';

    if (newStatus !== skill.status) {
      toUpdate.push(skill.id);
      statusById.set(skill.id, newStatus);
    }
  }

  // agrupa por novo status pra fazer só 2 updates em vez de N
  const toAvailable = toUpdate.filter((id) => statusById.get(id) === 'available');
  const toLocked = toUpdate.filter((id) => statusById.get(id) === 'locked');

  if (toAvailable.length) {
    const { error } = await supabase.from('skills').update({ status: 'available' }).eq('user_id', userId).in('id', toAvailable);
    if (error) throw error;
  }
  if (toLocked.length) {
    const { error } = await supabase.from('skills').update({ status: 'locked' }).eq('user_id', userId).in('id', toLocked);
    if (error) throw error;
  }
}

module.exports = { recomputeAvailability };
