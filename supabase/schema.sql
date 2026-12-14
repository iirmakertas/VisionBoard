-- =====================================================================
--  Zaman Kapsülü Vision Board — Supabase Şeması
--  Supabase Dashboard > SQL Editor içinde tamamını tek seferde çalıştırın.
--  (Tekrar çalıştırılabilir / idempotent olacak şekilde yazılmıştır.)
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1) TABLOLAR
-- ---------------------------------------------------------------------
create table if not exists public.boards (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  title            text not null default '2027 Vision Board',
  background_style text not null default 'paper',
  canvas_json      jsonb not null default '{"items": []}'::jsonb,
  is_locked        boolean not null default false,
  unlock_date      timestamptz,
  locked_card_url  text,
  created_at       timestamptz not null default now(),
  -- MVP: her kullanıcının tek bir panosu vardır
  constraint boards_user_unique unique (user_id)
);

create table if not exists public.wishes (
  id           uuid primary key default gen_random_uuid(),
  board_id     uuid not null references public.boards(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  content      text not null check (char_length(content) between 1 and 200),
  is_completed boolean not null default false,
  created_at   timestamptz not null default now()
);

create index if not exists wishes_board_id_idx on public.wishes(board_id);
create index if not exists wishes_user_id_idx  on public.wishes(user_id);

-- ---------------------------------------------------------------------
-- 2) SÜTUN SEVİYESİ GİZLİLİK
--    canvas_json doğrudan SELECT edilemez. İçerik yalnızca
--    get_my_board() fonksiyonu üzerinden, pano açıkken döner.
-- ---------------------------------------------------------------------
revoke select on public.boards from anon, authenticated;
grant  select (id, user_id, title, background_style, is_locked, unlock_date, locked_card_url, created_at)
  on public.boards to authenticated;
grant insert, update, delete on public.boards to authenticated;
grant select, insert, update, delete on public.wishes to authenticated;

-- ---------------------------------------------------------------------
-- 3) ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.boards enable row level security;
alter table public.wishes enable row level security;

-- Yardımcı: pano "açık" mı? (kilitli değil ya da açılış tarihi geçti)
create or replace function public.board_is_open(p_board_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.boards b
    where b.id = p_board_id
      and b.user_id = auth.uid()
      and (b.is_locked = false or now() >= b.unlock_date)
  );
$$;

-- BOARDS ---------------------------------------------------------------
drop policy if exists "boards_select_own" on public.boards;
create policy "boards_select_own" on public.boards
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "boards_insert_own" on public.boards;
create policy "boards_insert_own" on public.boards
  for insert to authenticated
  with check (user_id = auth.uid() and is_locked = false);

-- Kilitli ve süresi dolmamış pano hiçbir şekilde güncellenemez
drop policy if exists "boards_update_own_unlocked" on public.boards;
create policy "boards_update_own_unlocked" on public.boards
  for update to authenticated
  using (user_id = auth.uid() and (is_locked = false or now() >= unlock_date))
  with check (user_id = auth.uid());

drop policy if exists "boards_delete_own_unlocked" on public.boards;
create policy "boards_delete_own_unlocked" on public.boards
  for delete to authenticated
  using (user_id = auth.uid() and is_locked = false);

-- WISHES ---------------------------------------------------------------
-- Kilitli panonun dilekleri okunamaz / eklenemez / değiştirilemez / silinemez
drop policy if exists "wishes_select_open" on public.wishes;
create policy "wishes_select_open" on public.wishes
  for select to authenticated
  using (user_id = auth.uid() and public.board_is_open(board_id));

drop policy if exists "wishes_insert_open" on public.wishes;
create policy "wishes_insert_open" on public.wishes
  for insert to authenticated
  with check (user_id = auth.uid() and public.board_is_open(board_id));

drop policy if exists "wishes_update_open" on public.wishes;
create policy "wishes_update_open" on public.wishes
  for update to authenticated
  using (user_id = auth.uid() and public.board_is_open(board_id))
  with check (user_id = auth.uid() and public.board_is_open(board_id));

