"use client";

import {useRouter} from "next/navigation";
import {useEffect, useRef, useState, type CSSProperties, type ReactNode} from "react";
import type {Troco} from "@/lib/friso";
import type {Tecido} from "@/lib/tecido";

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
    /** faixa fina, durante a pesquisa: sem traçado à chegada */
    fita?: boolean;
}

const quadrado = (t: Troco, altura: number, k: number, m = 0) =>
    `M${t.x + Math.floor(k / altura) + m} ${(k % altura) + m}h${1 - 2 * m}v${1 - 2 * m}h${2 * m - 1}z`;

/** O desenho é uma imagem; por cima só se pinta o que muda. A lista de diplomas e o índice fazem o mesmo com o teclado. */
export function Friso({nome, trocos, largura, altura, acesos, artigo, aoEntrar, className = "", children, fita = false}: Props) {
    const router = useRouter();
    const tela = useRef<HTMLDivElement>(null);
    const [ponto, setPonto] = useState<{t: number; k: number}>();
    const [, redesenha] = useState(0);
    const alvo = ponto && artigo(ponto.t, ponto.k);

    const lona = useRef<HTMLCanvasElement>(null);
    const fio = useRef<Tecido>(undefined);
    const [vivo, setVivo] = useState(false);
    const luzes = useRef(acesos);

    // quem pede menos movimento fica com a imagem e os quadrados
    useEffect(() => {
        const caixa = tela.current!, c = lona.current!;
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let acabou = false;
        const janela = caixa.closest<HTMLElement>(".friso")!;
        const olha = () => {
            const celula = caixa.clientWidth / largura;
            if (celula) fio.current?.olha(janela.scrollLeft / celula, (janela.scrollLeft + janela.clientWidth) / celula);
        };
        const tamanho = new ResizeObserver(() => {
            olha();
            fio.current?.mede(caixa.clientWidth, caixa.clientHeight);
        });
        janela.addEventListener("scroll", olha, {passive: true});
        const vista = new IntersectionObserver(([e]) => fio.current?.mostra(e.isIntersecting));
        void Promise.all([import("@/lib/tecido"), fetch(`/friso/${nome}.svg`).then((r) => (r.ok ? r.text() : Promise.reject(r.status)))]).then(([{Tecido}, svg]) => {
            if (acabou) return;
            const cor = (n: string) => getComputedStyle(caixa).getPropertyValue(n).trim();
            const t = (fio.current = new Tecido(c, svg, trocos, largura, altura, {achado: cor("--achado"), revogado: cor("--revogado"), campo: cor("--campo")}, fita));
            olha();
            t.mede(caixa.clientWidth, caixa.clientHeight);
            tamanho.observe(caixa);
            vista.observe(caixa);
            if (!fita) t.nasce();
            if (luzes.current) t.acende(luzes.current);
            setVivo(true);
        }, () => {});
        return () => {
            acabou = true;
            janela.removeEventListener("scroll", olha);
            tamanho.disconnect();
            vista.disconnect();
            fio.current?.larga();
            fio.current = undefined;
        };
        // o friso de uma página não muda enquanto ela está aberta
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [nome]);

    const chave = acesos?.map((s) => [...s].join()).join("|");
    useEffect(() => {
        luzes.current = acesos;
        fio.current?.acende(acesos);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- a chave diz se mudou
    }, [chave]);

    const lugar = (e: {clientX: number; clientY: number}) => {
        const r = tela.current!.getBoundingClientRect();
        return {x: ((e.clientX - r.left) / r.width) * largura, y: ((e.clientY - r.top) / r.height) * altura};
    };
    const onde = (e: {clientX: number; clientY: number}) => {
        const {x, y: dentro} = lugar(e);
        const y = Math.floor(dentro);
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
        <div className={`friso ${className}${vivo ? " vivo" : ""}`} style={{"--largura": largura, "--altura": altura} as CSSProperties}>
            <div className="pano">
                <div className="tela" ref={tela} aria-hidden="true" onMouseEnter={() => void aoEntrar?.().then(() => redesenha((n) => n + 1))}
                     onMouseMove={(e) => {
                         const p = onde(e);
                         fio.current?.toca(lugar(e), p?.t, p?.k);
                         if (p?.t !== ponto?.t || p?.k !== ponto?.k) setPonto(p);
                     }}
                     onMouseLeave={() => {
                         fio.current?.toca();
                         setPonto(undefined);
                     }}
                     onTouchStart={(e) => fio.current?.toca(lugar(e.touches[0]))}
                     onTouchMove={(e) => fio.current?.toca(lugar(e.touches[0]))}
                     onTouchEnd={() => fio.current?.toca()}
                     onTouchCancel={() => fio.current?.toca()}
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
                    <canvas ref={lona}/>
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
