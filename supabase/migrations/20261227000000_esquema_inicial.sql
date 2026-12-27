-- =====================================================================
-- Gestor de Aluguéis: esquema inicial
--
-- Organização dos dados:
--   dono (perfil) → imóveis → unidades (apartamentos)
--                          → cobranças extras (condomínio, água...)
--   dono → inquilinos
--   unidade + inquilino → contrato → pagamentos mensais / reajustes
--
-- Segurança:
--   * Row Level Security em todas as tabelas: cada dono vê e altera
--     somente os próprios dados.
--   * A conta master (tabela privado.masters) tem leitura de tudo,
--     para administração, mas não altera dados dos donos.
--   * Contas novas ficam "pendentes" até a conta master aprovar.
--   * Chaves estrangeiras compostas (id, dono_id) impedem, no próprio
--     banco, que um registro aponte para dados de outro dono.
--   * CPF e RG chegam ao banco já criptografados pela aplicação.
-- =====================================================================

create schema if not exists privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

-- Nada é liberado por padrão: cada permissão é concedida explicitamente.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema privado revoke execute on functions from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Funções auxiliares genéricas
-- ---------------------------------------------------------------------

-- Data de hoje no horário de Brasília (o servidor do banco usa UTC).
create function privado.hoje()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- Soma dos valores de uma lista de cobranças extras: [{descricao, valor}].
create function privado.soma_extras(p_extras jsonb)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select coalesce(sum((e ->> 'valor')::numeric), 0)
  from jsonb_array_elements(coalesce(p_extras, '[]'::jsonb)) e;
$$;

-- Lista de extras bem formada: array de {descricao: texto, valor: número >= 0}.
create function privado.extras_validos(p_extras jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p_extras) = 'array'
     and jsonb_array_length(p_extras) <= 20
     and not exists (
       select 1 from jsonb_array_elements(p_extras) e
       where jsonb_typeof(e) <> 'object'
          or jsonb_typeof(e -> 'descricao') <> 'string'
          or char_length(e ->> 'descricao') not between 1 and 60
          or jsonb_typeof(e -> 'valor') <> 'number'
          or (e ->> 'valor')::numeric < 0
          or (e ->> 'valor')::numeric > 1000000
     );
$$;

create function privado.marcar_atualizacao()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Perfis (donos) e conta master
-- ---------------------------------------------------------------------
create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 80),
  email text not null check (char_length(email) <= 254),
  situacao text not null default 'pendente'
    check (situacao in ('pendente', 'ativo', 'bloqueado')),
  criado_em timestamptz not null default now(),
  situacao_alterada_em timestamptz,
  situacao_alterada_por uuid references auth.users (id) on delete set null
);

comment on table public.perfis is 'Donos de imóveis que usam o sistema.';

-- Administradores do sistema. Fica no schema privado: não é exposta pela
-- API e só pode ser alterada diretamente no banco.
create table privado.masters (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);

revoke all on privado.masters from public, anon, authenticated;

create function privado.eh_master()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from privado.masters where usuario_id = (select auth.uid()));
$$;

-- Dono com conta aprovada (a conta master é sempre considerada ativa).
create function privado.dono_ativo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfis
    where id = (select auth.uid()) and situacao = 'ativo'
  ) or (select privado.eh_master());
$$;

grant execute on function privado.eh_master() to authenticated;
grant execute on function privado.dono_ativo() to authenticated;
grant execute on function privado.hoje() to authenticated;
grant execute on function privado.soma_extras(jsonb) to authenticated;
grant execute on function privado.extras_validos(jsonb) to authenticated;

alter table public.perfis enable row level security;

create policy "perfis: o próprio e a conta master leem"
  on public.perfis for select to authenticated
  using (id = (select auth.uid()) or (select privado.eh_master()));

create policy "perfis: o próprio altera o nome"
  on public.perfis for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

grant select on public.perfis to authenticated;
grant update (nome) on public.perfis to authenticated;