drop policy if exists "wishes_delete_open" on public.wishes;
create policy "wishes_delete_open" on public.wishes
  for delete to authenticated
  using (user_id = auth.uid() and public.board_is_open(board_id));

-- ---------------------------------------------------------------------
-- 4) TETİKLEYİCİ: Kilit kurallarını sunucuda zorla
--    - Kilitlenirken unlock_date her zaman 2027-12-31 olarak sabitlenir
--      (istemci daha erken bir tarih gönderemez).
--    - Kilit asla geri alınamaz, açılış tarihi değiştirilemez.
--    - Kilitliyken canvas_json güncellenemez (RLS'e ek güvence).
-- ---------------------------------------------------------------------
create or replace function public.enforce_board_lock()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.is_locked := false;
    new.unlock_date := null;
    return new;
  end if;

  -- Daha önce kilitlenmiş pano
  if old.is_locked then
    if new.is_locked = false then
      raise exception 'Kilitli pano tekrar açılamaz.';
    end if;
    if new.unlock_date is distinct from old.unlock_date then
      raise exception 'Açılış tarihi değiştirilemez.';
    end if;
    if now() < old.unlock_date and (
         new.canvas_json is distinct from old.canvas_json
      or new.background_style is distinct from old.background_style
      or new.locked_card_url is distinct from old.locked_card_url
      or new.title is distinct from old.title
    ) then
      raise exception 'Pano 31 Aralık 2027''ye kadar kilitli.';
    end if;
  end if;

  -- İlk kez kilitleniyor
  if new.is_locked and not old.is_locked then
    new.unlock_date := '2027-12-31T00:00:00Z'::timestamptz;
  end if;

  new.user_id := old.user_id;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists trg_enforce_board_lock on public.boards;
create trigger trg_enforce_board_lock
  before insert or update on public.boards
  for each row execute function public.enforce_board_lock();

-- ---------------------------------------------------------------------
-- 5) RPC: Kullanıcının panosunu güvenli şekilde getir
--    Kilitliyken canvas_json = null ve wishes = [] döner, yalnızca
--    dilek SAYISI görünür.
-- ---------------------------------------------------------------------
create or replace function public.get_my_board()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  b public.boards;
  v_open boolean;
begin
  select * into b from public.boards where user_id = auth.uid() limit 1;
  if not found then
    return null;
  end if;

  v_open := (b.is_locked = false) or (now() >= b.unlock_date);

  return jsonb_build_object(
    'id', b.id,
    'title', b.title,
    'background_style', b.background_style,
    'is_locked', b.is_locked,
    'unlock_date', b.unlock_date,
    'locked_card_url', b.locked_card_url,
    'created_at', b.created_at,
    'is_open', v_open,
    'wish_count', (select count(*) from public.wishes w where w.board_id = b.id),
    'canvas_json', case when v_open then b.canvas_json else null end,
    'wishes', case when v_open then coalesce((
        select jsonb_agg(jsonb_build_object(
                 'id', w.id, 'content', w.content,
                 'is_completed', w.is_completed, 'created_at', w.created_at
               ) order by w.created_at)
        from public.wishes w where w.board_id = b.id
      ), '[]'::jsonb) else '[]'::jsonb end
  );
end;
$$;

revoke all on function public.get_my_board() from public, anon;
grant execute on function public.get_my_board() to authenticated;
revoke all on function public.board_is_open(uuid) from public, anon;
grant execute on function public.board_is_open(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 6) STORAGE: board-images bucket'ı
--    Herkese açık okuma (Konva görselleri CORS ile yükleyebilsin),
--    yazma yalnızca kullanıcının kendi klasörüne: {user_id}/...
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-images', 'board-images', true, 2097152,
        array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "board_images_public_read" on storage.objects;
create policy "board_images_public_read" on storage.objects
  for select
  using (bucket_id = 'board-images');

drop policy if exists "board_images_insert_own" on storage.objects;
create policy "board_images_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'board-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "board_images_update_own" on storage.objects;
create policy "board_images_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'board-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "board_images_delete_own" on storage.objects;
create policy "board_images_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'board-images' and (storage.foldername(name))[1] = auth.uid()::text);
