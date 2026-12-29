"use client";

import {useMemo, useState} from "react";
import {Sona, pontoEm} from "./Sona";
import {useConsulta} from "@/lib/consulta";
import {usePesquisa} from "@/lib/pesquisa";
import type {Efeito} from "@/lib/tipos";

export function SonaDiploma({url, total, afectados}: {url: string; total: number; afectados: [number, Efeito][]}) {
    const q = useConsulta();
    const {indice, resultado} = usePesquisa(q);
    const [ponto, setPonto] = useState<{k: number; x: number; y: number; texto: string; id: string}>();
    const mapa = useMemo(() => new Map(afectados), [afectados]);
    const acesos = resultado && new Set(resultado.artigos.filter((a) => indice!.diplomas[a.diploma].url === url).map((a) => a.k));
    return (
        // o índice ao lado faz o mesmo com o teclado
        <div className={`sona-diploma${ponto ? " aponta" : ""}`} aria-hidden="true"
             onMouseMove={(e) => {
                 const k = pontoEm(e.currentTarget.querySelector("svg")!, e.clientX, e.clientY, total);
                 const a = k === undefined ? null : document.querySelector<HTMLElement>(`article[data-k="${k}"]`);
                 if (k === undefined || !a) return setPonto(undefined);
                 const r = e.currentTarget.getBoundingClientRect();
                 setPonto({k, x: e.clientX - r.left, y: e.clientY - r.top, texto: a.dataset.dica!, id: a.id});
             }}
             onMouseLeave={() => setPonto(undefined)}
             onClick={(e) => {
                 const k = pontoEm(e.currentTarget.querySelector("svg")!, e.clientX, e.clientY, total);
                 const a = document.querySelector(`article[data-k="${k}"]`);
                 if (a) location.hash = a.id;
             }}>
            <Sona total={total} acesos={acesos} afectados={mapa} apontado={ponto?.k}/>
            {ponto && <span className="dica" style={{left: ponto.x, top: ponto.y}}>{ponto.texto}</span>}
        </div>
    );
}
