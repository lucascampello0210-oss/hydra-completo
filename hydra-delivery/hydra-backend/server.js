// server.js
// Ponto de entrada do back-end do Hydra.
//  1) expõe a API REST em /api/...
//  2) toda rota (exceto /api/health) exige login válido do Supabase —
//     o middleware requireAuth confirma o token e pendura req.user/req.supabase
//  3) o RLS do Postgres garante, como segunda camada de segurança, que cada
//     request só toca nos dados do próprio usuário mesmo que haja algum bug aqui

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const { requireAuth } = require('./middleware/auth');
const skillsRoutes = require('./routes/skills');
const connectionsRoutes = require('./routes/connections');
const hubsRoutes = require('./routes/hubs');
const branchesRoutes = require('./routes/branches');
const preferencesRoutes = require('./routes/preferences');
const bootstrapRoutes = require('./routes/bootstrap');
const aiRoutes = require('./routes/ai');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());         // em produção, troque por { origin: 'https://seu-dominio' }
app.use(express.json());

// não exige login — útil pra checar se o servidor tá de pé
app.get('/api/health', (req, res) => res.json({ ok: true }));

// tudo abaixo desta linha exige um token válido do Supabase
app.use('/api', requireAuth);

app.use('/api', skillsRoutes);
app.use('/api', connectionsRoutes);
app.use('/api', hubsRoutes);
app.use('/api', branchesRoutes);
app.use('/api', preferencesRoutes);
app.use('/api', bootstrapRoutes);
app.use('/api', aiRoutes);

app.listen(PORT, () => {
  console.log(`\n🐍 Hydra backend rodando em http://localhost:${PORT}\n`);
});
