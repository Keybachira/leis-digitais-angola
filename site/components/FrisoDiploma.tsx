"use client";

import {Friso} from "./Friso";
import {useConsulta} from "@/lib/consulta";
import type {Troco} from "@/lib/friso";
import {usePesquisa} from "@/lib/pesquisa";

/** O friso de um diploma: apontar mostra o artigo, clicar leva lá. */
export function FrisoDiploma({nome, troco, altura}: {nome: string; troco: Troco; altura: number}) {
    const {indice, resultado} = usePesquisa(useConsulta());
    const acesos = resultado && [new Set(resultado.artigos.filter((a) => indice!.diplomas[a.diploma].url === troco.url).map((a) => a.k))];
    return (
        <Friso nome={nome} trocos={[troco]} largura={troco.colunas} altura={altura} acesos={acesos} className="so"
               artigo={(_, k) => {
                   const a = document.querySelector<HTMLElement>(`article[data-k="${k}"]`);
                   return a ? {id: a.id, texto: a.dataset.dica!} : undefined;
               }}/>
    );
}
