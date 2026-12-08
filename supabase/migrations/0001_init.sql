-- Jaft V1 : schéma initial (un seul utilisateur, RLS par propriétaire)

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  key text not null,               -- nom normalisé (minuscules, sans accents, espaces réduits)
  parent_id uuid references public.categories (id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index categories_owner_parent_key on public.categories (owner_id, coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), key);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in ('youtube','spotify','reddit','soundcloud','instagram','web')),
  url text not null,
  normalized_url text not null,
  platform_id text,
  title text,
  description text,
  thumbnail text,
  author text,
  media_type text not null default 'other' check (media_type in ('video','music','post','article','other')),
  shared_text text,
  tags text[] not null default '{}',
  captured_at timestamptz not null default now(),
  capture_origin text not null check (capture_origin in ('sync','extension','shortcut')),
  last_viewed_at timestamptz,
  classification_status text not null default 'pending' check (classification_status in ('pending','done','failed')),
  classification_attempts int not null default 0,
  raw jsonb,
  created_at timestamptz not null default now()
);
create unique index items_owner_normalized_url on public.items (owner_id, normalized_url);
create index items_owner_captured on public.items (owner_id, captured_at desc);
create index items_pending on public.items (classification_status) where classification_status = 'pending';

create table public.item_categories (
  item_id uuid not null references public.items (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  confidence real,
  primary key (item_id, category_id)
);

create table public.connections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  provider text not null check (provider in ('youtube','spotify','reddit','soundcloud')),
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  cursor jsonb not null default '{}',
  status text not null default 'ok' check (status in ('ok','needs_reauth')),
  last_sync_at timestamptz,
  unique (owner_id, provider)
);

alter table public.categories enable row level security;
alter table public.items enable row level security;
alter table public.item_categories enable row level security;
alter table public.connections enable row level security;

create policy "owner" on public.categories for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner" on public.items for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner" on public.item_categories for all
  using (exists (select 1 from public.items i where i.id = item_id and i.owner_id = auth.uid()))
  with check (exists (select 1 from public.items i where i.id = item_id and i.owner_id = auth.uid()));
-- connections : jetons OAuth, lisibles seulement par le serveur (clé service) — aucune policy pour les clients.
