"use client";

import { useRouter } from "next/navigation";
import { FormPeca } from "../_componentes/form-peca";
import { api } from "../_componentes/cliente";

export default function NovaPeca() {
  const router = useRouter();
  return (
    <main>
      <h1 className="font-[family-name:var(--font-display)] text-[34px] font-medium leading-tight sm:text-[42px]">
        Nova peça
      </h1>
      <p className="mb-8 mt-2 max-w-prose text-[14px] opacity-60">
        Fotografe a peça e, se der, a etiqueta. Preencha só o que você sabe. Campo em branco fica em branco.
      </p>
      <FormPeca
        inicial={{}}
        textoBotao="Salvar peça"
        aoSalvar={async (dados) => {
          const { peca } = await api.criar(dados);
          router.replace(`/admin/guarda-roupa/peca/${peca.id}`);
        }}
      />
    </main>
  );
}
