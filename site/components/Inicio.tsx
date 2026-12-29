"use client";

import {useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode} from "react";
import {Marcado, excerto} from "./Marcado";
import {Estado} from "./Estado";
import {Friso} from "./Friso";
import {Ir} from "./Ir";
import {defineConsulta, useConsulta} from "@/lib/consulta";
import {efeitoLegivel, textoLegivel, unido} from "@/lib/formatar";
import {carrega, indiceCarregado, procura as pesquisa, sugestoes, usePesquisa} from "@/lib/pesquisa";
import type {Troco} from "@/lib/friso";
import {ALTURA_INICIO, ALTURA_PROCURA} from "@/lib/sitio";
import type {Efeito} from "@/lib/tipos";

interface Faixa {
    trocos: Troco[];
    largura: number;
}

const aquece = () => carrega().then(() => {}, () => {});
const TEMAS = ["consumidor", "domínio", "contrato", "publicidade"];
const PRIMEIROS = 10;
const PASSO = 20;
const conta = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);

export function Inicio({repouso, procura, children}: {repouso: Faixa; procura: Faixa; children: ReactNode}) {
    const q = useConsulta();
    const activa = !!q.trim();
    // o que se escreve aparece logo; os resultados vêm a seguir, sem prender o teclado
    const {indice, falhou, resultado, tenta} = usePesquisa(useDeferredValue(q));
    const acesos = useMemo(() => resultado && repouso.trocos.map((t) =>
        new Set(resultado.artigos.filter((a) => indice!.diplomas[a.diploma].url === t.url).map((a) => a.k))), [resultado, indice, repouso]);
    // apontar para um tema mostra, antes de clicar, onde ele está na lei
    const [previa, setPrevia] = useState<Set<number>[]>();
    const espreita = (tema: string) => {
        const i = indiceCarregado();
        if (!i) return void aquece();
        const {artigos} = pesquisa(i, tema);
        setPrevia(repouso.trocos.map((t) => new Set(artigos.filter((a) => i.diplomas[a.diploma].url === t.url).map((a) => a.k))));
    };
    const artigo = (t: number, k: number) => {
        const a = indiceCarregado()?.artigos.find((x) => x.k === k && indiceCarregado()!.diplomas[x.diploma].url === repouso.trocos[t].url);
        return a && {id: a.id, texto: [a.rotulo, a.epigrafe].filter(Boolean).join(": ")};
    };
    const campo = useRef<HTMLInputElement>(null);
    // com a página já pronta, os textos vêm em segundo plano; quem poupa dados só os recebe ao pesquisar
    useEffect(() => {
        const {connection} = navigator as Navigator & {connection?: {saveData?: boolean}};
        if (connection?.saveData) return;
        const espera = setTimeout(aquece, 1500);
        return () => clearTimeout(espera);
    }, []);
    const [mostra, setMostra] = useState({q: "", n: PRIMEIROS});
    const limite = mostra.q === q ? mostra.n : PRIMEIROS;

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
                               spellCheck={false} enterKeyHint="search" onFocus={aquece} onPointerEnter={aquece}
                               onChange={(e) => defineConsulta(e.target.value)}/>
                        {activa && <button type="button" className="limpar" onClick={() => escolhe("")}>Limpar</button>}
                    </div>
                </form>
                {!activa && (
                    <ul className="temas" aria-label="Temas para começar">
                        {TEMAS.map((t) => <li key={t}><button type="button" onClick={() => {
                            setPrevia(undefined);
                            escolhe(t);
                        }} onPointerEnter={(e) => e.pointerType === "mouse" && espreita(t)} onPointerLeave={() => setPrevia(undefined)}
                            onFocus={() => espreita(t)} onBlur={() => setPrevia(undefined)}>{t}</button></li>)}
                    </ul>
                )}
                <Friso nome="inicio" {...repouso} altura={ALTURA_INICIO} acesos={acesos ?? previa} artigo={artigo} aoEntrar={aquece} className="inteiro">
                    <Legenda trocos={repouso.trocos} largura={repouso.largura} acesos={acesos ?? previa} activa={activa}/>
                </Friso>
                {activa && (
                    <Friso nome="procura" {...procura} altura={ALTURA_PROCURA} acesos={acesos} artigo={artigo} className="fita" fita>
                        <Legenda trocos={procura.trocos} largura={procura.largura} acesos={acesos} activa/>
                    </Friso>
                )}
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
                                    <Ir className="resultado" href={d.url}>
                                        <span className="origem"><b>{unido(d.numero)}</b>Diploma</span>
                                        <span className="achado">
                                            <span className="epigrafe"><Marcado texto={d.titulo} termos={resultado.consulta.termos}/></span>
                                            <span className="detalhe"><Estado estado={d.estado} numero={d.numero}/> <span>{textoLegivel[d.texto]}</span></span>
                                        </span>
                                    </Ir>
                                </li>
                            ))}
                            {resultado.artigos.slice(0, limite).map((a) => {
                                const d = indice!.diplomas[a.diploma];
                                return (
                                    <li key={`${a.diploma}-${a.k}`}>
                                        <Ir className="resultado" href={`${d.url}?q=${encodeURIComponent(q.trim())}#${a.id}`}>
                                            <span className="origem"><b>{a.rotulo}</b>{unido(d.numero)}
                                                {a.efeito && <span className={`efeito ${a.efeito}`}>{efeitoLegivel[a.efeito as Efeito]}</span>}
                                            </span>
                                            <span className="achado">
                                                {a.epigrafe && <span className="epigrafe"><Marcado texto={a.epigrafe} termos={resultado.consulta.termos}/></span>}
                                                <span className="excerto"><Marcado texto={excerto(a.texto, resultado.consulta.termos)} termos={resultado.consulta.termos}/></span>
                                            </span>
                                        </Ir>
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

/** O nome de cada diploma, por baixo do seu troço. */
function Legenda({trocos, largura, acesos, activa}: {trocos: Troco[]; largura: number; acesos?: Set<number>[]; activa: boolean}) {
    return (
        <ul className="legenda">
            {trocos.map((t, i) => (
                <li key={t.url} style={{left: `${(t.x / largura) * 100}%`, width: `${(t.colunas / largura) * 100}%`}}>
                    <Ir href={t.url} aria-label={`${t.numero}: ${t.titulo}`} title={t.titulo}>
                        <b>{unido(t.numero.split(" ").at(-1)!)}</b>
                        <span>{activa && !acesos ? "…" : <Conta n={acesos ? acesos[i].size : t.total}/>}</span>
                    </Ir>
                </li>
            ))}
        </ul>
    );
}

/** No telemóvel, durante a pesquisa, só cabe o número. */
const Conta = ({n}: {n: number}) => <>{n}<span className="palavra"> {n === 1 ? "artigo" : "artigos"}</span></>;
