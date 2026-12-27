# Gestor de Aluguéis

Sistema para administrar imóveis alugados. Você cadastra os **imóveis**, os **apartamentos**
de cada um e os **inquilinos**, e acompanha mês a mês quem **já pagou** o aluguel, quem
**ainda vai pagar** e quem está **atrasado**.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- [Supabase](https://supabase.com): Postgres, autenticação e Row Level Security
- Deploy contínuo na [Vercel](https://vercel.com) (região São Paulo) a cada push na `main`

## Rodando localmente

Pré-requisito: Node.js 20 ou superior.

```bash
npm install
npm run dev
```

Acesse http://localhost:3000.

## Scripts

| Comando          | Descrição                                  |
| ---------------- | ------------------------------------------ |
| `npm run dev`    | Servidor de desenvolvimento                |
| `npm run build`  | Build de produção                          |
| `npm run lint`   | Verificação de código (ESLint)             |
| `npm test`       | Testes automatizados (Vitest)              |
