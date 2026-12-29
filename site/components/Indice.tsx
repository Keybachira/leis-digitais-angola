"use client";

import {useEffect, useRef, useState} from "react";
import {defineConsulta, useConsulta} from "@/lib/consulta";
import {carrega, usePesquisa} from "@/lib/pesquisa";
import {dobra, PALAVRA, responde} from "@/lib/texto";
import type {Efeito} from "@/lib/tipos";

export interface Grupo {
    id: string;
    titulo: string;
    nivel: number;
    artigos: {id: string; k: number; rotulo: string; nome: string; efeito?: Efeito}[];
}

/** Pinta no próprio texto as palavras encontradas, sem mexer no HTML. */
function pinta(termos: string[]) {
    if (!("highlights" in CSS)) return;
    CSS.highlights.delete("achado");
    if (!termos.length) return;
    const realce = new Highlight();
    for (const alvo of document.querySelectorAll(".artigo h2, .artigo h3, .artigo h4, .artigo .corpo")) {
        const nos = document.createTreeWalker(alvo, NodeFilter.SHOW_TEXT);
        while (nos.nextNode()) {
            const no = nos.currentNode as Text;
            for (const m of no.data.matchAll(PALAVRA)) {
                const p = dobra(m[0]);
                if (!termos.some((t) => responde(p, t))) continue;
                const r = new Range();
                r.setStart(no, m.index);
                r.setEnd(no, m.index + m[0].length);
                realce.add(r);
            }
        }
    }
    CSS.highlights.set("achado", realce);
}

export function Indice({url, grupos}: {url: string; grupos: Grupo[]}) {
    const q = useConsulta();
    const {indice, resultado, falhou} = usePesquisa(q);
    const [actual, setActual] = useState("");
    const painel = useRef<HTMLDialogElement>(null);
    // o painel só se monta quando é aberto pela primeira vez
    const [montado, setMontado] = useState(false);
    const achados = resultado && new Set(resultado.artigos.filter((a) => indice!.diplomas[a.diploma].url === url).map((a) => a.id));
    const chave = resultado ? resultado.consulta.termos.join(" ") : "";

    useEffect(() => {
        const t = setTimeout(() => pinta(chave ? chave.split(" ") : []), 120);
        return () => clearTimeout(t);
    }, [chave]);
    useEffect(() => () => pinta([]), []);

    useEffect(() => {
        const visiveis = new Set<Element>();
        const artigos = [...document.querySelectorAll(".artigo")];
        const o = new IntersectionObserver((es) => {
            for (const e of es) {
                if (e.isIntersecting) visiveis.add(e.target);
                else visiveis.delete(e.target);
            }
            const a = artigos.find((x) => visiveis.has(x));
            if (a) setActual(a.id);
        }, {rootMargin: "-90px 0px -65% 0px"});
        artigos.forEach((a) => o.observe(a));
        return () => o.disconnect();
    }, []);

    const conteudo = (sufixo: string) => (
        <>
            <div className="procura-diploma">
                <label htmlFor={`q-${sufixo}`}>Pesquisar neste diploma</label>
                <input id={`q-${sufixo}`} type="search" value={q} autoComplete="off" autoCapitalize="none" spellCheck={false}
                       onFocus={() => void carrega().catch(() => {})} onChange={(e) => defineConsulta(e.target.value)}/>
                <p role="status">{q.trim() ? (falhou ? "Não foi possível carregar os textos." : !achados ? "A procurar…" : achados.size === 1 ? "1 artigo" : achados.size ? `${achados.size} artigos` : "Nenhum artigo neste diploma.") : ""}</p>
            </div>
            <Lista grupos={grupos} achados={achados} actual={actual} visivel={sufixo} aoEscolher={() => painel.current?.close()}/>
        </>
    );

    return (
        <>
            <aside className="indice" aria-label="Índice do diploma">{conteudo("lado")}</aside>
            <button type="button" className="abre-indice" onClick={() => {
                setMontado(true);
                painel.current?.showModal();
            }}>Índice</button>
            <dialog ref={painel} className="painel-indice" aria-label="Índice do diploma" onClick={(e) => e.target === e.currentTarget && painel.current?.close()}>
                <div className="miolo">
                    <button type="button" className="fecha" onClick={() => painel.current?.close()}>Fechar</button>
                    {montado && conteudo("painel")}
                </div>
            </dialog>
        </>
    );
}

function Lista({grupos, achados, actual, visivel, aoEscolher}: {grupos: Grupo[]; achados?: Set<string>; actual: string; visivel: string; aoEscolher: () => void}) {
    const caixa = useRef<HTMLElement>(null);
    useEffect(() => {
        const c = caixa.current;
        const a = c?.querySelector<HTMLElement>("[aria-current]");
        if (!c || !a || !c.clientHeight) return;
        const topo = a.offsetTop - c.offsetTop;
        if (topo < c.scrollTop + 40 || topo > c.scrollTop + c.clientHeight - 80) c.scrollTop = topo - c.clientHeight / 3;
    }, [actual]);
    return (
        <nav className="arvore" ref={caixa} aria-label={visivel === "lado" ? "Artigos" : "Artigos do diploma"}>
            {grupos.map((g) => {
                const artigos = achados ? g.artigos.filter((a) => achados.has(a.id)) : g.artigos;
                if (achados && !artigos.length) return null;
                return (
                    <div key={g.id} className={`grupo n${g.nivel}`}>
                        {g.titulo && <a className="nome-grupo" href={`#${g.id}`} onClick={aoEscolher}>{g.titulo}</a>}
                        {artigos.length > 0 && (
                            <ul>
                                {artigos.map((a) => (
                                    <li key={a.id}>
                                        <a href={`#${a.id}`} aria-current={actual === a.id ? "location" : undefined} onClick={aoEscolher}>
                                            <span className="n">{a.rotulo.replace("Artigo ", "")}</span>
                                            <span>{a.nome}{a.efeito && <span className={`efeito ${a.efeito}`}>{a.efeito}</span>}</span>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                );
            })}
        </nav>
    );
}