-- ---------------------------------------------------------------------
-- Configurações de cada dono (multa, juros, avisos, mensagem de cobrança)
-- ---------------------------------------------------------------------
create table public.configuracoes (
  dono_id uuid primary key references public.perfis (id) on delete cascade,
  -- Encargos por atraso (opcionais)
  cobrar_multa boolean not null default false,
  multa_percentual numeric(5, 2) not null default 10 check (multa_percentual between 0 and 20),
  cobrar_juros boolean not null default false,
  juros_mensal_percentual numeric(5, 2) not null default 1
    check (juros_mensal_percentual between 0 and 10),
  dias_carencia smallint not null default 0 check (dias_carencia between 0 and 30),
  -- Avisos inteligentes
  aviso_vencimento boolean not null default true,
  aviso_vencimento_dias smallint not null default 3 check (aviso_vencimento_dias between 1 and 15),
  aviso_atraso boolean not null default true,
  aviso_fim_contrato boolean not null default true,
  aviso_fim_contrato_dias smallint not null default 60
    check (aviso_fim_contrato_dias between 7 and 180),
  aviso_aniversario boolean not null default true,
  aviso_reajuste boolean not null default true,
  aviso_reajuste_meses smallint not null default 12 check (aviso_reajuste_meses between 6 and 36),
  aviso_vago boolean not null default true,
  aviso_vago_dias smallint not null default 30 check (aviso_vago_dias between 7 and 365),
  aviso_cadastro_incompleto boolean not null default true,
  -- Cobrança pelo WhatsApp
  mensagem_cobranca text not null default
    'Olá, {nome}! Tudo bem? Passando para lembrar do aluguel de {mes} ({imovel} - {unidade}), '
    || 'no valor de {valor}, com vencimento em {vencimento}. {pix}Obrigado!'
    check (char_length(mensagem_cobranca) between 1 and 1000),
  chave_pix text check (char_length(chave_pix) <= 120),
  atualizado_em timestamptz not null default now()
);

create trigger atualizado_em before update on public.configuracoes
  for each row execute function privado.marcar_atualizacao();

alter table public.configuracoes enable row level security;

create policy "configuracoes: o dono e a conta master leem"
  on public.configuracoes for select to authenticated
  using (dono_id = (select auth.uid()) or (select privado.eh_master()));

create policy "configuracoes: o dono altera"
  on public.configuracoes for update to authenticated
  using (dono_id = (select auth.uid()) and (select privado.dono_ativo()))
  with check (dono_id = (select auth.uid()));

grant select on public.configuracoes to authenticated;
grant update (
  cobrar_multa, multa_percentual, cobrar_juros, juros_mensal_percentual, dias_carencia,
  aviso_vencimento, aviso_vencimento_dias, aviso_atraso, aviso_fim_contrato,
  aviso_fim_contrato_dias, aviso_aniversario, aviso_reajuste, aviso_reajuste_meses,
  aviso_vago, aviso_vago_dias, aviso_cadastro_incompleto, mensagem_cobranca, chave_pix
) on public.configuracoes to authenticated;

-- Novo usuário cadastrado: cria o perfil (pendente) e as configurações.
create function privado.novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, nome, email)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''),
                  split_part(new.email, '@', 1), 'Usuário'), 80),
    coalesce(new.email, '')
  );
  insert into public.configuracoes (dono_id) values (new.id);
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function privado.novo_usuario();

-- ---------------------------------------------------------------------
-- Imóveis
-- ---------------------------------------------------------------------
create table public.imoveis (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 100),
  tipo text not null default 'predio'
    check (tipo in ('predio', 'condominio', 'casa', 'comercial', 'outro')),
  endereco text check (char_length(endereco) <= 200),
  cidade text check (char_length(cidade) <= 80),
  observacoes text check (char_length(observacoes) <= 2000),
  arquivado boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, dono_id)
);

create index imoveis_dono_idx on public.imoveis (dono_id);
create trigger atualizado_em before update on public.imoveis
  for each row execute function privado.marcar_atualizacao();

-- Cobranças extras do imóvel (condomínio, água, IPTU...), somadas ao
-- aluguel de cada unidade quando a cobrança do mês é gerada.
create table public.imovel_extras (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid(),
  imovel_id uuid not null,
  descricao text not null check (char_length(descricao) between 1 and 60),
  valor numeric(12, 2) not null check (valor between 0 and 1000000),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  foreign key (imovel_id, dono_id) references public.imoveis (id, dono_id) on delete cascade
);

