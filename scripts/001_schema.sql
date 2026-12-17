-- 1465 ARENA: схема базы данных, RLS и серверные функции
begin;

-- =========================================================
-- ТАБЛИЦЫ
-- =========================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  nickname text check (char_length(nickname) between 1 and 32),
  player_id text check (player_id ~ '^[0-9]{5,12}$'),
  country text check (char_length(country) <= 40),
  game_role text check (game_role in ('rifler','sniper','entry','support','lurker','igl')),
  bio text check (char_length(bio) <= 300),
  avatar_url text check (avatar_url ~ '^https://' and char_length(avatar_url) <= 600),
  is_admin boolean not null default false,
  is_banned boolean not null default false,
  wins integer not null default 0,
  losses integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index profiles_username_lower_idx on public.profiles (lower(username));

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 32),
  tag text not null check (tag ~ '^[A-Za-z0-9]{2,5}$'),
  description text check (char_length(description) <= 500),
  logo_url text check (logo_url ~ '^https://' and char_length(logo_url) <= 600),
  captain_id uuid not null references public.profiles(id) on delete cascade,
  wins integer not null default 0,
  losses integer not null default 0,
  tournaments_won integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index teams_name_lower_idx on public.teams (lower(name));

create table public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'player' check (role in ('captain','player','substitute')),
  status text not null default 'invited' check (status in ('invited','active')),
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
create unique index team_members_one_active_idx on public.team_members (user_id) where status = 'active';

create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 80),
  description text check (char_length(description) <= 2000),
  rules text check (char_length(rules) <= 5000),
  banner_url text check (banner_url ~ '^https://' and char_length(banner_url) <= 600),
  game_mode text not null default 'Defuse 5x5' check (char_length(game_mode) between 2 and 40),
  format text not null check (format in ('single_elimination','double_elimination','round_robin')),
  status text not null default 'registration' check (status in ('upcoming','registration','ongoing','finished','cancelled')),
  prize text check (char_length(prize) <= 100),
  max_teams integer not null check (max_teams between 2 and 64),
  start_date timestamptz not null,
  registration_deadline timestamptz not null,
  winner_team_id uuid references public.teams(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (registration_deadline <= start_date)
);

