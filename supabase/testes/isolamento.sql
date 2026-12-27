-- =====================================================================
-- Testes de isolamento entre donos (RLS), conta master e regras do banco.
--
-- Uso: npm run db:testes
-- Nada fica gravado: o script roda dentro de uma transação que é
-- desfeita no final (rollback). Para testar uma migração ainda não
-- aplicada, cole o conteúdo dela logo após o "begin".
-- =====================================================================

begin;

create table public._testes (n serial, teste text, ok boolean, detalhe text);
grant all on public._testes to authenticated, anon;
grant all on sequence public._testes_n_seq to authenticated, anon;

create function public._ok(p_teste text, p_cond boolean, p_detalhe text default null)
returns void language sql as $$
  insert into public._testes (teste, ok, detalhe) values (p_teste, coalesce(p_cond, false), p_detalhe);
$$;

create function public._como(p_usuario uuid)
returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_usuario, 'role', 'authenticated')::text, true);
$$;

grant execute on function public._ok(text, boolean, text) to authenticated, anon;
grant execute on function public._como(uuid) to authenticated;

-- Usuários fictícios: M = master, A e B = donos ativos, P = dono pendente.
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000aa', 'm@teste.invalid', 'authenticated', 'authenticated', '{"nome":"Master"}'),
  ('00000000-0000-4000-8000-0000000000a1', 'a@teste.invalid', 'authenticated', 'authenticated', '{"nome":"Ana"}'),
  ('00000000-0000-4000-8000-0000000000b1', 'b@teste.invalid', 'authenticated', 'authenticated', '{"nome":"Bruno"}'),
  ('00000000-0000-4000-8000-0000000000c1', 'p@teste.invalid', 'authenticated', 'authenticated', '{}');

insert into privado.masters (usuario_id) values ('00000000-0000-4000-8000-0000000000aa');

do $$
begin
  perform public._ok('novo usuário recebe perfil pendente',
    (select count(*) = 4 and bool_and(situacao = 'pendente') from public.perfis
      where email like '%@teste.invalid'));
  perform public._ok('nome vem do cadastro (ou do e-mail)',
    (select nome = 'Ana' from public.perfis where email = 'a@teste.invalid')
    and (select nome = 'p' from public.perfis where email = 'p@teste.invalid'));
  perform public._ok('novo usuário recebe configurações padrão',
    (select count(*) = 4 from public.configuracoes c
      join public.perfis p on p.id = c.dono_id where p.email like '%@teste.invalid'));
end $$;

set local role authenticated;

-- ---------------------------------------------------------------------
-- Master aprova A e B
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000aa');

