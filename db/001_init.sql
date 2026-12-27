-- Accounts (these four tables and "rateLimit" belong to Better Auth)
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" boolean not null, "image" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);
create table "session" ("id" text not null primary key, "expiresAt" timestamptz not null, "token" text not null unique, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);
create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null);
create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" timestamptz not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);
create table "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);
create index "session_userId_idx" on "session" ("userId");
create index "account_userId_idx" on "account" ("userId");
create index "verification_identifier_idx" on "verification" ("identifier");

-- Past searches. data holds the whole board.
create table board (
  user_id text not null references "user" ("id") on delete cascade,
  id text not null,
  topic text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index board_recent on board (user_id, created_at desc);

-- Viral videos turned into fill-in-the-blank scripts
create table template (
  user_id text not null references "user" ("id") on delete cascade,
  id text not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- The editing style each person wants every video to keep
create table preference (
  user_id text primary key references "user" ("id") on delete cascade,
  style text not null default ''
);

-- What each person used, for the monthly limits
create table usage (
  id bigint generated always as identity primary key,
  user_id text not null references "user" ("id") on delete cascade,
  kind text not null check (kind in ('search', 'write')),
  credits integer not null default 0,
  created_at timestamptz not null default now()
);
create index usage_month on usage (user_id, kind, created_at);

-- Shared caches, so the same creator or video isn't paid for twice
create table creator (
  plat text not null,
  handle text not null,
  followers bigint not null,
  checked_at timestamptz not null default now(),
  primary key (plat, handle)
);
create table transcript (
  url text primary key,
  parts jsonb not null,
  created_at timestamptz not null default now()
);