create index imovel_extras_imovel_idx on public.imovel_extras (imovel_id);

-- ---------------------------------------------------------------------
-- Unidades (apartamentos, casas, salas)
-- ---------------------------------------------------------------------
create table public.unidades (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid(),
  imovel_id uuid not null,
  identificacao text not null check (char_length(identificacao) between 1 and 40),
  valor_aluguel numeric(12, 2) not null check (valor_aluguel between 0 and 1000000),
  dia_vencimento smallint not null default 10 check (dia_vencimento between 1 and 31),
  observacoes text check (char_length(observacoes) <= 2000),
  arquivada boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, dono_id),
  foreign key (imovel_id, dono_id) references public.imoveis (id, dono_id) on delete cascade
);

create index unidades_imovel_idx on public.unidades (imovel_id);
create index unidades_dono_idx on public.unidades (dono_id);
create unique index unidades_identificacao_unica
  on public.unidades (imovel_id, lower(identificacao)) where not arquivada;
create trigger atualizado_em before update on public.unidades
  for each row execute function privado.marcar_atualizacao();

-- ---------------------------------------------------------------------
-- Inquilinos
-- ---------------------------------------------------------------------
create table public.inquilinos (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  -- CPF e RG criptografados pela aplicação (AES-256-GCM).
  cpf_cifrado text check (char_length(cpf_cifrado) <= 200),
  -- HMAC do CPF: permite buscar e evitar duplicidade sem guardar o número.
  cpf_indice text check (cpf_indice ~ '^[0-9a-f]{64}$'),
  -- Dois últimos dígitos, para exibir mascarado: ***.***.***-09
  cpf_final text check (cpf_final ~ '^[0-9]{2}$'),
  rg_cifrado text check (char_length(rg_cifrado) <= 200),
  telefone text check (telefone ~ '^[0-9]{10,13}$'),
  email text check (char_length(email) <= 254),
  contato_emergencia_nome text check (char_length(contato_emergencia_nome) <= 120),
  contato_emergencia_telefone text check (contato_emergencia_telefone ~ '^[0-9]{10,13}$'),
  observacoes text check (char_length(observacoes) <= 2000),
  arquivado boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, dono_id)
);

create index inquilinos_dono_idx on public.inquilinos (dono_id);
create unique index inquilinos_cpf_unico
  on public.inquilinos (dono_id, cpf_indice) where cpf_indice is not null;
create trigger atualizado_em before update on public.inquilinos
  for each row execute function privado.marcar_atualizacao();

-- ---------------------------------------------------------------------
-- Contratos de locação
-- ---------------------------------------------------------------------
create table public.contratos (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid(),
  unidade_id uuid not null,
  inquilino_id uuid not null,
  data_inicio date not null,
  -- Término previsto (opcional: contrato por prazo indeterminado).
  data_fim date,
  -- A partir de quando o sistema controla os pagamentos. Evita gerar
  -- anos de cobranças "atrasadas" ao cadastrar um inquilino antigo.
  controle_desde date not null,
  valor_aluguel numeric(12, 2) not null check (valor_aluguel between 0 and 1000000),
  dia_vencimento smallint not null check (dia_vencimento between 1 and 31),
  caucao numeric(12, 2) check (caucao between 0 and 10000000),
  ultimo_reajuste_em date,
  encerrado_em date,
  observacoes text check (char_length(observacoes) <= 2000),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, dono_id),
  check (data_fim is null or data_fim >= data_inicio),
  check (encerrado_em is null or encerrado_em >= data_inicio),
  check (controle_desde >= date_trunc('month', data_inicio)::date),
  foreign key (unidade_id, dono_id) references public.unidades (id, dono_id) on delete restrict,
  foreign key (inquilino_id, dono_id) references public.inquilinos (id, dono_id) on delete restrict
);

create index contratos_dono_idx on public.contratos (dono_id);
create index contratos_inquilino_idx on public.contratos (inquilino_id);
-- Uma unidade só pode ter um contrato ativo por vez.
create unique index contratos_um_ativo_por_unidade
  on public.contratos (unidade_id) where encerrado_em is null;
create trigger atualizado_em before update on public.contratos
  for each row execute function privado.marcar_atualizacao();

