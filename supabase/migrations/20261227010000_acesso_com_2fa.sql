-- =====================================================================
-- Acesso protegido por verificação em duas etapas (2FA)
--
-- Quem ativou o 2FA só acessa os dados depois de informar o código do
-- aplicativo autenticador (sessão "aal2"). A regra fica no banco: mesmo
-- com a senha vazada, uma chamada direta à API não lê nada.
--
-- Também passa a valer para leitura a situação da conta: dono pendente
-- ou bloqueado não lê nem os próprios dados.
-- =====================================================================

-- Usuário logado, somente se a sessão cumpre o 2FA (quando ativado).
create function privado.uid_seguro()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (select auth.jwt() ->> 'aal') = 'aal2' then (select auth.uid())
    when exists (
      select 1 from auth.mfa_factors f
      where f.user_id = (select auth.uid()) and f.status = 'verified'
    ) then null
    else (select auth.uid())
  end;
$$;

create or replace function privado.eh_master()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from privado.masters where usuario_id = (select privado.uid_seguro()));
$$;

-- Id do dono logado, se a conta estiver ativa e a sessão cumprir o 2FA.
create function privado.meu_dono_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.perfis p
  where p.id = (select privado.uid_seguro())
    and (p.situacao = 'ativo'
         or exists (select 1 from privado.masters m where m.usuario_id = p.id));
$$;

create or replace function privado.dono_ativo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select privado.meu_dono_id()) is not null;
$$;

revoke execute on function privado.uid_seguro() from public, anon;
revoke execute on function privado.meu_dono_id() from public, anon;
grant execute on function privado.uid_seguro() to authenticated;
grant execute on function privado.meu_dono_id() to authenticated;

-- ---------------------------------------------------------------------
-- Regras de acesso refeitas com as novas funções
-- ---------------------------------------------------------------------
do $$
declare
  v_tabela text;
begin
  foreach v_tabela in array array[
    'imoveis', 'imovel_extras', 'unidades', 'inquilinos', 'contratos', 'reajustes', 'pagamentos'
  ] loop
    execute format('drop policy "%1$s: o dono e a conta master leem" on public.%1$I', v_tabela);
    execute format('drop policy "%1$s: o dono inclui" on public.%1$I', v_tabela);
    execute format('drop policy "%1$s: o dono altera" on public.%1$I', v_tabela);
    execute format('drop policy "%1$s: o dono exclui" on public.%1$I', v_tabela);

    execute format(
      'create policy "%1$s: o dono e a conta master leem" on public.%1$I
         for select to authenticated
         using (dono_id = (select privado.meu_dono_id()) or (select privado.eh_master()))',
      v_tabela);
    execute format(
      'create policy "%1$s: o dono inclui" on public.%1$I
         for insert to authenticated
         with check (dono_id = (select privado.meu_dono_id()))',
      v_tabela);
    execute format(
      'create policy "%1$s: o dono altera" on public.%1$I
         for update to authenticated
         using (dono_id = (select privado.meu_dono_id()))
         with check (dono_id = (select privado.meu_dono_id()))',
      v_tabela);
    execute format(
      'create policy "%1$s: o dono exclui" on public.%1$I
         for delete to authenticated
         using (dono_id = (select privado.meu_dono_id()))',
      v_tabela);
  end loop;
end;
$$;

drop policy "configuracoes: o dono e a conta master leem" on public.configuracoes;
drop policy "configuracoes: o dono altera" on public.configuracoes;

create policy "configuracoes: o dono e a conta master leem"
  on public.configuracoes for select to authenticated
  using (dono_id = (select privado.meu_dono_id()) or (select privado.eh_master()));

create policy "configuracoes: o dono altera"
  on public.configuracoes for update to authenticated
  using (dono_id = (select privado.meu_dono_id()))
  with check (dono_id = (select privado.meu_dono_id()));

drop policy "perfis: o próprio e a conta master leem" on public.perfis;
drop policy "perfis: o próprio altera o nome" on public.perfis;

create policy "perfis: o próprio e a conta master leem"
  on public.perfis for select to authenticated
  using (id = (select privado.uid_seguro()) or (select privado.eh_master()));

create policy "perfis: o próprio altera o nome"
  on public.perfis for update to authenticated
  using (id = (select privado.meu_dono_id()))
  with check (id = (select privado.meu_dono_id()));

drop policy "auditoria: o dono e a conta master leem" on public.auditoria;

create policy "auditoria: o dono e a conta master leem"
  on public.auditoria for select to authenticated
  using (dono_id = (select privado.meu_dono_id()) or (select privado.eh_master()));

-- ---------------------------------------------------------------------
-- Geração de cobranças usa o dono validado
-- ---------------------------------------------------------------------
create or replace function public.gerar_pagamentos()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_hoje date := privado.hoje();
  v_dono uuid := (select privado.meu_dono_id());
  v_quantidade integer;
begin
  if v_dono is null then
    return 0;
  end if;

  insert into public.pagamentos (dono_id, contrato_id, competencia, vencimento, valor_aluguel, extras)
  select c.dono_id, c.id, m.competencia, m.vencimento, c.valor_aluguel,
         coalesce((
           select jsonb_agg(jsonb_build_object('descricao', e.descricao, 'valor', e.valor)
                            order by e.criado_em)
           from public.imovel_extras e
           where e.imovel_id = u.imovel_id and e.ativo
         ), '[]'::jsonb)
  from public.contratos c
  join public.unidades u on u.id = c.unidade_id
  cross join lateral (
    select g::date as competencia,
           make_date(
             extract(year from g)::int,
             extract(month from g)::int,
             least(c.dia_vencimento::int,
                   extract(day from (g + interval '1 month' - interval '1 day'))::int)
           ) as vencimento
    from generate_series(
      date_trunc('month', greatest(c.data_inicio, c.controle_desde)),
      date_trunc('month', v_hoje + 31),
      interval '1 month'
    ) g
  ) m
  where c.dono_id = v_dono
    and m.vencimento >= greatest(c.data_inicio, c.controle_desde)
    and m.vencimento <= v_hoje + 15
    and (c.encerrado_em is null or m.vencimento <= c.encerrado_em)
  on conflict (contrato_id, competencia) do nothing;

  get diagnostics v_quantidade = row_count;
  return v_quantidade;
end;
$$;

-- ---------------------------------------------------------------------
-- meu_acesso informa se falta o código do 2FA
-- ---------------------------------------------------------------------
drop function public.meu_acesso();

create function public.meu_acesso()
returns table (id uuid, nome text, email text, situacao text, master boolean, precisa_2fa boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.nome, p.email,
         case when exists (select 1 from privado.masters m where m.usuario_id = p.id)
              then 'ativo' else p.situacao end,
         exists (select 1 from privado.masters m where m.usuario_id = p.id),
         (select privado.uid_seguro()) is null
  from public.perfis p
  where p.id = (select auth.uid());
$$;

revoke execute on function public.meu_acesso() from public, anon;
grant execute on function public.meu_acesso() to authenticated;
