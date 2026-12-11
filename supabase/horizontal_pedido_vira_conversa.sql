-- O pedido do formulário público vira, na hora, o cliente no CRM do vendedor do link + a conversa do app.
-- O cliente cai direto na conversa (mesmo link para sempre) e o pedido dele fica como 1ª mensagem.
create or replace function public.hz_pedido_criar(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_ref uuid := nullif(p->>'ref', '')::uuid;
  v_owner uuid; v_ped bigint; v_lead bigint; v_token uuid; v_itens jsonb := coalesce(p->'itens', '[]'::jsonb);
  v_zap text := regexp_replace(coalesce(p->>'whatsapp', ''), '\D', '', 'g');
  v_seg text; v_txt text; v_qt int;
begin
  if coalesce((p->>'consentimento')::boolean, false) is not true then raise exception 'Marque a autorização para enviar.'; end if;
  if length(coalesce(trim(p->>'instituicao'), '')) < 2 then raise exception 'Informe o nome da instituição ou empresa.'; end if;
  if length(v_zap) < 10 then raise exception 'Informe um WhatsApp válido com DDD.'; end if;
  if jsonb_typeof(v_itens) <> 'array' or jsonb_array_length(v_itens) = 0 or jsonb_array_length(v_itens) > 20 then raise exception 'Informe as peças do pedido.'; end if;
  if (select count(*) from hz_pedidos where whatsapp = v_zap and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Recebemos vários pedidos deste número. Aguarde nosso contato.'; end if;
  if v_ref is not null and public.hz_ref_valido(v_ref) then v_owner := v_ref;
  else v_ref := null; select id into v_owner from hz_perfis where papel = 'admin' order by created_at limit 1; end if;
  select coalesce(sum(nullif(x->>'quantidade', '')::int), 0) into v_qt from jsonb_array_elements(v_itens) x;
  v_seg := case p->>'tipo' when 'Igreja' then 'Igrejas e ministérios' when 'Escola' then 'Escolas e colégios'
    when 'Evento ou corrida' then 'Corridas e eventos esportivos' when 'Órgão público' then 'Órgãos públicos e secretarias' end;

  insert into hz_pedidos (itens, ref, tipo, instituicao, contato_nome, whatsapp, email, cidade, uf, produto, quantidade, data_entrega, detalhes, arte_path, consentimento, consentimento_texto, status)
  values (v_itens, v_ref, p->>'tipo', trim(p->>'instituicao'), nullif(trim(p->>'contato_nome'), ''), v_zap, nullif(trim(p->>'email'), ''), nullif(trim(p->>'cidade'), ''), nullif(p->>'uf', ''),
          case when jsonb_array_length(v_itens) > 1 then 'Vários itens' else v_itens->0->>'produto' end, nullif(v_qt, 0), nullif(p->>'data_entrega', '')::date,
          nullif(trim(p->>'detalhes'), ''), nullif(p->>'arte_path', ''), true, coalesce(p->>'consentimento_texto', ''), 'em_atendimento')
  returning id into v_ped;

  insert into hz_leads (owner, pedido_id, nome, contato, telefone, email, segmento, municipio, uf, status, produto, quantidade, data_evento, notas, itens)
  select v_owner, v_ped, pd.instituicao, pd.contato_nome, pd.whatsapp, pd.email, v_seg, pd.cidade, pd.uf, 'novo', pd.produto, pd.quantidade, pd.data_entrega, pd.detalhes,
         (select jsonb_agg(jsonb_build_object('descricao', concat_ws(' — ', x->>'produto', nullif(x->>'descricao', '')), 'quantidade', nullif(x->>'quantidade', '')::int, 'valor_unit', null)) from jsonb_array_elements(v_itens) x)
  from hz_pedidos pd where pd.id = v_ped
  returning id, token into v_lead, v_token;

  v_txt := '📋 Meu pedido de orçamento:' || E'\n' ||
    (select string_agg('• ' || coalesce(nullif(x->>'quantidade', ''), '?') || ' × ' || coalesce(x->>'produto', 'peça') || coalesce(' — ' || nullif(x->>'descricao', ''), ''), E'\n') from jsonb_array_elements(v_itens) x) ||
    coalesce(E'\nPara: ' || to_char(nullif(p->>'data_entrega', '')::date, 'DD/MM/YYYY'), '') ||
    coalesce(E'\nObservações: ' || nullif(trim(p->>'detalhes'), ''), '') ||
    case when nullif(p->>'arte_path', '') is not null then E'\n🎨 Enviei a arte/logo junto.' else '' end;
  insert into hz_mensagens (lead_id, autor, tipo, texto, lida_cliente) values (v_lead, 'cliente', 'texto', left(v_txt, 4000), true);
  return v_token;
end $$;
revoke execute on function public.hz_pedido_criar(jsonb) from public;
grant execute on function public.hz_pedido_criar(jsonb) to anon, authenticated;

-- (migration horizontal_etapa_cliente_sem_resposta) mensagem do cliente só leva Novo → Contatado se o vendedor já tiver escrito;
-- assim o pedido que chega pelo formulário fica em "Novo" até alguém responder.