-- Histórico de reajustes. Ao registrar, o valor do contrato é atualizado.
create table public.reajustes (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid(),
  contrato_id uuid not null,
  data date not null,
  valor_anterior numeric(12, 2) not null,
  valor_novo numeric(12, 2) not null check (valor_novo between 0 and 1000000),
  observacao text check (char_length(observacao) <= 500),
  criado_em timestamptz not null default now(),
  foreign key (contrato_id, dono_id) references public.contratos (id, dono_id) on delete cascade
);

create index reajustes_contrato_idx on public.reajustes (contrato_id);

create function privado.antes_do_reajuste()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  select valor_aluguel into strict new.valor_anterior
  from public.contratos where id = new.contrato_id;
  return new;
end;
$$;

create function privado.aplicar_reajuste()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.contratos
     set valor_aluguel = new.valor_novo,
         ultimo_reajuste_em = greatest(coalesce(ultimo_reajuste_em, new.data), new.data)
   where id = new.contrato_id;
  return null;
end;
$$;

create trigger antes_do_reajuste before insert on public.reajustes
  for each row execute function privado.antes_do_reajuste();
create trigger aplicar_reajuste after insert on public.reajustes
  for each row execute function privado.aplicar_reajuste();

-- ---------------------------------------------------------------------
-- Pagamentos (uma cobrança por contrato e por mês)
-- ---------------------------------------------------------------------
create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid(),
  contrato_id uuid not null,
  -- Mês de referência, sempre no dia 1 (ex: 2026-03-01 = março/2026).
  competencia date not null check (extract(day from competencia) = 1),
  vencimento date not null,
  valor_aluguel numeric(12, 2) not null check (valor_aluguel between 0 and 1000000),
  -- Cópia das cobranças extras do mês: [{descricao, valor}]. Pode ser
  -- ajustada mês a mês (ex: conta de água variável).
  extras jsonb not null default '[]'::jsonb check (privado.extras_validos(extras)),
  valor_total numeric(12, 2)
    generated always as (valor_aluguel + privado.soma_extras(extras)) stored,
  -- Multa e juros efetivamente cobrados no pagamento.
  encargos numeric(12, 2) not null default 0 check (encargos between 0 and 1000000),
  valor_pago numeric(12, 2) check (valor_pago between 0 and 10000000),
  pago_em date,
  forma_pagamento text
    check (forma_pagamento in ('pix', 'dinheiro', 'transferencia', 'boleto', 'cartao', 'outro')),
  -- Cobrança dispensada pelo dono (ex: mês de carência negociado).
  dispensado boolean not null default false,
  observacao text check (char_length(observacao) <= 500),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (contrato_id, competencia),
  check ((valor_pago is null) = (pago_em is null)),
  foreign key (contrato_id, dono_id) references public.contratos (id, dono_id) on delete cascade
);

create index pagamentos_dono_competencia_idx on public.pagamentos (dono_id, competencia);
create index pagamentos_dono_vencimento_idx on public.pagamentos (dono_id, vencimento);
create trigger atualizado_em before update on public.pagamentos
  for each row execute function privado.marcar_atualizacao();

-- Gera as cobranças que já venceram ou vencem nos próximos 15 dias, para
-- todos os contratos do dono logado. Idempotente: pode ser chamada sempre.
create function public.gerar_pagamentos()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_hoje date := privado.hoje();
  v_quantidade integer;
begin
  if not (select privado.dono_ativo()) then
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
  where c.dono_id = (select auth.uid())
    and m.vencimento >= greatest(c.data_inicio, c.controle_desde)
    and m.vencimento <= v_hoje + 15
    and (c.encerrado_em is null or m.vencimento <= c.encerrado_em)
  on conflict (contrato_id, competencia) do nothing;

  get diagnostics v_quantidade = row_count;
  return v_quantidade;
end;
$$;

revoke execute on function public.gerar_pagamentos() from public, anon;
grant execute on function public.gerar_pagamentos() to authenticated;

-- ---------------------------------------------------------------------
-- Auditoria: quem alterou o quê e quando
-- ---------------------------------------------------------------------
create table public.auditoria (
  id bigint generated always as identity primary key,
  dono_id uuid,
  usuario_id uuid,
  tabela text not null,
  registro_id uuid,
  acao text not null,
  antes jsonb,
  depois jsonb,
  criado_em timestamptz not null default now()
);

