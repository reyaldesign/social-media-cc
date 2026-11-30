-- Idempotent: runs on first boot of a fresh volume, and can be re-applied any time.
create table if not exists accounts (
  id         serial primary key,
  name       text not null,
  niche      text not null default '',
  tt         text,
  ig         text,
  yt         text,
  hashtags   text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- One row per Metricool login (user id + API token). The token is stored encrypted.
create table if not exists connections (
  id         serial primary key,
  label      text not null,
  user_id    text not null,
  token_enc  text not null,
  created_at timestamptz not null default now()
);

-- An account maps to one Metricool brand (blogId) under a connection.
alter table accounts add column if not exists connection_id int references connections(id) on delete set null;
alter table accounts add column if not exists blog_id text;
create unique index if not exists accounts_brand_uq on accounts (connection_id, blog_id);

-- Daily time series in our own names, so pages never depend on Metricool's metric names.
-- metric: followers | views | visits | posts | gained | lost
create table if not exists metrics (
  account_id int  not null references accounts(id) on delete cascade,
  network    text not null,
  metric     text not null,
  day        date not null,
  value      double precision not null,
  primary key (account_id, network, metric, day)
);

-- One row per published post/reel/video. Images are only stored when the URL is stable (TikTok, YouTube):
-- Facebook and Instagram image links expire after a few days.
create table if not exists posts (
  account_id   int  not null references accounts(id) on delete cascade,
  network      text not null,
  url          text not null,
  kind         text,
  published_at timestamp not null,
  caption      text not null default '',
  image        text,
  views        int,
  reach        int,
  likes        int,
  comments     int,
  shares       int,
  saves        int,
  primary key (account_id, network, url)
);
create index if not exists posts_account_date on posts (account_id, published_at desc);

-- Client share links. The numbers are frozen at creation (snapshot), so a sent report never changes.
-- The token is the secret in the URL: 192 random bits, checked against revoked_at and expires_at on every view.
create table if not exists reports (
  token      text primary key,
  account_id int  not null references accounts(id) on delete cascade,
  days       int  not null,
  snapshot   jsonb not null,
  created_by text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);
create index if not exists reports_account on reports (account_id, created_at desc);

-- Brand picture (Metricool-hosted) and the Metricool role we hold on the brand, shown in the brand picker.
alter table accounts add column if not exists image text;
alter table accounts add column if not exists role text;
