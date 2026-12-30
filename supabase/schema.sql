-- ============================================================
-- WGAME Portal — Production Supabase PostgreSQL Schema
-- ============================================================

-- 1. Users (managed by WGAME server-side signed sessions)
create table if not exists public.wgame_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  username text not null unique,
  password_hash text not null,
  bio text not null default '',
  avatar_url text,
  banner_url text,
  avatar_color text not null default '#C6FF00',
  role text not null default 'player' check (role in ('player', 'admin')),
  created_at timestamptz not null default now()
);

-- 2. Games
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  short_description text not null default '',
  description text not null default '',
  controls_guide text not null default '',
  category text not null default 'Action',
  tags text[] not null default '{}',
  thumbnail_url text not null default '/demo-thumb.svg',
  storage_base_path text not null,
  entry_file text not null default 'index.html',
  version text not null default '1.0.0',
  aspect_ratio text not null default '16:9' check (aspect_ratio in ('16:9', '9:16', '4:3', '1:1')),
  status text not null default 'published' check (status in ('draft', 'published', 'hidden')),
  play_count integer not null default 0,
  avg_rating numeric(4,2) not null default 0,
  review_count integer not null default 0,
  max_score_limit bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_games_status_created on public.games(status, created_at desc);
create index if not exists idx_games_category on public.games(category);

-- 3. Favorites
create table if not exists public.favorites (
  user_id uuid not null references public.wgame_users(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

-- 4. Play History & Playtime
create table if not exists public.play_history (
  user_id uuid not null references public.wgame_users(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  play_count integer not null default 1,
  play_time_seconds integer not null default 0,
  last_played_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

-- 5. Reviews & Ratings
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.wgame_users(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  username text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id)
);

create index if not exists idx_reviews_game on public.reviews(game_id, created_at desc);

-- 6. Leaderboard Scores
create table if not exists public.leaderboard_scores (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null references public.wgame_users(id) on delete cascade,
  username text not null,
  score bigint not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_leaderboard_game_score on public.leaderboard_scores(game_id, score desc);

-- 7. Cloud Saves
create table if not exists public.cloud_saves (
  user_id uuid not null references public.wgame_users(id) on delete cascade,
  game_id uuid not null references public.games(id) on delete cascade,
  save_data jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

-- 8. Cross-Game Rewards Catalog
create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text not null default '',
  type text not null default 'in_game_item' check (type in ('in_game_item', 'avatar_badge', 'giftcode')),
  points_cost integer not null check (points_cost >= 0),
  min_level integer not null default 1 check (min_level >= 1),
  icon_emoji text not null default '🎁',
  game_scope text not null default 'all',
  stock integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 9. Wallet Transactions (W-Points ledger)
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.wgame_users(id) on delete cascade,
  amount integer not null,
  reason text not null,
  game_id uuid references public.games(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_wallet_user_created on public.wallet_transactions(user_id, created_at desc);

-- 10. User Cross-Game Inventory
create table if not exists public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.wgame_users(id) on delete cascade,
  reward_id uuid not null references public.rewards(id) on delete cascade,
  code text not null,
  title text not null,
  type text not null,
  icon_emoji text not null default '🎁',
  quantity integer not null default 1 check (quantity >= 0),
  claimed_code text,
  acquired_at timestamptz not null default now()
);

create index if not exists idx_inventory_user on public.user_inventory(user_id);

-- Lock down direct public PostgREST access (all reads/writes go through Next.js server with service_role)
alter table public.wgame_users enable row level security;
alter table public.games enable row level security;
alter table public.favorites enable row level security;
alter table public.play_history enable row level security;
alter table public.reviews enable row level security;
alter table public.leaderboard_scores enable row level security;
alter table public.cloud_saves enable row level security;
alter table public.rewards enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.user_inventory enable row level security;

-- Seed default cross-game rewards
insert into public.rewards (code, title, description, type, points_cost, min_level, icon_emoji, game_scope, stock)
values
  ('skin_golden_ship', 'Skin Tàu Hoàng Kim (All Games)', 'Mở khóa skin màu vàng ánh kim trong Neon Dodge và mọi game Unity có tích hợp WGAME SDK.', 'in_game_item', 100, 1, '🚀', 'all', null),
  ('boost_double_score', 'Vé x2 Điểm Khởi Đầu', 'Vật phẩm tiêu hao dùng trong game để nhân đôi điểm thưởng ở ván tiếp theo.', 'in_game_item', 60, 1, '⚡', 'all', null),
  ('badge_arcade_legend', 'Danh hiệu Chiến Thần Arcade', 'Danh hiệu đặc quyền mở khóa từ cấp LV.2, hiển thị trên hồ sơ cá nhân của bạn.', 'avatar_badge', 150, 2, '👑', 'all', null),
  ('giftcode_vip_starter', 'Giftcode VIP Starter Pack', 'Tự động cấp 1 mã quà tặng duy nhất (WGAME-XXXX-XXXX) để dùng trong sự kiện hoặc đổi quà.', 'giftcode', 200, 1, '🎁', 'all', 50)
on conflict (code) do nothing;
