-- Áudio na conversa (cliente e equipe). Arquivo em hz-audios/<token da conversa>/<uuid>.<ext>:
-- só dá para enviar para uma conversa que existe; o endereço do arquivo é impossível de adivinhar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hz-audios', 'hz-audios', true, 6291456, array['audio/mp4','audio/webm','audio/ogg','audio/mpeg','audio/aac','audio/x-m4a','audio/wav'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.hz_token_ativo(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select p ~ '^[0-9a-fA-F-]{36}$' and exists (select 1 from hz_leads where token = p::uuid and status <> 'perdido');
$$;
revoke execute on function public.hz_token_ativo(text) from public;
grant execute on function public.hz_token_ativo(text) to anon, authenticated;

drop policy if exists hz_audios_ins on storage.objects;
create policy hz_audios_ins on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'hz-audios' and public.hz_token_ativo((storage.foldername(name))[1]));

alter table public.hz_mensagens drop constraint if exists hz_mensagens_tipo_check;
alter table public.hz_mensagens add constraint hz_mensagens_tipo_check check (tipo in ('texto','orcamento','pix','grade','arte','audio'));

create or replace function public.hz_chat_enviar_audio(p_token uuid, p_path text, p_seg int) returns boolean
language plpgsql security definer set search_path = public as $$
declare l hz_leads; s int := greatest(1, least(coalesce(p_seg, 1), 600));
begin
  select * into l from hz_leads where token = p_token and status <> 'perdido';
  if not found then raise exception 'conversa não encontrada'; end if;
  if p_path is null or split_part(p_path, '/', 1) <> p_token::text or p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{2,5}$' then raise exception 'áudio inválido'; end if;
  if (select count(*) from hz_mensagens where lead_id = l.id and autor = 'cliente' and criado_em > now() - interval '10 minutes') >= 20 then
    raise exception 'muitas mensagens seguidas; aguarde alguns minutos';
  end if;
  insert into hz_mensagens(lead_id, autor, perfil, tipo, texto, dados)
  values (l.id, 'cliente', null, 'audio', '🎤 Áudio (' || (s / 60) || ':' || lpad((s % 60)::text, 2, '0') || ')', jsonb_build_object('path', p_path, 'seg', s));
  update hz_leads set updated_at = now() where id = l.id;
  return true;
end $$;
revoke execute on function public.hz_chat_enviar_audio(uuid, text, int) from public;
grant execute on function public.hz_chat_enviar_audio(uuid, text, int) to anon, authenticated;

-- Transcrição automática (migration horizontal_audio_transcricao): cada áudio novo chama a função transcrever-hz.
create or replace function public.hz_transcrever_audio() returns trigger
language plpgsql security definer set search_path = public as $$
declare seg text;
begin
  if new.tipo <> 'audio' then return new; end if;
  select valor into seg from config_privada where chave = 'push_segredo';
  if seg is null then return new; end if;
  perform net.http_post(url := 'https://ekhfnkwmphktbjqxlfub.supabase.co/functions/v1/transcrever-hz',
    body := jsonb_build_object('id', new.id), headers := jsonb_build_object('Content-Type', 'application/json', 'x-hz-segredo', seg), timeout_milliseconds := 120000);
  return new;
exception when others then return new;
end $$;
revoke execute on function public.hz_transcrever_audio() from public, anon, authenticated;
drop trigger if exists hz_msg_transcrever on public.hz_mensagens;
create trigger hz_msg_transcrever after insert on public.hz_mensagens for each row execute function public.hz_transcrever_audio();
