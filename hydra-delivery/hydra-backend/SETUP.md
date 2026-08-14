# Hydra backend — o que fazer, passo a passo

Este backend já está escrito e testado (schema rodado num Postgres real, RLS
validado com dois usuários diferentes, servidor testado subindo e recusando
requisição sem login). O que falta é só configuração — coisas que só você
pode fazer, porque exigem suas próprias contas/chaves.

## 1. Criar o projeto no Supabase
1. Crie uma conta em [supabase.com](https://supabase.com) e um projeto novo.
2. Anote a **senha do banco** que ele pedir (guarde num lugar seguro).
3. Espere uns 2 minutos até o projeto ficar pronto ("Project is ready").

## 2. Rodar o schema
1. No painel do projeto, vá em **SQL Editor** > **New query**.
2. Cole o conteúdo inteiro de `sql/schema.sql` (deste projeto) e clique **Run**.
3. Deve terminar sem erro. Se quiser conferir, vá em **Table Editor** — devem
   aparecer as tabelas `hubs`, `branches`, `skills`, `connections`,
   `user_preferences`, `chat_conversations`, `chat_messages`.

## 3. Ativar login por e-mail (ou o provedor que preferir)
1. **Authentication** > **Providers** > confira se **Email** está habilitado
   (vem habilitado por padrão).
2. Se quiser testar rápido sem precisar confirmar e-mail toda hora: **Authentication**
   > **Settings** > desative "Confirm email" (só recomendado em desenvolvimento).
3. Quer login com Google/Apple/etc. também? Dá pra ativar na mesma tela — não
   muda nada no backend, o Supabase cuida disso.

## 4. Pegar as chaves
Em **Project Settings** > **API**, copie:
- **Project URL** → vai virar `SUPABASE_URL`
- **anon public** key → vai virar `SUPABASE_ANON_KEY`

## 5. Pegar a chave da Anthropic
Em [console.anthropic.com](https://console.anthropic.com) > **API Keys** >
crie uma chave nova → vira `ANTHROPIC_API_KEY`.
(Isso é pago por uso, mas pra uso pessoal o custo é bem baixo — dá pra
acompanhar gastos no mesmo painel.)

## 6. Configurar e testar local
```bash
cd hydra-backend
cp .env.example .env
# edite o .env e cole os 3 valores dos passos 4 e 5
npm install
npm start
```
Deve aparecer `🐍 Hydra backend rodando em http://localhost:3001`.
Teste: `curl http://localhost:3001/api/health` → `{"ok":true}`.

## 7. Colocar no ar (pra funcionar em qualquer dispositivo, não só no seu PC)
O Supabase hospeda o banco e o login, mas **este servidor Express precisa
rodar em algum lugar 24/7**. As opções mais simples e com plano grátis:
- **Render** (render.com) — conecta direto no GitHub, mais simples de começar
- **Railway** (railway.app) — parecido, também bem direto
- **Fly.io** — um pouco mais técnico, mais controle

Em qualquer uma: suba este código pra um repositório no GitHub, conecte o
serviço a esse repositório, e configure as 3 variáveis de ambiente (as
mesmas do `.env`) no painel deles. Eles cuidam do resto (build, deploy, HTTPS).

## 8. O que ainda falta (próximo passo, fora deste pacote)
Este pacote resolve o **backend**. O `hydra.html` (o front) ainda precisa ser
atualizado pra usar tudo isso:
- Uma tela de login/cadastro antes da intro do Hydra
- Trocar as chamadas atuais por chamadas autenticadas a este backend
  (mandando `Authorization: Bearer <token do Supabase>`)
- Ler/salvar tema e cores em `/api/preferences` em vez de só na memória
- Uma tela de chat que fala com `/api/ai/chat`

Me avisa quando quiser que eu faça essa parte — ela mexe direto no
`hydra.html` que já temos.

## Referência rápida dos endpoints
| Rota | O que faz |
|---|---|
| `GET /api/health` | não exige login, só confirma que o servidor está de pé |
| `POST /api/bootstrap` | popula os 7 hubs pro usuário na primeira vez (seguro chamar sempre) |
| `GET /api/tree` | árvore inteira (hubs+branches+skills+conexões+stats) |
| `POST/PUT/DELETE /api/hubs` `/api/branches` `/api/skills` `/api/connections` | CRUD de cada coisa |
| `POST /api/skills/:id/start` `/complete` `/reset` | progresso de uma skill |
| `GET/PUT /api/preferences` | tema e cores do usuário |
| `GET /api/ai/conversations` | lista as conversas da IA |
| `GET /api/ai/conversations/:id/messages` | histórico de uma conversa |
| `POST /api/ai/chat` `{ conversation_id?, message }` | manda mensagem, recebe resposta |
| `DELETE /api/ai/conversations/:id` | apaga uma conversa |

Toda rota (exceto `/api/health`) exige o header
`Authorization: Bearer <access_token>` — esse token é o que o Supabase Auth
devolve depois do login, no front.
