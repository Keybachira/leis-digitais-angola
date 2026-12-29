"use client";

import {useRouter} from "next/navigation";
import {useRef, useState, type CSSProperties, type MouseEvent, type ReactNode} from "react";
import type {Troco} from "@/lib/friso";

interface Props {
    nome: string;
    trocos: Troco[];
    largura: number;
    altura: number;
    /** pontos acesos em cada troço */
    acesos?: Set<number>[];
    /** nome e âncora de um artigo, quando já se conhece */
    artigo: (troco: number, k: number) => {id: string; texto: string} | undefined;
    aoEntrar?: () => Promise<void>;
    className?: string;
    children?: ReactNode;
}

const quadrado = (t: Troco, altura: number, k: number, m = 0) =>
    `M${t.x + Math.floor(k / altura) + m} ${(k % altura) + m}h${1 - 2 * m}v${1 - 2 * m}h${2 * m - 1}z`;

/** O desenho é uma imagem; por cima só se pinta o que muda. A lista de diplomas e o índice fazem o mesmo com o teclado. */
export function Friso({nome, trocos, largura, altura, acesos, artigo, aoEntrar, className = "", children}: Props) {
    const router = useRouter();
    const tela = useRef<HTMLDivElement>(null);
    const [ponto, setPonto] = useState<{t: number; k: number}>();
    const [, redesenha] = useState(0);
    const alvo = ponto && artigo(ponto.t, ponto.k);

    const onde = (e: MouseEvent) => {
        const r = tela.current!.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * largura, y = Math.floor(((e.clientY - r.top) / r.height) * altura);
        const t = trocos.findIndex((s) => x >= s.x && x < s.x + s.colunas);
        if (t < 0 || y < 0 || y >= altura) return undefined;
        const k = Math.floor(x - trocos[t].x) * altura + y;
        return k < trocos[t].total ? {t, k} : undefined;
    };

    const pinta = (quais: (t: Troco, i: number) => Iterable<number>, m?: number) => trocos.map((t, i) => [...quais(t, i)].map((k) => quadrado(t, altura, k, m)).join("")).join("");
    const revogados = pinta((t) => t.afectados.filter((a) => a[1] === "revogado").map((a) => a[0]));
    const alterados = pinta((t) => t.afectados.filter((a) => a[1] === "alterado").map((a) => a[0]), 0.33);
    const centro = alvo && trocos[ponto!.t].x + Math.floor(ponto!.k / altura) + 0.5;

    return (
        <div className={`friso ${className}`} style={{"--largura": largura, "--altura": altura} as CSSProperties}>
            <div className="pano">
                <div className="tela" ref={tela} aria-hidden="true" onMouseEnter={() => void aoEntrar?.().then(() => redesenha((n) => n + 1))}
                     onMouseMove={(e) => {
                         const p = onde(e);
                         if (p?.t !== ponto?.t || p?.k !== ponto?.k) setPonto(p);
                     }}
                     onMouseLeave={() => setPonto(undefined)}
                     onClick={(e) => {
                         const p = onde(e);
                         if (!p) return;
                         const a = artigo(p.t, p.k);
                         const {url} = trocos[p.t];
                         if (a && location.pathname === url) location.hash = a.id;
                         else router.push(a ? `${url}#${a.id}` : url);
                     }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- SVG gerado no build */}
                    <img src={`/friso/${nome}.svg`} alt="" width={largura * 10} height={altura * 10} fetchPriority="low"/>
                    <svg viewBox={`0 0 ${largura} ${altura}`}>
                        {revogados && <path className="revogados" d={revogados}/>}
                        {alterados && <path className="alterados" d={alterados}/>}
                        {acesos && <path className="acesos" d={pinta((_, i) => acesos[i] ?? [])}/>}
                        {ponto && <path className="apontado" d={quadrado(trocos[ponto.t], altura, ponto.k)}/>}
                    </svg>
                    {alvo && (
                        <span className="dica" style={{left: `${(centro! / largura) * 100}%`, bottom: `${100 - ((ponto!.k % altura) / altura) * 100}%`, translate: `${(-centro! / largura) * 100}% -8px`}}>{alvo.texto}</span>
                    )}
                </div>
                {children}
            </div>
        </div>
    );
}
