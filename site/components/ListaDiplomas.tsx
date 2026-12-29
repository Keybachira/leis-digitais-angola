"use client";

import {Ir} from "@/components/Ir";
import {useState, ViewTransition} from "react";
import {Estado} from "./Estado";
import {ano, textoLegivel, unido} from "@/lib/formatar";
import type {DiplomaMeta} from "@/lib/tipos";

export type LinhaDiploma = Pick<DiplomaMeta, "url" | "pasta" | "numero" | "titulo" | "estado" | "data" | "texto">;

export function ListaDiplomas({diplomas}: {diplomas: LinhaDiploma[]}) {
    const [tipo, setTipo] = useState("");
    const [estado, setEstado] = useState("");
    const [texto, setTexto] = useState("");
    const [aberto, setAberto] = useState(false);
    const lista = diplomas.filter((d) => (!tipo || d.pasta === tipo) && (!estado || d.estado === estado) && (!texto || d.texto === texto));
    const filtrado = !!(tipo || estado || texto);

    return (
        <section id="diplomas" aria-labelledby="t-diplomas">
            <div className="topo-lista">
                <h2 id="t-diplomas">Diplomas</h2>
                <button type="button" className="abre-filtros" aria-expanded={aberto} aria-controls="filtros" onClick={() => setAberto(!aberto)}>
                    Filtrar
                </button>
                <div className={`filtros${aberto ? " aberto" : ""}`} id="filtros">
                    <label>Tipo
                        <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                            <option value="">Todos</option>
                            <option value="leis">Leis</option>
                            <option value="regulamentos">Decretos</option>
                        </select>
                    </label>
                    <label>Estado
                        <select value={estado} onChange={(e) => setEstado(e.target.value)}>
                            <option value="">Todos</option>
                            {[...new Set(diplomas.map((d) => d.estado))].sort().map((e) => <option key={e} value={e}>{e === "por confirmar" ? "Por confirmar" : e === "alterada" ? "Alterados" : e === "revogada" ? "Revogados" : "Em vigor"}</option>)}
                        </select>
                    </label>
                    <label>Texto
                        <select value={texto} onChange={(e) => setTexto(e.target.value)}>
                            <option value="">Todos</option>
                            {(["completo", "so-pdf", "em-falta"] as const).map((t) => <option key={t} value={t}>{textoLegivel[t]}</option>)}
                        </select>
                    </label>
                </div>
            </div>
            <p className="so-leitor" role="status">{filtrado ? `${lista.length} de ${diplomas.length} diplomas` : ""}</p>
            <ul className="diplomas">
                {lista.map((d) => (
                    <li key={d.url}>
                        <Ir href={d.url}>
                            <ViewTransition name={`numero-${d.url.split("/").at(-1)}`} share="numero" default="none"><span className="cifra">{unido(d.numero.split(" ").at(-1)!)}</span></ViewTransition>
                            <span className="nome">
                                <span className="titulo">{d.titulo}</span>
                                <span className="numero">{d.numero.split(" n.º")[0]}, {ano(d.data)}</span>
                            </span>
                            <Estado estado={d.estado} numero={d.numero}/>
                            <span className={`texto ${d.texto}`}>{textoLegivel[d.texto]}</span>
                        </Ir>
                    </li>
                ))}
            </ul>
            {!lista.length && (
                <p className="vazio">Nenhum diploma com estes filtros. <button type="button" className="ligacao" onClick={() => {
                    setTipo("");
                    setEstado("");
                    setTexto("");
                }}>Limpar filtros</button></p>
            )}
        </section>
    );
}
