-- Send a Call gifts. A pending Call has no token_hash or expires_at until payment confirms.
create table if not exists calls (
  id uuid primary key,
  tier text not null,
  slug text not null,
  colorway text not null,
  sender_name text not null,
  sender_email text not null,
  recipient_name text not null,
  recipient_email text not null,
  note text not null,
  token_hash text unique,
  status text not null check (status in ('pending', 'sent', 'claimed', 'expired')),
  created_at timestamptz not null,
  expires_at timestamptz,
  claim jsonb
);
