# Gestor de Aluguéis

Sistema web para administrar imóveis alugados: prédios e condomínios, seus
apartamentos, inquilinos, contratos e o recebimento mensal do aluguel.
Feito para ser simples de usar, inclusive por pessoas mais velhas: letras
grandes, botões grandes e situações sempre com cor, ícone e texto.

## O que faz

- **Imóveis e unidades**: quantos quiser; cadastro de vários apartamentos de uma vez;
  campos extras por imóvel (condomínio, água, IPTU…) somados ao aluguel
- **Inquilinos**: nome, CPF, RG, telefone, e-mail e contato de emergência. CPF e RG
  ficam **criptografados**. Espaço para anexos (em breve)
- **Contratos**: quanto tempo o inquilino mora no imóvel, há quanto tempo está **sem
  reajuste**, aniversário do contrato, histórico de reajustes
- **Pagamentos**: cobranças do mês geradas sozinhas; **"Recebi tudo hoje"** com um
  toque; pagamento parcial; multa e juros **configuráveis** por dono; cobrança pelo
  **WhatsApp** com mensagem pronta e chave Pix
- **Painel com avisos inteligentes** (cada um pode ser ligado ou desligado): atraso,
  vencimento próximo, fim de contrato, aniversário, tempo sem reajuste, unidade vaga,
  cadastro incompleto
- **Relatórios** por ano e por imóvel, com planilha para o Excel
- **Contas**: vários donos, cada um vê só os próprios dados; conta **master** aprova
  novos donos e consulta tudo em modo somente leitura
- Funciona no celular e pode ser **instalado na tela inicial**

## Tecnologia

| Parte | Escolha |
|---|---|
| Site | Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind 4 |
| Banco e login | Supabase (Postgres, Auth com verificação em duas etapas) |
| Hospedagem | Vercel (região São Paulo, `gru1`) |
| Testes | Vitest (regras de negócio) e SQL (segurança do banco) |

## Segurança

- **Row Level Security** em todas as tabelas; chaves estrangeiras compostas
  `(id, dono_id)` impedem ligar dados de donos diferentes
- Novas contas ficam **aguardando aprovação** do master; contas bloqueadas perdem
  o acesso na hora
- **Verificação em duas etapas** (app autenticador) exigida pelo próprio banco
  quando ativada
- CPF e RG criptografados com **AES-256-GCM** no servidor; busca por CPF via HMAC
- Pagamentos não podem ser apagados; toda alteração vai para a **auditoria**
- Cabeçalhos de segurança (CSP, HSTS, X-Frame-Options…), senhas com 10+ caracteres
- A chave secreta do Supabase **não é usada** pelo site

## Desenvolvimento

```bash
npm install
cp .env.example .env.local   # preencha os valores
npm run dev
```

| Comando | O que faz |
|---|---|
| `npm test` | testes das regras (cobrança, avisos, datas, CSV, criptografia) |
| `npm run db:testes` | testes de segurança do banco (rodam numa transação desfeita) |
| `npm run db:push` | aplica as migrações em `supabase/migrations` |
| `npm run db:tipos` | regenera os tipos do banco |

Variáveis de ambiente (ver `.env.example`):

- `CHAVE_CRIPTOGRAFIA` — 32 bytes em base64 (`openssl rand -base64 32`). **Guarde
  com cuidado: sem ela os CPFs e RGs já gravados não podem ser lidos.**

## Publicação

No ar em **https://gestoralugueis.vercel.app** (a página `/saude` responde `ok` quando a
chave de criptografia está configurada).

Para publicar do zero:


1. Na Vercel: *Add New → Project → Import* `rodrigosgh/GestorAlugueis`
2. Em *Environment Variables*, adicione `CHAVE_CRIPTOGRAFIA` (mesmo valor do `.env.local`)
3. *Deploy*. Cada PR mesclado no `main` publica uma nova versão
4. No Supabase (*Authentication → URL Configuration*), troque o *Site URL* pelo
   endereço publicado (ou edite `supabase/config.jsonc` e rode
   `npx supabase config push --remote`)

## Etapas

O projeto foi construído em etapas, cada uma com issue e PR no GitHub
(milestone **Versão 1.0**).
