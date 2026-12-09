-- Send a Call, December rules: a gift holds 1 to 3 pieces, the link goes by text, and the daily job
-- needs the send, reminder, nudge and credit dates. Rows from 0001 move their one piece into pieces.
do $$
begin
  alter table calls add column if not exists pieces jsonb;
  alter table calls add column if not exists recipient_phone text not null default '';
  alter table calls add column if not exists sent_at timestamptz;
  alter table calls add column if not exists order_id text not null default '';
  alter table calls add column if not exists paid_cents integer not null default 0;
  alter table calls add column if not exists delivered_at timestamptz;
  alter table calls add column if not exists reminded_at timestamptz;
  alter table calls add column if not exists nudged_at timestamptz;
  alter table calls add column if not exists credit jsonb;
  if exists (select 1 from information_schema.columns where table_name = 'calls' and column_name = 'slug') then
    update calls set pieces = jsonb_build_array(jsonb_build_object('slug', slug, 'colorway', colorway)) where pieces is null;
    update calls set claim = jsonb_set(claim - 'size', '{sizes}', jsonb_build_array(claim -> 'size')) where claim ? 'size';
    alter table calls drop column slug;
    alter table calls drop column colorway;
  end if;
  alter table calls alter column pieces set not null;
end $$;
