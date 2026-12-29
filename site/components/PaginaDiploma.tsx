import type {Metadata} from "next";
import {ViewTransition} from "react";
import {Ir} from "@/components/Ir";
import {Copiar} from "./Copiar";
import {Estado} from "./Estado";
import {Indice, type Grupo} from "./Indice";
import {Ligacoes} from "./Ligacoes";
import {FioLeitura} from "./FioLeitura";
import {FrisoDiploma} from "./FrisoDiploma";
import {AvisoDiploma, TextoDiploma} from "./TextoDiploma";
import {diplomas, faz, porNumero, sofre} from "@/lib/diplomas";
import {data, estadoLegivel, listaArtigos, maiuscula, nomeCompleto, unido} from "@/lib/formatar";
import {alturaDe, trocos} from "@/lib/friso";
import {REPO, SITIO} from "@/lib/sitio";
import type {Diploma, Efeito} from "@/lib/tipos";

export function metadados(d: Diploma): Metadata {
    const texto = d.texto === "completo" ? `Texto artigo a artigo (${d.artigos.length} artigos), com pesquisa e citação.` : d.texto === "so-pdf" ? "PDF original do Diário da República." : "Ficha do diploma. O texto ainda está em falta.";
    const descricao = `${nomeCompleto(d)}: ${d.titulo}. Estado: ${estadoLegivel(d.estado, d.numero)}. ${texto}`;
    return {
        title: `${d.numero}: ${d.titulo}`,
        description: descricao,
        alternates: {canonical: d.url},
        openGraph: {title: `${d.numero}: ${d.titulo}`, description: descricao, url: d.url, type: "article", images: ["/partilha.png"]},
    };
}

function jsonLd(d: Diploma) {
    const alvo = (nome: string, url?: string) => ({"@type": "Legislation", name: nome, ...(url && {url: SITIO + url})});
    const rel = (tipos: string[]) => d.relacoes.filter((r) => tipos.includes(r.tipo)).map((r) => {
        const x = diplomas().find((y) => y.slug === r.alvo);
        return alvo(x?.numero ?? r.alvo, x?.url);
    });
    const revoga = rel(["revoga"]), altera = rel(["altera"]);
    return {
        "@context": "https://schema.org",
        "@type": "Legislation",
        name: d.titulo,
        legislationIdentifier: d.numero,
        legislationType: d.tipo,
        legislationDate: d.data,
        datePublished: d.data,
        dateModified: d.actualizadoEm,
        inLanguage: "pt-AO",
        url: SITIO + d.url,
        legislationJurisdiction: {"@type": "Country", name: "Angola"},
        ...(d.estado === "revogada" && {legislationLegalForce: "https://schema.org/NotInForce"}),
        ...(d.estado === "em vigor" && {legislationLegalForce: "https://schema.org/InForce"}),
        ...(revoga.length && {legislationRepeals: revoga}),
        ...(altera.length && {legislationChanges: altera}),
        ...(d.pdf && {encoding: {"@type": "LegislationObject", encodingFormat: "application/pdf", contentUrl: `${SITIO}/pdf/${encodeURIComponent(d.pdf)}`}}),
    };
}

function gruposDe(d: Diploma): Grupo[] {
    const g: Grupo[] = [];
    for (const e of d.elementos) {
        if (e.tipo === "parte") g.push({id: e.id, titulo: maiuscula(e.texto.toLowerCase()), nivel: 9, artigos: []});
        else if (e.tipo === "divisao") g.push({id: e.id, titulo: e.texto.replace(" — ", ": "), nivel: e.nivel, artigos: []});
        else if (e.tipo === "artigo") {
            if (!g.length) g.push({id: "texto", titulo: "", nivel: 0, artigos: []});
            const {id, k, rotulo, epigrafe, efeito, blocos} = e.artigo;
            // sem epígrafe, mostra as primeiras palavras do artigo
            const nome = epigrafe || `${blocos[0].texto.split(" ").slice(0, 6).join(" ")}…`;
            g.at(-1)!.artigos.push({id, k, rotulo, nome, efeito});
        }
    }
    return g;
}

