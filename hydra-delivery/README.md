# Hydra — pacote completo

- **hydra.html** — o app em si (Hydra + Núcleo + Grind + Painel Pessoal +
  Assistente de IA). Abra este arquivo num navegador, ou suba ele como
  artifact/arquivo no Claude.ai igual você já vinha fazendo. Funciona
  sozinho, em modo demo, sem precisar de nada configurado.

- **hydra-backend/** — o servidor do Hydra/Grind (Node + Express +
  Supabase + Claude). Siga o `hydra-backend/SETUP.md` passo a passo pra
  publicar de verdade (login, dados sincronizados entre aparelhos, IA com
  memória real).

## Sobre os dois "Núcleo"
Fica um aviso pra não confundir depois: dentro do Hydra existe o **Núcleo**
(o launcher/carrossel de apps — onde ficam Grind, Painel Pessoal, etc.).
O app que você me mandou (o painel com Tarefas/Mercado/Investimentos)
também se chama "Núcleo" no título dele — são dois projetos diferentes
com o mesmo nome. Dentro do Hydra, chamei o tile dele de **Painel Pessoal**
pra não confundir os dois. O nucleo-backend (Prisma + Tarefas) que veio
junto com esse projeto é separado do hydra-backend — não fiz a fusão dos
dois back-ends, só o front-end entrou no launcher. Se quiser unir os
back-ends também, me avisa que a gente parte pra isso especificamente.

## Depois de publicar o hydra-backend
Abra `hydra.html` num editor de texto e procure por estas 3 linhas
(seção "BACKEND / SESSÃO / LOGIN"):

```js
const SUPABASE_URL = '';
const SUPABASE_ANON_KEY = '';
const BACKEND_API_BASE = '';
```

Preencha as 3 com os valores do seu projeto Supabase + a URL do backend
publicado, salve, e o Hydra passa a usar tudo de verdade automaticamente.
