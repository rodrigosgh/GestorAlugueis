import { gerarIcone } from "@/lib/icone";

export const dynamic = "force-static";

export function GET() {
  return gerarIcone(512);
}