export function PaginaDiploma({d}: {d: Diploma}) {
    const tem = (e: Efeito) => d.artigos.some((a) => a.efeito === e);
    const altura = alturaDe(d.artigos.length);
    const troco = trocos([d], altura).trocos[0];
    const pdf = d.pdf && `/pdf/${encodeURIComponent(d.pdf)}`;
    const relacoes = [...sofre(d), ...faz(d)];
    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd(d)).replace(/</g, "\\u003c")}}/>
            <section className={`campo topo diploma${d.artigos.length ? " com-friso" : ""}`} id="conteudo">
                <div className="rosto">
                    <p className="cifra"><span>{d.tipo}</span> <ViewTransition name={`numero-${d.slug}`} share="numero" default="none"><b>{unido(d.numero.split(" ").at(-1)!)}</b></ViewTransition></p>
                    <h1>{d.titulo}</h1>
                    <ul className="ficha">
                        <li><Estado estado={d.estado} numero={d.numero}/></li>
                        <li>{data(d.data)}{d.dr && <>, Diário da República, {unido(d.dr)}</>}</li>
                        {d.revisto && d.verificadoEm && d.texto === "completo" && <li>Verificado em {data(d.verificadoEm)}</li>}
                        {pdf && <li><a href={pdf}>Abrir o PDF original</a></li>}
                    </ul>
                </div>
                {d.artigos.length > 0 && (
                    <figure>
                        <FrisoDiploma nome={d.slug} troco={troco} altura={altura}/>
                        <figcaption>
                            {d.artigos.length} artigos, um por ponto.
                            {tem("revogado") && <span className="chave revogado">revogado</span>}
                            {tem("alterado") && <span className="chave alterado">alterado</span>}
                        </figcaption>
                    </figure>
                )}
            </section>
            {d.artigos.length > 0 && <FioLeitura troco={troco}/>}
            <div className={`leitor${d.artigos.length ? "" : " sem-texto"}`}>
                {d.artigos.length > 0 && <Indice url={d.url} grupos={gruposDe(d)}/>}
                <main className="leitura" id="texto">
                    <div className="avisos">
                        <AvisoDiploma d={d}/>
                        <Ligacoes className="relacoes" ligacoes={relacoes}/>
                        {d.texto !== "completo" && d.afectados.map((a) => {
                            const x = porNumero(a.por)!;
                            return <p key={a.por}>{a.efeito === "alterado" ? "Alterado" : "Revogado"}: artigo {listaArtigos(a.artigos)}, pelo <Ir href={x.url}>{unido(a.por)}</Ir>.</p>;
                        })}
                        {d.fonteEstado.length > 0 && (
                            <p>Fonte do estado: {d.fonteEstado.map((f, i) => <span key={f}>{i > 0 && ", "}<a href={f}>{new URL(f).hostname.replace("www.", "")}</a></span>)}. Falta confirmar no Diário da República.</p>
                        )}
                        {d.artigos.length > 0 && !d.revisto && <p>Texto extraído do PDF, ainda por rever. Confirme no <a href={pdf}>original</a>.</p>}
                        {d.nota && <p>{d.nota}</p>}
                    </div>
                    {d.artigos.length > 0 ? <><TextoDiploma d={d}/><Copiar/></> : <SemTexto d={d} pdf={pdf}/>}
                </main>
            </div>
        </>
    );
}

function SemTexto({d, pdf}: {d: Diploma; pdf?: string}) {
    const assunto = `${REPO}/issues/new?title=${encodeURIComponent(`Texto: ${d.numero}`)}`;
    return (
        <section className="sem-texto-corpo">
            {pdf ? (
                <>
                    <h2>Este diploma ainda só está em PDF</h2>
                    <p>O original é uma digitalização, sem texto que se possa pesquisar. Falta transcrevê-lo artigo a artigo.</p>
                    <p><a className="botao" href={pdf}>Abrir o PDF original</a></p>
                </>
            ) : (
                <>
                    <h2>Falta o texto deste diploma</h2>
                    <p>Ainda não temos o PDF do Diário da República. Sem ele, não publicamos o texto.</p>
                </>
            )}
            <h2>Como ajudar</h2>
            <p>
                {pdf ? "Transcreva o texto a partir do PDF, sem corrigir nada, " : "Se tiver o PDF oficial, envie-o "}
                {pdf ? "e envie-o" : ""} através de <a href={assunto}>uma mensagem no GitHub</a>. O formato está explicado em <a href={`${REPO}/blob/main/CONTRIBUINDO.md`}>Como contribuir</a>.
            </p>
        </section>
    );
}
