// Roda os testes de banco (supabase/testes/*.sql) no projeto vinculado e
// mostra um resumo. Os testes rodam dentro de uma transação desfeita:
// nada fica gravado. Sai com código 1 se algum teste falhar.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";

let falhas = 0;
for (const arquivo of readdirSync("supabase/testes").filter((a) => a.endsWith(".sql"))) {
  const saida = execFileSync(
    "npx",
    ["supabase", "db", "query", "--remote", "--yes", "-o", "json", "-f", `supabase/testes/${arquivo}`],
    { encoding: "utf8", shell: process.platform === "win32", stdio: ["ignore", "pipe", "inherit"] },
  );
  const { rows } = JSON.parse(saida.slice(saida.indexOf("{")));
  const erros = rows.filter((r) => !r.ok);
  falhas += erros.length;
  console.log(`${arquivo}: ${rows.length - erros.length}/${rows.length} testes passaram`);
  for (const e of erros) console.log(`  ✗ ${e.teste}${e.detalhe ? ` (${e.detalhe})` : ""}`);
}
process.exit(falhas ? 1 : 0);
