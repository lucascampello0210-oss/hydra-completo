-- ============================================================================
-- HYDRA / GRIND — schema do Supabase
-- Rode isso inteiro no SQL Editor do painel do Supabase (Project > SQL Editor
-- > New query > cola tudo > Run). Pode rodar de novo sem medo: os "IF NOT
-- EXISTS" evitam erro se algo já existir.
-- ============================================================================

create extension if not exists "pgcrypto"; -- pra gen_random_uuid()

-- ---------------------------------------------------------------------------
-- função utilitária: mantém "updated_at" sempre atualizado sozinho
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ---------------------------------------------------------------------------
-- HUBS — as 7 categorias grandes do Grind (Programação, Marketing...)
-- ---------------------------------------------------------------------------
create table if not exists hubs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  world_x     double precision not null default 0,
  world_y     double precision not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_hubs_user on hubs(user_id);
drop trigger if exists trg_hubs_updated on hubs;
create trigger trg_hubs_updated before update on hubs
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- BRANCHES — os ramos dentro de cada hub (Fundamentos, Prática...)
-- ---------------------------------------------------------------------------
create table if not exists branches (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  hub_id      uuid not null references hubs(id) on delete cascade,
  title       text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_branches_user on branches(user_id);
create index if not exists idx_branches_hub on branches(hub_id);
drop trigger if exists trg_branches_updated on branches;
create trigger trg_branches_updated before update on branches
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- SKILLS — os nós individuais da árvore
-- ---------------------------------------------------------------------------
create table if not exists skills (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  hub_id      uuid not null references hubs(id) on delete cascade,
  branch_id   uuid references branches(id) on delete set null,
  name        text not null,
  description text not null default '',
  icon        text not null default '',
  color       text,
  angle       double precision not null default 0,
  radius      double precision not null default 160,
  status      text not null default 'locked'
              check (status in ('locked','available','in_progress','completed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_skills_user on skills(user_id);
create index if not exists idx_skills_hub on skills(hub_id);
drop trigger if exists trg_skills_updated on skills;
create trigger trg_skills_updated before update on skills
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- CONNECTIONS — pré-requisitos entre skills (source desbloqueia target)
-- ---------------------------------------------------------------------------
create table if not exists connections (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  source_id   uuid not null references skills(id) on delete cascade,
  target_id   uuid not null references skills(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (source_id, target_id)
);
create index if not exists idx_connections_user on connections(user_id);

-- ---------------------------------------------------------------------------
-- USER_PREFERENCES — tema e cores do Hydra/Núcleo, sincronizados por conta
-- ---------------------------------------------------------------------------
create table if not exists user_preferences (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  theme_mode  text not null default 'dark' check (theme_mode in ('dark','light')),
  dark_bg     text not null default '#0c0d11',
  dark_ink    text not null default '#eef0f4',
  dark_teal   text not null default '#4fb39c',
  dark_gold   text not null default '#e9cd94',
  light_bg    text not null default '#f7f7f8',
  light_ink   text not null default '#22242c',
  light_teal  text not null default '#2f8f7a',
  light_gold  text not null default '#d9ac66',
  updated_at  timestamptz not null default now()
);
drop trigger if exists trg_prefs_updated on user_preferences;
create trigger trg_prefs_updated before update on user_preferences
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- CHAT — conversas e mensagens da IA, uma por usuário
-- ---------------------------------------------------------------------------
create table if not exists chat_conversations (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null default 'Nova conversa',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_chat_conv_user on chat_conversations(user_id);
drop trigger if exists trg_chat_conv_updated on chat_conversations;
create trigger trg_chat_conv_updated before update on chat_conversations
  for each row execute function set_updated_at();

create table if not exists chat_messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references chat_conversations(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  role            text not null check (role in ('user','assistant')),
  content         text not null,
  created_at      timestamptz not null default now()
);
create index if not exists idx_chat_msg_conv on chat_messages(conversation_id);
create index if not exists idx_chat_msg_user on chat_messages(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY — cada usuário só enxerga e mexe nos próprios dados.
-- Sem isso, com a chave pública (anon key), qualquer pessoa logada veria os
-- dados de todo mundo. Essencial, não pule esta parte.
-- ============================================================================
alter table hubs enable row level security;
alter table branches enable row level security;
alter table skills enable row level security;
alter table connections enable row level security;
alter table user_preferences enable row level security;
alter table chat_conversations enable row level security;
alter table chat_messages enable row level security;

drop policy if exists "own rows" on hubs;
create policy "own rows" on hubs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on branches;
create policy "own rows" on branches for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on skills;
create policy "own rows" on skills for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on connections;
create policy "own rows" on connections for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on user_preferences;
create policy "own rows" on user_preferences for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on chat_conversations;
create policy "own rows" on chat_conversations for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows" on chat_messages;
create policy "own rows" on chat_messages for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- SEED — cria os 7 hubs + ramos + skills placeholder pra um usuário novo.
-- Chame esta função UMA VEZ logo após o primeiro login de cada pessoa
-- (o backend já faz isso sozinho no endpoint POST /api/bootstrap).
-- ============================================================================
create or replace function seed_new_user(p_user_id uuid)
returns void as $$
declare
  hub_def   record;
  branch_title text;
  hub_id_var uuid;
  branch_id_var uuid;
  root_id uuid;
  mid_id uuid;
  leaf_id uuid;
  arc_offsets double precision[] := array[-64,-32,0,32,64];
  branch_titles text[] := array['Fundamentos','Ferramentas','Prática','Projetos','Avançado'];
  icon_pool text[] := array['📘','💡','🔧','⚙️','🎯','🧩','📊','💻','🎨','🧠','🚀','🔍','📈','🗂️','🌐','✏️','🔑','🧪','📐','🖋️'];
  icon_cursor int := 0;
  b int;
  branch_angle double precision;
  already_seeded int;
begin
  select count(*) into already_seeded from hubs where user_id = p_user_id;
  if already_seeded > 0 then
    return; -- já tem dados, não duplica
  end if;

  for hub_def in
    select * from (values
      ('Programação', 225.0),
      ('Produto & Design', 315.0),
      ('Dados & IA', 180.0),
      ('Marketing', 0.0),
      ('Operações', 135.0),
      ('Idiomas & Comunicação', 45.0),
      ('Soft Skills', 90.0)
    ) as t(name, deg)
  loop
    insert into hubs (user_id, name, world_x, world_y)
    values (p_user_id, hub_def.name, round(cos(radians(hub_def.deg))*720)::int, round(sin(radians(hub_def.deg))*720)::int)
    returning id into hub_id_var;

    for b in 1..5 loop
      branch_title := branch_titles[b];
      branch_angle := hub_def.deg + arc_offsets[b];

      insert into branches (user_id, hub_id, title) values (p_user_id, hub_id_var, branch_title)
        returning id into branch_id_var;

      icon_cursor := icon_cursor + 1;
      insert into skills (user_id, hub_id, branch_id, name, description, icon, angle, radius, status)
        values (p_user_id, hub_id_var, branch_id_var, 'Skill ' || b || '.1', 'Placeholder — clique em editar pra trocar pelo nome real.', icon_pool[1 + (icon_cursor % array_length(icon_pool,1))], branch_angle, 130, 'available')
        returning id into root_id;

      icon_cursor := icon_cursor + 1;
      insert into skills (user_id, hub_id, branch_id, name, description, icon, angle, radius, status)
        values (p_user_id, hub_id_var, branch_id_var, 'Skill ' || b || '.2', 'Placeholder — clique em editar pra trocar pelo nome real.', icon_pool[1 + (icon_cursor % array_length(icon_pool,1))], branch_angle, 250, 'locked')
        returning id into mid_id;
      insert into connections (user_id, source_id, target_id) values (p_user_id, root_id, mid_id);

      if b % 2 = 1 then
        icon_cursor := icon_cursor + 1;
        insert into skills (user_id, hub_id, branch_id, name, description, icon, angle, radius, status)
          values (p_user_id, hub_id_var, branch_id_var, 'Skill ' || b || '.3a', 'Placeholder — clique em editar pra trocar pelo nome real.', icon_pool[1 + (icon_cursor % array_length(icon_pool,1))], branch_angle - 16, 370, 'locked')
          returning id into leaf_id;
        insert into connections (user_id, source_id, target_id) values (p_user_id, mid_id, leaf_id);

        icon_cursor := icon_cursor + 1;
        insert into skills (user_id, hub_id, branch_id, name, description, icon, angle, radius, status)
          values (p_user_id, hub_id_var, branch_id_var, 'Skill ' || b || '.3b', 'Placeholder — clique em editar pra trocar pelo nome real.', icon_pool[1 + (icon_cursor % array_length(icon_pool,1))], branch_angle + 16, 370, 'locked')
          returning id into leaf_id;
        insert into connections (user_id, source_id, target_id) values (p_user_id, mid_id, leaf_id);
      else
        icon_cursor := icon_cursor + 1;
        insert into skills (user_id, hub_id, branch_id, name, description, icon, angle, radius, status)
          values (p_user_id, hub_id_var, branch_id_var, 'Skill ' || b || '.3', 'Placeholder — clique em editar pra trocar pelo nome real.', icon_pool[1 + (icon_cursor % array_length(icon_pool,1))], branch_angle, 370, 'locked')
          returning id into leaf_id;
        insert into connections (user_id, source_id, target_id) values (p_user_id, mid_id, leaf_id);
      end if;
    end loop;
  end loop;

  insert into user_preferences (user_id) values (p_user_id)
    on conflict (user_id) do nothing;
end;
$$ language plpgsql security definer;
