"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import {useRef, useState, type MouseEvent, type ReactNode} from "react";
import {Marcado, excerto} from "./Marcado";
import {Estado} from "./Estado";
import {Sona, pontoEm} from "./Sona";
import {defineConsulta, useConsulta} from "@/lib/consulta";
import {efeitoLegivel, textoLegivel, unido} from "@/lib/formatar";
import {carrega, sugestoes, usePesquisa, type Indice} from "@/lib/pesquisa";
import type {Efeito} from "@/lib/tipos";

export interface Desenho {
    url: string;
    numero: string;
    titulo: string;
    estado: string;
    total: number;
    colunas: number;
}

const TEMAS = ["consumidor", "domínio", "contrato", "publicidade"];
const PASSO = 20;
const conta = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

export function Inicio({desenhos, children}: {desenhos: Desenho[]; children: ReactNode}) {
    const q = useConsulta();
    const activa = !!q.trim();
    const {indice, falhou, resultado, tenta} = usePesquisa(q);
    const campo = useRef<HTMLInputElement>(null);
    const [mostra, setMostra] = useState({q: "", n: PASSO});
    const limite = mostra.q === q ? mostra.n : PASSO;

    const escolhe = (t: string) => {
        defineConsulta(t);
        campo.current?.focus();
    };
    const total = resultado ? resultado.artigos.length : 0;

    return (
        <>
            <section className={`campo abertura${activa ? " a-procurar" : ""}`} id="conteudo">
                <form role="search" onSubmit={(e) => {
                    e.preventDefault();
                    campo.current?.blur();
                }}>
                    <h1><label htmlFor="q">O que diz a lei sobre</label></h1>
                    <div className="linha-campo">
                        <input ref={campo} id="q" type="search" value={q} placeholder="um tema…" autoComplete="off" autoCapitalize="none"
                               spellCheck={false} enterKeyHint="search" onFocus={() => void carrega().catch(() => {})}
                               onChange={(e) => defineConsulta(e.target.value)}/>
                        {activa && <button type="button" className="limpar" onClick={() => escolhe("")}>Limpar</button>}
                    </div>
                </form>
                {!activa && (
                    <ul className="temas" aria-label="Temas para começar">
                        {TEMAS.map((t) => <li key={t}><button type="button" onClick={() => escolhe(t)}>{t}</button></li>)}
                    </ul>
                )}
                <div className="mapa">
                    {desenhos.map((d) => (
                        <Mapa key={d.url} d={d} indice={indice} activa={activa}
                              acesos={resultado && new Set(resultado.artigos.filter((a) => indice!.diplomas[a.diploma].url === d.url).map((a) => a.k))}/>
                    ))}
                </div>
            </section>

            {activa && (
                <main className="pagina resultados">
                    <p className="total" role="status">
                        {falhou ? "Não foi possível carregar os textos." : !resultado ? "A procurar…"
                            : total || resultado.diplomas.length
                                ? [resultado.diplomas.length && conta(resultado.diplomas.length, "diploma", "diplomas"), total && conta(total, "artigo", "artigos")].filter(Boolean).join(" e ")
                                : `Nada encontrado para “${q.trim()}”.`}
                    </p>
                    {falhou && <button type="button" className="botao" onClick={tenta}>Tentar outra vez</button>}
                    {resultado && !total && !resultado.diplomas.length && (
                        <div className="vazio">
                            <p>Procurámos no texto, na epígrafe e no número dos artigos, e no título dos diplomas. Estes termos existem nos textos:</p>
                            <ul className="temas">
                                {sugestoes(indice!, resultado.consulta).map((t) => <li key={t}><button type="button" onClick={() => escolhe(t)}>{t}</button></li>)}
                            </ul>
                        </div>
                    )}
                    {resultado && (
                        <ol className="lista-resultados">
                            {resultado.diplomas.map((d) => (
                                <li key={d.url}>
                                    <Link className="resultado" href={d.url} prefetch={false}>
                                        <span className="origem"><b>{unido(d.numero)}</b>Diploma</span>
                                        <span className="achado">
                                            <span className="epigrafe"><Marcado texto={d.titulo} termos={resultado.consulta.termos}/></span>
                                            <span className="detalhe"><Estado estado={d.estado} numero={d.numero}/> <span>{textoLegivel[d.texto]}</span></span>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                            {resultado.artigos.slice(0, limite).map((a) => {
                                const d = indice!.diplomas[a.diploma];
                                return (
                                    <li key={`${a.diploma}-${a.k}`}>
                                        <Link className="resultado" href={`${d.url}?q=${encodeURIComponent(q.trim())}#${a.id}`} prefetch={false}>
                                            <span className="origem"><b>{a.rotulo}</b>{unido(d.numero)}
                                                {a.efeito && <span className={`efeito ${a.efeito}`}>{efeitoLegivel[a.efeito as Efeito]}</span>}
                                            </span>
                                            <span className="achado">
                                                {a.epigrafe && <span className="epigrafe"><Marcado texto={a.epigrafe} termos={resultado.consulta.termos}/></span>}
                                                <span className="excerto"><Marcado texto={excerto(a.texto, resultado.consulta.termos)} termos={resultado.consulta.termos}/></span>
                                            </span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                    {total > limite && (
                        <button type="button" className="botao" onClick={() => setMostra({q, n: limite + PASSO})}>
                            Mostrar mais {Math.min(PASSO, total - limite)} de {total}
                        </button>
                    )}
                </main>
            )}
            <div hidden={activa}>{children}</div>
        </>
    );
}

function Mapa({d, acesos, indice, activa}: {d: Desenho; acesos?: Set<number>; indice?: Indice; activa: boolean}) {
    const router = useRouter();
    const [ponto, setPonto] = useState<{k: number; x: number; y: number; texto: string; id: string}>();

    const aponta = (e: Pick<MouseEvent, "clientX" | "clientY" | "currentTarget">, i?: Indice) => {
        const svg = e.currentTarget.querySelector("svg")!;
        const k = pontoEm(svg, e.clientX, e.clientY, d.total);
        const a = k === undefined ? undefined : i?.artigos.find((x) => x.k === k && i.diplomas[x.diploma].url === d.url);
        if (!a) return setPonto(undefined);
        const r = e.currentTarget.getBoundingClientRect();
        setPonto({k: a.k, x: e.clientX - r.left, y: e.clientY - r.top, id: a.id, texto: [a.rotulo, a.epigrafe].filter(Boolean).join(": ")});
    };

    return (
        <Link className="diploma" href={d.url} prefetch={false} style={{"--colunas": d.colunas} as React.CSSProperties}
              onMouseEnter={() => void carrega().catch(() => {})}
              onMouseMove={(e) => {
                  if (indice) return aponta(e, indice);
                  // o evento perde o alvo depois do await: guarda-se só o que é preciso
                  const {clientX, clientY, currentTarget} = e;
                  void carrega().then((i) => aponta({clientX, clientY, currentTarget}, i), () => {});
              }}
              onMouseLeave={() => setPonto(undefined)}
              onClick={(e) => {
                  if (!ponto || e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  router.push(`${d.url}#${ponto.id}`);
              }}>
            <Sona total={d.total} acesos={acesos} apontado={ponto?.k} desenha/>
            {ponto && <span className="dica" aria-hidden="true" style={{left: ponto.x, top: ponto.y}}>{ponto.texto}</span>}
            <span className="legenda">
                <b><span className="longo">{unido(d.numero)}</span><span className="breve">{d.numero.split(" ").at(-1)}</span></b>
                <span className="titulo">{d.titulo}</span>
                <span className="conta">
                    {activa ? (acesos ? (acesos.size ? conta(acesos.size, "artigo", "artigos") : "nenhum") : "…") : `${d.total} artigos, ${d.estado}`}
                </span>
            </span>
        </Link>
    );
}