create index auditoria_dono_idx on public.auditoria (dono_id, criado_em desc);
create index auditoria_registro_idx on public.auditoria (registro_id);

create function privado.auditar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_depois jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
begin
  -- Atualizações que não mudaram nada (além da data) não geram registro.
  if tg_op = 'UPDATE'
     and (v_antes - 'atualizado_em') = (v_depois - 'atualizado_em') then
    return null;
  end if;

  insert into public.auditoria (dono_id, usuario_id, tabela, registro_id, acao, antes, depois)
  values (
    (coalesce(v_depois, v_antes) ->> 'dono_id')::uuid,
    (select auth.uid()),
    tg_table_name,
    (coalesce(v_depois, v_antes) ->> 'id')::uuid,
    lower(tg_op),
    v_antes,
    v_depois
  );
  return null;
end;
$$;

create trigger auditoria after update on public.pagamentos
  for each row execute function privado.auditar();
create trigger auditoria after insert or update or delete on public.contratos
  for each row execute function privado.auditar();
create trigger auditoria after insert on public.reajustes
  for each row execute function privado.auditar();
create trigger auditoria after update or delete on public.inquilinos
  for each row execute function privado.auditar();
create trigger auditoria after delete on public.unidades
  for each row execute function privado.auditar();
create trigger auditoria after delete on public.imoveis
  for each row execute function privado.auditar();

-- ---------------------------------------------------------------------
-- Regras de acesso (RLS) das tabelas do dono
-- ---------------------------------------------------------------------
do $$
declare
  v_tabela text;
begin
  foreach v_tabela in array array[
    'imoveis', 'imovel_extras', 'unidades', 'inquilinos', 'contratos', 'reajustes', 'pagamentos'
  ] loop
    execute format('alter table public.%I enable row level security', v_tabela);

    execute format(
      'create policy "%1$s: o dono e a conta master leem" on public.%1$I
         for select to authenticated
         using (dono_id = (select auth.uid()) or (select privado.eh_master()))',
      v_tabela);

    execute format(
      'create policy "%1$s: o dono inclui" on public.%1$I
         for insert to authenticated
         with check (dono_id = (select auth.uid()) and (select privado.dono_ativo()))',
      v_tabela);

    execute format(
      'create policy "%1$s: o dono altera" on public.%1$I
         for update to authenticated
         using (dono_id = (select auth.uid()) and (select privado.dono_ativo()))
         with check (dono_id = (select auth.uid()))',
      v_tabela);

    execute format(
      'create policy "%1$s: o dono exclui" on public.%1$I
         for delete to authenticated
         using (dono_id = (select auth.uid()) and (select privado.dono_ativo()))',
      v_tabela);
  end loop;
end;
$$;

-- Permissões por coluna: dono_id e campos calculados nunca são alterados
-- pela aplicação.
grant select, insert, delete on public.imoveis to authenticated;
grant update (nome, tipo, endereco, cidade, observacoes, arquivado) on public.imoveis to authenticated;

grant select, insert, delete on public.imovel_extras to authenticated;
grant update (descricao, valor, ativo) on public.imovel_extras to authenticated;

grant select, insert, delete on public.unidades to authenticated;
grant update (identificacao, valor_aluguel, dia_vencimento, observacoes, arquivada)
  on public.unidades to authenticated;

grant select, insert, delete on public.inquilinos to authenticated;
grant update (nome, cpf_cifrado, cpf_indice, cpf_final, rg_cifrado, telefone, email,
              contato_emergencia_nome, contato_emergencia_telefone, observacoes, arquivado)
  on public.inquilinos to authenticated;

grant select, insert, delete on public.contratos to authenticated;
grant update (inquilino_id, data_inicio, data_fim, controle_desde, valor_aluguel, dia_vencimento,
              caucao, ultimo_reajuste_em, encerrado_em, observacoes)
  on public.contratos to authenticated;

-- Reajustes não são alterados nem excluídos (o histórico fica preservado).
grant select, insert on public.reajustes to authenticated;

