import { Paperclip } from "lucide-react";

/** Espaço reservado para anexos (contrato, documentos). Em desenvolvimento. */
export function Anexos() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-borda bg-fundo p-6 text-center">
      <Paperclip aria-hidden className="size-8 text-suave" />
      <p className="font-bold">Anexos (contrato, documentos, fotos)</p>
      <p className="text-suave">Em breve você poderá guardar os arquivos aqui.</p>
      <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-900">Em breve</span>
    </div>
  );
}