do $$
begin
  perform public.master_definir_situacao('00000000-0000-4000-8000-0000000000a1', 'ativo');
  perform public.master_definir_situacao('00000000-0000-4000-8000-0000000000b1', 'ativo');
  perform public._ok('master aprova contas',
    (select count(*) = 2 from public.perfis where situacao = 'ativo' and email like '%@teste.invalid'));
  perform public._ok('master é ativo e identificado em meu_acesso',
    (select master and situacao = 'ativo' from public.meu_acesso()));
  perform public._ok('aprovação fica na auditoria',
    (select count(*) = 2 from public.auditoria where tabela = 'perfis' and acao = 'situacao'
       and registro_id in ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000b1')));
  begin
    perform public.master_definir_situacao('00000000-0000-4000-8000-0000000000aa', 'bloqueado');
    perform public._ok('master não bloqueia a si mesmo', false);
  exception when others then
    perform public._ok('master não bloqueia a si mesmo', true);
  end;
end $$;

-- ---------------------------------------------------------------------
-- Dono A cadastra imóvel, unidade, inquilino e contrato
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000a1');

do $$
declare
  v_imovel uuid; v_unidade uuid; v_unidade2 uuid; v_inquilino uuid; v_contrato uuid;
  v_inicio date := (date_trunc('month', privado.hoje()) - interval '2 months')::date;
  v_n int; v_pag record;
begin
  insert into public.imoveis (nome, tipo) values ('Edifício Teste A', 'predio') returning id into v_imovel;
  insert into public.imovel_extras (imovel_id, descricao, valor) values (v_imovel, 'Condomínio', 300);
  insert into public.imovel_extras (imovel_id, descricao, valor) values (v_imovel, 'Água', 50.5);
  insert into public.imovel_extras (imovel_id, descricao, valor, ativo) values (v_imovel, 'Inativo', 999, false);
  insert into public.unidades (imovel_id, identificacao, valor_aluguel, dia_vencimento)
    values (v_imovel, 'Apto 101', 1500, 31) returning id into v_unidade;
  insert into public.unidades (imovel_id, identificacao, valor_aluguel)
    values (v_imovel, 'Apto 102', 1200) returning id into v_unidade2;
  insert into public.inquilinos (nome, telefone) values ('Carlos Inquilino', '11988887777')
    returning id into v_inquilino;

  perform public._ok('dono_id é preenchido automaticamente',
    (select dono_id = '00000000-0000-4000-8000-0000000000a1' from public.imoveis where id = v_imovel));

  begin
    insert into public.unidades (imovel_id, identificacao, valor_aluguel) values (v_imovel, 'apto 101', 1);
    perform public._ok('identificação de unidade não se repete no imóvel', false);
  exception when unique_violation then
    perform public._ok('identificação de unidade não se repete no imóvel', true);
  end;

  insert into public.contratos (unidade_id, inquilino_id, data_inicio, controle_desde, valor_aluguel, dia_vencimento)
    values (v_unidade, v_inquilino, v_inicio, v_inicio, 1500, 31) returning id into v_contrato;

  begin
    insert into public.contratos (unidade_id, inquilino_id, data_inicio, controle_desde, valor_aluguel, dia_vencimento)
      values (v_unidade, v_inquilino, v_inicio, v_inicio, 1500, 10);
    perform public._ok('só um contrato ativo por unidade', false);
  exception when unique_violation then
    perform public._ok('só um contrato ativo por unidade', true);
  end;

  -- Cobranças: mês -2, mês -1 e o atual (e o próximo, se vencer em até 15 dias)
  v_n := public.gerar_pagamentos();
  perform public._ok('gera as cobranças desde o início do controle', v_n >= 3, v_n::text);
  perform public._ok('gerar de novo não duplica', public.gerar_pagamentos() = 0);

  select * into v_pag from public.pagamentos where contrato_id = v_contrato order by competencia limit 1;
  perform public._ok('cobrança soma aluguel + extras ativos', v_pag.valor_total = 1850.50, v_pag.valor_total::text);
  perform public._ok('vencimento no dia 31 vira o último dia do mês',
    v_pag.vencimento = (v_pag.competencia + interval '1 month' - interval '1 day')::date,
    v_pag.vencimento::text);
  perform public._ok('extras copiados para a cobrança', jsonb_array_length(v_pag.extras) = 2);

  update public.pagamentos set valor_pago = 1850.50, pago_em = privado.hoje(), forma_pagamento = 'pix'
   where id = v_pag.id;
  perform public._ok('marcar como pago fica na auditoria',
    (select count(*) = 1 from public.auditoria where tabela = 'pagamentos' and registro_id = v_pag.id));

  begin
    update public.pagamentos set valor_pago = 10 where id = v_pag.id and false;
    update public.pagamentos set pago_em = null where id = v_pag.id;
    perform public._ok('valor pago e data de pagamento andam juntos', false);
  exception when check_violation then
    perform public._ok('valor pago e data de pagamento andam juntos', true);
  end;

  begin
    delete from public.pagamentos where id = v_pag.id;
    perform public._ok('pagamentos não podem ser excluídos', false);
  exception when insufficient_privilege then
    perform public._ok('pagamentos não podem ser excluídos', true);
  end;

  begin
    update public.pagamentos set extras = '[{"descricao": "x", "valor": -1}]' where id = v_pag.id;
    perform public._ok('extras com valor negativo são recusados', false);
  exception when check_violation then
    perform public._ok('extras com valor negativo são recusados', true);
  end;

  insert into public.reajustes (contrato_id, data, valor_novo) values (v_contrato, privado.hoje(), 1600);
  perform public._ok('reajuste atualiza o contrato',
    (select valor_aluguel = 1600 and ultimo_reajuste_em = privado.hoje() from public.contratos where id = v_contrato));
  perform public._ok('reajuste guarda o valor anterior',
    (select valor_anterior = 1500 from public.reajustes where contrato_id = v_contrato));

  begin
    update public.perfis set situacao = 'ativo' where id = (select auth.uid());
    perform public._ok('dono não altera a própria situação', false);
  exception when insufficient_privilege then
    perform public._ok('dono não altera a própria situação', true);
  end;

  begin
    update public.imoveis set dono_id = '00000000-0000-4000-8000-0000000000b1' where id = v_imovel;
    perform public._ok('dono não transfere imóvel para outro dono', false);
  exception when insufficient_privilege then
    perform public._ok('dono não transfere imóvel para outro dono', true);
  end;

  begin
    perform public.master_resumo_donos();
    perform public._ok('dono comum não acessa o painel master', false);
  exception when insufficient_privilege then
    perform public._ok('dono comum não acessa o painel master', true);
  end;

  perform public._ok('dono vê apenas o próprio perfil', (select count(*) = 1 from public.perfis));
end $$;

-- ---------------------------------------------------------------------
-- Dono B não enxerga nem altera nada de A
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000b1');

do $$
declare
  v_imovel_a uuid; v_unidade_a uuid; v_inquilino_b uuid; v_imovel_b uuid; v_n int;
begin
  perform public._ok('B não vê imóveis de A', (select count(*) = 0 from public.imoveis));
  perform public._ok('B não vê unidades de A', (select count(*) = 0 from public.unidades));
  perform public._ok('B não vê inquilinos de A', (select count(*) = 0 from public.inquilinos));
  perform public._ok('B não vê contratos de A', (select count(*) = 0 from public.contratos));
  perform public._ok('B não vê pagamentos de A', (select count(*) = 0 from public.pagamentos));
  perform public._ok('B não vê extras de A', (select count(*) = 0 from public.imovel_extras));
  perform public._ok('B não vê auditoria de A',
    (select count(*) = 0 from public.auditoria where dono_id is distinct from (select auth.uid())));
  perform public._ok('B não vê configurações de A', (select count(*) = 1 from public.configuracoes));

  update public.pagamentos set valor_pago = 0, pago_em = privado.hoje();
  get diagnostics v_n = row_count;
  perform public._ok('B não altera pagamentos de A', v_n = 0);

  delete from public.imoveis;
  get diagnostics v_n = row_count;
  perform public._ok('B não exclui imóveis de A', v_n = 0);

  begin
    insert into public.imoveis (dono_id, nome) values ('00000000-0000-4000-8000-0000000000a1', 'Intruso');
    perform public._ok('B não cria imóvel em nome de A', false);
  exception when insufficient_privilege then
    perform public._ok('B não cria imóvel em nome de A', true);
  end;

  -- Mesmo conhecendo o id de um imóvel de A, B não consegue usá-lo.
  reset role;
  select id into v_imovel_a from public.imoveis where nome = 'Edifício Teste A';
  select id into v_unidade_a from public.unidades where identificacao = 'Apto 102';
  set local role authenticated;

  begin
    insert into public.unidades (imovel_id, identificacao, valor_aluguel) values (v_imovel_a, 'Invasão', 1);
    perform public._ok('B não cria unidade no imóvel de A', false);
  exception when foreign_key_violation then
    perform public._ok('B não cria unidade no imóvel de A', true);
  end;

  insert into public.inquilinos (nome) values ('Inquilino de B') returning id into v_inquilino_b;
  begin
    insert into public.contratos (unidade_id, inquilino_id, data_inicio, controle_desde, valor_aluguel, dia_vencimento)
      values (v_unidade_a, v_inquilino_b, privado.hoje(), privado.hoje(), 1, 1);
    perform public._ok('B não cria contrato na unidade de A', false);
  exception when foreign_key_violation then
    perform public._ok('B não cria contrato na unidade de A', true);
  end;

  insert into public.imoveis (nome) values ('Casa de B') returning id into v_imovel_b;
  perform public._ok('B cadastra os próprios imóveis', v_imovel_b is not null);
end $$;

-- ---------------------------------------------------------------------
-- Dono pendente não acessa nada
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000c1');

do $$
begin
  perform public._ok('pendente aparece como pendente', (select situacao = 'pendente' from public.meu_acesso()));
  begin
    insert into public.imoveis (nome) values ('Não pode');
    perform public._ok('pendente não cadastra imóveis', false);
  exception when insufficient_privilege then
    perform public._ok('pendente não cadastra imóveis', true);
  end;
  perform public._ok('pendente não gera cobranças', public.gerar_pagamentos() = 0);
end $$;

-- ---------------------------------------------------------------------
-- Master: vê tudo, mas não altera dados dos donos
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000aa');

do $$
declare v_n int;
begin
  perform public._ok('master vê imóveis de todos',
    (select count(*) = 2 from public.imoveis where nome in ('Edifício Teste A', 'Casa de B')));
  perform public._ok('master vê pagamentos de A', (select count(*) >= 3 from public.pagamentos));
  perform public._ok('master vê o resumo dos donos',
    (select count(*) = 4 from public.master_resumo_donos() where email like '%@teste.invalid'));
  perform public._ok('resumo mostra o recebido de A',
    (select recebido_mes >= 0 and imoveis = 1 and unidades = 2 and unidades_ocupadas = 1
       from public.master_resumo_donos() where email = 'a@teste.invalid'));

  update public.imoveis set nome = 'Alterado pelo master' where nome = 'Edifício Teste A';
  get diagnostics v_n = row_count;
  perform public._ok('master não altera imóveis de donos', v_n = 0);

  update public.pagamentos set observacao = 'x';
  get diagnostics v_n = row_count;
  perform public._ok('master não altera pagamentos de donos', v_n = 0);
end $$;

-- ---------------------------------------------------------------------
-- 2FA: com o fator ativado, só a sessão com código (aal2) acessa
-- ---------------------------------------------------------------------
reset role;
insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-8000-0000000000a1', 'teste', 'totp', 'verified', now(), now());
set local role authenticated;

select set_config('request.jwt.claims', json_build_object(
  'sub', '00000000-0000-4000-8000-0000000000a1', 'role', 'authenticated', 'aal', 'aal1')::text, true);

do $$
begin
  perform public._ok('com 2FA ativo, sessão só com senha não lê imóveis', (select count(*) = 0 from public.imoveis));
  perform public._ok('com 2FA ativo, sessão só com senha não lê pagamentos', (select count(*) = 0 from public.pagamentos));
  perform public._ok('meu_acesso avisa que falta o código', (select precisa_2fa from public.meu_acesso()));
  begin
    insert into public.imoveis (nome) values ('Sem código');
    perform public._ok('com 2FA ativo, sessão só com senha não grava', false);
  exception when insufficient_privilege then
    perform public._ok('com 2FA ativo, sessão só com senha não grava', true);
  end;
end $$;

select set_config('request.jwt.claims', json_build_object(
  'sub', '00000000-0000-4000-8000-0000000000a1', 'role', 'authenticated', 'aal', 'aal2')::text, true);

do $$
begin
  perform public._ok('com o código (aal2) o dono lê os dados', (select count(*) = 1 from public.imoveis));
  perform public._ok('com o código, meu_acesso não pede 2FA', (select not precisa_2fa from public.meu_acesso()));
end $$;

-- ---------------------------------------------------------------------
-- Mais garantias: reajustes, ajustes, auditoria e lista de masters
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000b1');

do $$
declare v_n int;
begin
  perform public._ok('B não vê reajustes de A', (select count(*) = 0 from public.reajustes));

  update public.configuracoes set chave_pix = 'golpe'
   where dono_id = '00000000-0000-4000-8000-0000000000a1';
  get diagnostics v_n = row_count;
  perform public._ok('B não altera os ajustes de A', v_n = 0);

  update public.inquilinos set telefone = '11900000000'
   where dono_id = '00000000-0000-4000-8000-0000000000a1';
  get diagnostics v_n = row_count;
  perform public._ok('B não altera inquilinos de A', v_n = 0);

  begin
    insert into public.auditoria (tabela, acao) values ('imoveis', 'delete');
    perform public._ok('ninguém grava direto na auditoria', false);
  exception when insufficient_privilege then
    perform public._ok('ninguém grava direto na auditoria', true);
  end;

  begin
    delete from public.auditoria;
    get diagnostics v_n = row_count;
    perform public._ok('ninguém apaga a auditoria', v_n = 0);
  exception when insufficient_privilege then
    perform public._ok('ninguém apaga a auditoria', true);
  end;

  begin
    perform 1 from privado.masters;
    perform public._ok('lista de masters é inacessível', false);
  exception when insufficient_privilege then
    perform public._ok('lista de masters é inacessível', true);
  end;

  begin
    perform public.master_definir_situacao('00000000-0000-4000-8000-0000000000b1', 'ativo');
    perform public._ok('dono não se promove pelo painel master', false);
  exception when others then
    perform public._ok('dono não se promove pelo painel master', true);
  end;
end $$;

select public._como('00000000-0000-4000-8000-0000000000aa');

do $$
declare v_n int;
begin
  perform public._ok('master vê reajustes de A', (select count(*) > 0 from public.reajustes));
  update public.configuracoes set chave_pix = 'x'
   where dono_id = '00000000-0000-4000-8000-0000000000a1';
  get diagnostics v_n = row_count;
  perform public._ok('master não altera ajustes de donos', v_n = 0);
end $$;

-- ---------------------------------------------------------------------
-- Dono bloqueado perde o acesso, inclusive de leitura
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000aa');
select public.master_definir_situacao('00000000-0000-4000-8000-0000000000b1', 'bloqueado');
select public._como('00000000-0000-4000-8000-0000000000b1');

do $$
begin
  perform public._ok('bloqueado não lê os próprios imóveis', (select count(*) = 0 from public.imoveis));
  perform public._ok('bloqueado aparece como bloqueado', (select situacao = 'bloqueado' from public.meu_acesso()));
end $$;

-- ---------------------------------------------------------------------
-- Visitante sem login não acessa nada
-- ---------------------------------------------------------------------
reset role;
set local role anon;

do $$
begin
  begin
    perform 1 from public.imoveis;
    perform public._ok('visitante sem login não lê imóveis', false);
  exception when insufficient_privilege then
    perform public._ok('visitante sem login não lê imóveis', true);
  end;
  begin
    perform public.gerar_pagamentos();
    perform public._ok('visitante sem login não executa funções', false);
  exception when insufficient_privilege then
    perform public._ok('visitante sem login não executa funções', true);
  end;
end $$;

reset role;

-- Resultado: a transação é desfeita, mas o resultado é exibido antes.
select n, ok, teste, detalhe from public._testes order by n;

rollback;