-- Pagamentos: não são excluídos (use "dispensar"); são gerados pela função.
grant select, insert on public.pagamentos to authenticated;
grant update (vencimento, valor_aluguel, extras, encargos, valor_pago, pago_em, forma_pagamento,
              dispensado, observacao)
  on public.pagamentos to authenticated;

-- Auditoria: somente leitura; os registros são gravados pelos gatilhos.
alter table public.auditoria enable row level security;

create policy "auditoria: o dono e a conta master leem"
  on public.auditoria for select to authenticated
  using (dono_id = (select auth.uid()) or (select privado.eh_master()));

grant select on public.auditoria to authenticated;

-- ---------------------------------------------------------------------
-- Funções de acesso e da conta master
-- ---------------------------------------------------------------------

-- Dados do usuário logado (perfil, situação e se é master).
create function public.meu_acesso()
returns table (id uuid, nome text, email text, situacao text, master boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.nome, p.email,
         case when (select privado.eh_master()) then 'ativo' else p.situacao end,
         (select privado.eh_master())
  from public.perfis p
  where p.id = (select auth.uid());
$$;

-- Visão geral de todos os donos (somente conta master).
create function public.master_resumo_donos()
returns table (
  id uuid, nome text, email text, situacao text, criado_em timestamptz, master boolean,
  imoveis bigint, unidades bigint, unidades_ocupadas bigint, inquilinos bigint,
  previsto_mes numeric, recebido_mes numeric, atrasados bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_mes date := date_trunc('month', privado.hoje())::date;
begin
  if not (select privado.eh_master()) then
    raise exception 'Acesso restrito à conta master.' using errcode = '42501';
  end if;

  return query
  select p.id, p.nome, p.email, p.situacao, p.criado_em,
         exists (select 1 from privado.masters m where m.usuario_id = p.id),
         (select count(*) from public.imoveis i where i.dono_id = p.id and not i.arquivado),
         (select count(*) from public.unidades u where u.dono_id = p.id and not u.arquivada),
         (select count(*) from public.contratos c where c.dono_id = p.id and c.encerrado_em is null),
         (select count(*) from public.inquilinos q where q.dono_id = p.id and not q.arquivado),
         (select coalesce(sum(g.valor_total + g.encargos), 0) from public.pagamentos g
           where g.dono_id = p.id and g.competencia = v_mes and not g.dispensado),
         (select coalesce(sum(g.valor_pago), 0) from public.pagamentos g
           where g.dono_id = p.id and g.competencia = v_mes),
         (select count(*) from public.pagamentos g
           where g.dono_id = p.id and not g.dispensado and g.vencimento < privado.hoje()
             and coalesce(g.valor_pago, 0) < g.valor_total + g.encargos)
  from public.perfis p
  order by (p.situacao = 'pendente') desc, p.nome;
end;
$$;

-- Aprova, bloqueia ou reativa a conta de um dono (somente conta master).
create function public.master_definir_situacao(p_usuario uuid, p_situacao text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select privado.eh_master()) then
    raise exception 'Acesso restrito à conta master.' using errcode = '42501';
  end if;
  if p_usuario = (select auth.uid()) then
    raise exception 'A conta master não pode alterar a própria situação.';
  end if;
  if p_situacao not in ('ativo', 'bloqueado') then
    raise exception 'Situação inválida.';
  end if;

  update public.perfis
     set situacao = p_situacao, situacao_alterada_em = now(),
         situacao_alterada_por = (select auth.uid())
   where id = p_usuario;
  if not found then
    raise exception 'Usuário não encontrado.';
  end if;

  insert into public.auditoria (dono_id, usuario_id, tabela, registro_id, acao, depois)
  values (p_usuario, (select auth.uid()), 'perfis', p_usuario, 'situacao',
          jsonb_build_object('situacao', p_situacao));
end;
$$;

revoke execute on function public.meu_acesso() from public, anon;
revoke execute on function public.master_resumo_donos() from public, anon;
revoke execute on function public.master_definir_situacao(uuid, text) from public, anon;
grant execute on function public.meu_acesso() to authenticated;
grant execute on function public.master_resumo_donos() to authenticated;
grant execute on function public.master_definir_situacao(uuid, text) to authenticated;