create table public.tournament_registrations (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  registered_by uuid references public.profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  roster jsonb not null default '[]'::jsonb,
  rules_accepted boolean not null check (rules_accepted),
  created_at timestamptz not null default now(),
  unique (tournament_id, team_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  bracket text not null default 'upper' check (bracket in ('upper','lower','grand_final','group')),
  round integer not null check (round >= 1),
  position integer not null check (position >= 0),
  team1_id uuid references public.teams(id) on delete set null,
  team2_id uuid references public.teams(id) on delete set null,
  score1 integer check (score1 >= 0),
  score2 integer check (score2 >= 0),
  winner_id uuid references public.teams(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','scheduled','live','finished')),
  scheduled_at timestamptz,
  next_match_id uuid references public.matches(id) on delete set null deferrable initially deferred,
  next_slot smallint check (next_slot in (1,2)),
  loser_next_match_id uuid references public.matches(id) on delete set null deferrable initially deferred,
  loser_next_slot smallint check (loser_next_slot in (1,2)),
  created_at timestamptz not null default now()
);
create index matches_tournament_idx on public.matches (tournament_id);

create table public.match_results (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null unique references public.matches(id) on delete cascade,
  score1 integer not null check (score1 >= 0),
  score2 integer not null check (score2 >= 0),
  winner_id uuid references public.teams(id) on delete set null,
  confirmed_by uuid references public.profiles(id) on delete set null,
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- =========================================================
-- ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
-- =========================================================

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false)
$$;

create or replace function public.is_team_captain(p_team_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.teams t where t.id = p_team_id and t.captain_id = auth.uid())
$$;

create or replace function public.notify_user(p_user uuid, p_type text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, link)
  values (p_user, p_type, p_title, p_body, p_link)
$$;

create or replace function public.notify_team(p_team uuid, p_type text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, type, title, body, link)
  select tm.user_id, p_type, p_title, p_body, p_link
  from public.team_members tm
  where tm.team_id = p_team and tm.status = 'active'
$$;

create or replace function public.require_active_user()
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Требуется авторизация'; end if;
  if exists (select 1 from public.profiles where id = v_uid and is_banned) then
    raise exception 'Ваш аккаунт заблокирован';
  end if;
  return v_uid;
end $$;

-- Профиль при регистрации
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_username text := regexp_replace(coalesce(new.raw_user_meta_data ->> 'username', ''), '[^A-Za-z0-9_]', '', 'g');
  v_player_id text := new.raw_user_meta_data ->> 'player_id';
  v_role text := new.raw_user_meta_data ->> 'game_role';
  v_nick text := left(nullif(trim(new.raw_user_meta_data ->> 'nickname'), ''), 32);
begin
  if char_length(v_username) < 3 or char_length(v_username) > 20
     or exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    v_username := 'player_' || substr(replace(new.id::text, '-', ''), 1, 8);
  end if;
  if v_player_id is null or v_player_id !~ '^[0-9]{5,12}$' then v_player_id := null; end if;
  if v_role is null or v_role not in ('rifler','sniper','entry','support','lurker','igl') then v_role := null; end if;

  insert into public.profiles (id, username, nickname, player_id, country, game_role)
  values (new.id, v_username, v_nick, v_player_id,
          left(nullif(trim(new.raw_user_meta_data ->> 'country'), ''), 40), v_role)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- RPC: КОМАНДЫ
-- =========================================================

create or replace function public.create_team(p_name text, p_tag text, p_description text, p_logo_url text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.require_active_user(); v_team uuid;
begin
  if exists (select 1 from public.team_members where user_id = v_uid and status = 'active') then
    raise exception 'Вы уже состоите в команде. Покиньте её, чтобы создать новую';
  end if;
  if exists (select 1 from public.teams where lower(name) = lower(trim(p_name))) then
    raise exception 'Команда с таким названием уже существует';
  end if;
  insert into public.teams (name, tag, description, logo_url, captain_id)
  values (trim(p_name), upper(trim(p_tag)), nullif(trim(p_description), ''), nullif(p_logo_url, ''), v_uid)
  returning id into v_team;
  insert into public.team_members (team_id, user_id, role, status, invited_by)
  values (v_team, v_uid, 'captain', 'active', v_uid);
  delete from public.team_members where user_id = v_uid and status = 'invited';
  return v_team;
end $$;

create or replace function public.team_slot_check(p_team uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_main int; v_subs int;
begin
  select count(*) filter (where role in ('captain','player')),
         count(*) filter (where role = 'substitute')
    into v_main, v_subs
  from public.team_members where team_id = p_team;
  if p_role = 'player' and v_main >= 5 then
    raise exception 'В основном составе уже 5 игроков (включая приглашённых)';
  end if;
  if p_role = 'substitute' and v_subs >= 2 then
    raise exception 'Достигнут лимит запасных игроков (2)';
  end if;
end $$;

create or replace function public.invite_player(p_team_id uuid, p_username text, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.require_active_user(); v_target uuid; v_team_name text;
begin
  if not public.is_team_captain(p_team_id) then raise exception 'Только капитан может приглашать игроков'; end if;
  if p_role not in ('player','substitute') then raise exception 'Недопустимая роль'; end if;
  select id into v_target from public.profiles where lower(username) = lower(trim(p_username));
  if v_target is null then raise exception 'Игрок с таким логином не найден'; end if;
  if v_target = v_uid then raise exception 'Нельзя пригласить самого себя'; end if;
  if exists (select 1 from public.team_members where user_id = v_target and status = 'active') then
    raise exception 'Игрок уже состоит в команде';
  end if;
  if exists (select 1 from public.team_members where team_id = p_team_id and user_id = v_target) then
    raise exception 'Игрок уже приглашён';
  end if;
  perform public.team_slot_check(p_team_id, p_role);
  insert into public.team_members (team_id, user_id, role, status, invited_by)
  values (p_team_id, v_target, p_role, 'invited', v_uid);
  select name into v_team_name from public.teams where id = p_team_id;
  perform public.notify_user(v_target, 'team_invite', 'Приглашение в команду',
    'Команда «' || v_team_name || '» приглашает вас в состав', '/dashboard');
end $$;

create or replace function public.respond_invite(p_team_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.require_active_user(); v_row public.team_members; v_main int; v_subs int;
        v_captain uuid; v_username text;
begin
  select * into v_row from public.team_members
   where team_id = p_team_id and user_id = v_uid and status = 'invited' for update;
  if not found then raise exception 'Приглашение не найдено'; end if;
  select captain_id into v_captain from public.teams where id = p_team_id;
  select username into v_username from public.profiles where id = v_uid;
  if not p_accept then
    delete from public.team_members where team_id = p_team_id and user_id = v_uid;
    perform public.notify_user(v_captain, 'team_update', 'Приглашение отклонено',
      v_username || ' отклонил приглашение в команду', '/teams/' || p_team_id);
    return;
  end if;
  if exists (select 1 from public.team_members where user_id = v_uid and status = 'active') then
    raise exception 'Вы уже состоите в команде';
  end if;
  select count(*) filter (where role in ('captain','player')),
         count(*) filter (where role = 'substitute')
    into v_main, v_subs
  from public.team_members where team_id = p_team_id and status = 'active';
  if v_row.role = 'player' and v_main >= 5 then raise exception 'Основной состав уже заполнен'; end if;
  if v_row.role = 'substitute' and v_subs >= 2 then raise exception 'Лимит запасных уже достигнут'; end if;
  update public.team_members set status = 'active' where team_id = p_team_id and user_id = v_uid;
  delete from public.team_members where user_id = v_uid and status = 'invited';
  perform public.notify_user(v_captain, 'team_update', 'Новый игрок в команде',
    v_username || ' принял приглашение в команду', '/teams/' || p_team_id);
end $$;

create or replace function public.set_member_role(p_team_id uuid, p_user_id uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_current text; v_main int; v_subs int;
begin
  perform public.require_active_user();
  if not public.is_team_captain(p_team_id) then raise exception 'Только капитан может менять роли'; end if;
  if p_role not in ('player','substitute') then raise exception 'Недопустимая роль'; end if;
  select role into v_current from public.team_members where team_id = p_team_id and user_id = p_user_id;
  if v_current is null then raise exception 'Игрок не найден в команде'; end if;
  if v_current = 'captain' then raise exception 'Чтобы сменить роль капитана, передайте капитанство'; end if;
  if v_current = p_role then return; end if;
  select count(*) filter (where role in ('captain','player')),
         count(*) filter (where role = 'substitute')
    into v_main, v_subs
  from public.team_members where team_id = p_team_id;
  if p_role = 'player' and v_main >= 5 then raise exception 'В основном составе уже 5 игроков'; end if;
  if p_role = 'substitute' and v_subs >= 2 then raise exception 'Достигнут лимит запасных (2)'; end if;
  update public.team_members set role = p_role where team_id = p_team_id and user_id = p_user_id;
end $$;

create or replace function public.transfer_captain(p_team_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_old uuid; v_target_role text; v_team_name text;
begin
  perform public.require_active_user();
  if not (public.is_team_captain(p_team_id) or public.is_admin()) then
    raise exception 'Только капитан может назначить нового капитана';
  end if;
  select captain_id, name into v_old, v_team_name from public.teams where id = p_team_id for update;
  select role into v_target_role from public.team_members
   where team_id = p_team_id and user_id = p_user_id and status = 'active';
  if v_target_role is null then raise exception 'Игрок должен быть активным участником команды'; end if;
  if p_user_id = v_old then return; end if;
  update public.team_members set role = v_target_role where team_id = p_team_id and user_id = v_old;
  update public.team_members set role = 'captain' where team_id = p_team_id and user_id = p_user_id;
  update public.teams set captain_id = p_user_id where id = p_team_id;
  perform public.notify_user(p_user_id, 'team_update', 'Вы назначены капитаном',
    'Теперь вы капитан команды «' || v_team_name || '»', '/teams/' || p_team_id);
end $$;

create or replace function public.on_team_member_removed()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_team_name text;
begin
  if old.status = 'active' and old.role <> 'captain' and auth.uid() is not null and auth.uid() <> old.user_id then
    select name into v_team_name from public.teams where id = old.team_id;
    if v_team_name is not null then
      perform public.notify_user(old.user_id, 'team_update', 'Вы исключены из команды',
        'Капитан исключил вас из команды «' || v_team_name || '»', '/teams');
    end if;
  end if;
  return old;
end $$;
create trigger team_member_removed after delete on public.team_members
  for each row execute function public.on_team_member_removed();

-- =========================================================
-- RPC: ТУРНИРЫ
-- =========================================================

create or replace function public.register_team(p_tournament_id uuid, p_team_id uuid, p_rules_accepted boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := public.require_active_user(); v_t public.tournaments; v_count int; v_main int;
        v_missing text; v_roster jsonb; v_id uuid;
begin
  if not public.is_team_captain(p_team_id) then raise exception 'Регистрировать команду может только капитан'; end if;
  if not coalesce(p_rules_accepted, false) then raise exception 'Необходимо принять правила турнира'; end if;
  select * into v_t from public.tournaments where id = p_tournament_id for update;
  if not found then raise exception 'Турнир не найден'; end if;
  if v_t.status <> 'registration' then raise exception 'Регистрация на турнир закрыта'; end if;
  if now() >= v_t.registration_deadline then raise exception 'Срок регистрации истёк'; end if;
  if exists (select 1 from public.tournament_registrations where tournament_id = p_tournament_id and team_id = p_team_id) then
    raise exception 'Команда уже зарегистрирована на этот турнир';
  end if;
  select count(*) into v_count from public.tournament_registrations
   where tournament_id = p_tournament_id and status in ('pending','approved');
  if v_count >= v_t.max_teams then raise exception 'Все места на турнире заняты'; end if;

  select count(*) into v_main from public.team_members
   where team_id = p_team_id and status = 'active' and role in ('captain','player');
  if v_main < 5 then raise exception 'В основном составе должно быть 5 игроков (сейчас %)', v_main; end if;

  select string_agg(p.username, ', ') into v_missing
  from public.team_members tm join public.profiles p on p.id = tm.user_id
  where tm.team_id = p_team_id and tm.status = 'active' and (p.nickname is null or p.player_id is null);
  if v_missing is not null then
    raise exception 'У игроков не заполнены игровой ник или ID: %', v_missing;
  end if;
  if exists (select 1 from public.team_members tm join public.profiles p on p.id = tm.user_id
             where tm.team_id = p_team_id and tm.status = 'active' and p.is_banned) then
    raise exception 'В составе есть заблокированный игрок';
  end if;

  select jsonb_agg(jsonb_build_object(
           'user_id', p.id, 'username', p.username, 'nickname', p.nickname,
           'player_id', p.player_id, 'role', tm.role)
         order by case tm.role when 'captain' then 0 when 'player' then 1 else 2 end)
    into v_roster
  from public.team_members tm join public.profiles p on p.id = tm.user_id
  where tm.team_id = p_team_id and tm.status = 'active';

  insert into public.tournament_registrations (tournament_id, team_id, registered_by, roster, rules_accepted)
  values (p_tournament_id, p_team_id, v_uid, v_roster, true) returning id into v_id;

  perform public.notify_team(p_team_id, 'registration', 'Заявка на турнир отправлена',
    'Команда зарегистрирована на «' || v_t.title || '». Ожидайте подтверждения администратора.',
    '/tournaments/' || p_tournament_id);
  return v_id;
end $$;

create or replace function public.on_registration_status()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_title text;
begin
  if new.status is distinct from old.status then
    select title into v_title from public.tournaments where id = new.tournament_id;
    if new.status = 'approved' then
      perform public.notify_team(new.team_id, 'registration_approved', 'Заявка одобрена',
        'Ваша команда допущена к турниру «' || v_title || '»', '/tournaments/' || new.tournament_id);
    elsif new.status = 'rejected' then
      perform public.notify_team(new.team_id, 'registration_rejected', 'Заявка отклонена',
        'Заявка на турнир «' || v_title || '» отклонена администратором', '/tournaments/' || new.tournament_id);
    end if;
  end if;
  return new;
end $$;
create trigger registration_status_changed after update on public.tournament_registrations
  for each row execute function public.on_registration_status();

create or replace function public.on_tournament_updated()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r record; v_msg text;
begin
  if new.status is distinct from old.status or new.start_date is distinct from old.start_date
     or new.registration_deadline is distinct from old.registration_deadline then
    v_msg := case
      when new.status is distinct from old.status then 'Статус турнира изменён: ' ||
        case new.status when 'upcoming' then 'скоро' when 'registration' then 'регистрация открыта'
          when 'ongoing' then 'турнир начался' when 'finished' then 'турнир завершён' else 'турнир отменён' end
      else 'Изменены даты турнира. Проверьте расписание.' end;
    for r in select team_id from public.tournament_registrations
             where tournament_id = new.id and status in ('pending','approved') loop
      perform public.notify_team(r.team_id, 'tournament_update', 'Обновление турнира «' || new.title || '»',
        v_msg, '/tournaments/' || new.id);
    end loop;
  end if;
  return new;
end $$;
create trigger tournament_updated after update on public.tournaments
  for each row execute function public.on_tournament_updated();

create or replace function public.on_match_scheduled()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_title text; v_body text;
begin
  if new.scheduled_at is not null and new.scheduled_at is distinct from old.scheduled_at then
    select title into v_title from public.tournaments where id = new.tournament_id;
    v_body := 'Матч турнира «' || v_title || '» назначен на ' ||
      to_char(new.scheduled_at at time zone 'Europe/Moscow', 'DD.MM.YYYY HH24:MI') || ' (МСК)';
    if new.team1_id is not null then
      perform public.notify_team(new.team1_id, 'match_schedule', 'Назначен матч', v_body, '/tournaments/' || new.tournament_id);
    end if;
    if new.team2_id is not null then
      perform public.notify_team(new.team2_id, 'match_schedule', 'Назначен матч', v_body, '/tournaments/' || new.tournament_id);
    end if;
  end if;
  return new;
end $$;
create trigger match_scheduled after update on public.matches
  for each row execute function public.on_match_scheduled();

-- Подтверждение результата матча (только администратор)
create or replace function public.confirm_match_result(p_match_id uuid, p_score1 int, p_score2 int, p_notes text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); m public.matches; t public.tournaments;
        v_winner uuid; v_loser uuid; v_champion uuid; v_body text;
begin
  if not public.is_admin() then raise exception 'Только администратор может подтверждать результаты'; end if;
  select * into m from public.matches where id = p_match_id for update;
  if not found then raise exception 'Матч не найден'; end if;
  if m.status = 'finished' then raise exception 'Результат матча уже подтверждён'; end if;
  if m.team1_id is null or m.team2_id is null then raise exception 'В матче ещё не определены обе команды'; end if;
  if p_score1 is null or p_score2 is null or p_score1 < 0 or p_score2 < 0 or p_score1 > 99 or p_score2 > 99 then
    raise exception 'Некорректный счёт';
  end if;
  if p_score1 = p_score2 then raise exception 'Ничья недопустима — должен быть определён победитель'; end if;
  select * into t from public.tournaments where id = m.tournament_id for update;

  if p_score1 > p_score2 then v_winner := m.team1_id; v_loser := m.team2_id;
  else v_winner := m.team2_id; v_loser := m.team1_id; end if;

  update public.matches set score1 = p_score1, score2 = p_score2, winner_id = v_winner, status = 'finished'
   where id = m.id;
  insert into public.match_results (match_id, score1, score2, winner_id, confirmed_by, notes)
  values (m.id, p_score1, p_score2, v_winner, v_uid, nullif(trim(p_notes), ''));

  update public.teams set wins = wins + 1 where id = v_winner;
  update public.teams set losses = losses + 1 where id = v_loser;
  update public.profiles set wins = wins + 1
   where id in (select user_id from public.team_members where team_id = v_winner and status = 'active');
  update public.profiles set losses = losses + 1
   where id in (select user_id from public.team_members where team_id = v_loser and status = 'active');

  if m.next_match_id is not null then
    if m.next_slot = 1 then update public.matches set team1_id = v_winner where id = m.next_match_id;
    else update public.matches set team2_id = v_winner where id = m.next_match_id; end if;
  end if;
  if m.loser_next_match_id is not null then
    if m.loser_next_slot = 1 then update public.matches set team1_id = v_loser where id = m.loser_next_match_id;
    else update public.matches set team2_id = v_loser where id = m.loser_next_match_id; end if;
  end if;

  if t.status in ('upcoming','registration') then
    update public.tournaments set status = 'ongoing' where id = t.id;
  end if;

  v_body := 'Счёт ' || p_score1 || ':' || p_score2 || ' в турнире «' || t.title || '»';
  perform public.notify_team(v_winner, 'match_result', 'Победа в матче', v_body, '/tournaments/' || t.id);
  perform public.notify_team(v_loser, 'match_result', 'Поражение в матче', v_body, '/tournaments/' || t.id);

  if t.format <> 'round_robin' and m.next_match_id is null then
    v_champion := v_winner;
  elsif t.format = 'round_robin' and not exists (
      select 1 from public.matches where tournament_id = t.id and status <> 'finished') then
    select winner_id into v_champion from public.matches
     where tournament_id = t.id and winner_id is not null
     group by winner_id order by count(*) desc, min(created_at) limit 1;
  end if;

  if v_champion is not null then
    update public.tournaments set status = 'finished', winner_team_id = v_champion where id = t.id;
    update public.teams set tournaments_won = tournaments_won + 1 where id = v_champion;
    perform public.notify_team(v_champion, 'tournament_update', 'Чемпионы!',
      'Ваша команда победила в турнире «' || t.title || '»', '/tournaments/' || t.id);
  end if;
end $$;

-- =========================================================
-- RPC: АДМИНИСТРИРОВАНИЕ
-- =========================================================

create or replace function public.admin_set_user_flags(p_user_id uuid, p_is_admin boolean, p_is_banned boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Недостаточно прав'; end if;
  if p_user_id = auth.uid() and (not p_is_admin or p_is_banned) then
    raise exception 'Нельзя снять права или заблокировать самого себя';
  end if;
  update public.profiles set is_admin = p_is_admin, is_banned = p_is_banned where id = p_user_id;
  if p_is_banned then
    perform public.notify_user(p_user_id, 'account', 'Аккаунт заблокирован',
      'Администратор ограничил доступ к участию в турнирах', '/rules');
  end if;
end $$;

-- Назначение первого администратора (работает только пока на платформе нет ни одного администратора)
create or replace function public.claim_first_admin()
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Требуется авторизация'; end if;
  lock table public.profiles in share row exclusive mode;
  if exists (select 1 from public.profiles where is_admin) then return false; end if;
  update public.profiles set is_admin = true where id = v_uid;
  return true;
end $$;

create or replace function public.has_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where is_admin)
$$;

-- =========================================================
-- ПРАВА И RLS
-- =========================================================

alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.tournaments enable row level security;
alter table public.tournament_registrations enable row level security;
alter table public.matches enable row level security;
alter table public.match_results enable row level security;
alter table public.notifications enable row level security;

revoke all on public.profiles, public.teams, public.team_members, public.tournaments,
  public.tournament_registrations, public.matches, public.match_results, public.notifications
  from anon, authenticated;

grant select on public.profiles, public.teams, public.team_members, public.tournaments,
  public.tournament_registrations, public.matches, public.match_results to anon, authenticated;

grant update (username, nickname, player_id, country, game_role, bio, avatar_url) on public.profiles to authenticated;
grant update (name, tag, description, logo_url) on public.teams to authenticated;
grant delete on public.teams to authenticated;
grant delete on public.team_members to authenticated;
grant insert, update, delete on public.tournaments to authenticated;
grant update (status) on public.tournament_registrations to authenticated;
grant delete on public.tournament_registrations to authenticated;
grant insert, update, delete on public.matches to authenticated;
grant select, delete on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

-- profiles
create policy profiles_select on public.profiles for select using (true);
create policy profiles_update on public.profiles for update to authenticated
  using (auth.uid() = id or public.is_admin()) with check (auth.uid() = id or public.is_admin());

-- teams
create policy teams_select on public.teams for select using (true);
create policy teams_update on public.teams for update to authenticated
  using (captain_id = auth.uid() or public.is_admin()) with check (captain_id = auth.uid() or public.is_admin());
create policy teams_delete on public.teams for delete to authenticated
  using (captain_id = auth.uid() or public.is_admin());

-- team_members
create policy team_members_select on public.team_members for select
  using (status = 'active' or user_id = auth.uid() or public.is_team_captain(team_id) or public.is_admin());
create policy team_members_delete on public.team_members for delete to authenticated
  using (
    (user_id = auth.uid() and role <> 'captain')
    or (public.is_team_captain(team_id) and user_id <> auth.uid())
    or public.is_admin()
  );

-- tournaments
create policy tournaments_select on public.tournaments for select using (true);
create policy tournaments_insert on public.tournaments for insert to authenticated with check (public.is_admin());
create policy tournaments_update on public.tournaments for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy tournaments_delete on public.tournaments for delete to authenticated using (public.is_admin());

-- tournament_registrations
create policy registrations_select on public.tournament_registrations for select using (true);
create policy registrations_update on public.tournament_registrations for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy registrations_delete on public.tournament_registrations for delete to authenticated
  using (
    public.is_admin()
    or (public.is_team_captain(team_id) and exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and now() < t.registration_deadline and t.status in ('upcoming','registration')))
  );

-- matches
create policy matches_select on public.matches for select using (true);
create policy matches_insert on public.matches for insert to authenticated with check (public.is_admin());
create policy matches_update on public.matches for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy matches_delete on public.matches for delete to authenticated using (public.is_admin());

-- match_results
create policy match_results_select on public.match_results for select using (true);

-- notifications
create policy notifications_select on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = auth.uid());

-- Права на функции
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_team_captain(uuid) to anon, authenticated;
grant execute on function public.has_admin() to anon, authenticated;
grant execute on function public.create_team(text, text, text, text) to authenticated;
grant execute on function public.invite_player(uuid, text, text) to authenticated;
grant execute on function public.respond_invite(uuid, boolean) to authenticated;
grant execute on function public.set_member_role(uuid, uuid, text) to authenticated;
grant execute on function public.transfer_captain(uuid, uuid) to authenticated;
grant execute on function public.register_team(uuid, uuid, boolean) to authenticated;
grant execute on function public.confirm_match_result(uuid, int, int, text) to authenticated;
grant execute on function public.admin_set_user_flags(uuid, boolean, boolean) to authenticated;
grant execute on function public.claim_first_admin() to authenticated;

commit;
