import Link from "next/link";
import {citacao, comArtigo, nomeCompleto, pelo} from "@/lib/formatar";
import {porNumero} from "@/lib/diplomas";
import type {Artigo, Diploma} from "@/lib/tipos";

function Titulo({nivel, ...p}: {nivel: number; id?: string; className?: string; children: React.ReactNode}) {
    const H = `h${nivel}` as "h2" | "h3" | "h4";
    return <H {...p}/>;
}

export function AvisoArtigo({artigo}: {artigo: Artigo}) {
    if (!artigo.efeito || !artigo.por) return null;
    const autor = porNumero(artigo.por)!;
    const [prep] = pelo(autor.numero).split(" ");
    return (
        <p className={`aviso ${artigo.efeito}`}>
            <b>{artigo.efeito === "revogado" ? "Revogado" : "Alterado"}</b> {prep} <Link href={autor.url} prefetch={false}>{nomeCompleto(autor)}</Link>.
            {artigo.efeito === "alterado" ? " O texto abaixo é o anterior à alteração." : " O texto abaixo é o que existia antes da revogação."}
        </p>
    );
}

export function TextoDiploma({d}: {d: Diploma}) {
    const temPartes = d.elementos.some((e) => e.tipo === "parte");
    const base = temPartes ? 3 : 2;
    let dentroDeDivisao = false;
    return d.elementos.map((e, i) => {
        if (e.tipo === "parte") {
            dentroDeDivisao = false;
            return <h2 key={i} id={e.id} className="parte">{e.texto.charAt(0) + e.texto.slice(1)}</h2>;
        }
        if (e.tipo === "divisao") {
            dentroDeDivisao = true;
            const [nome, ...resto] = e.texto.split(" — ");
            return <Titulo key={i} nivel={base} id={e.id} className={`divisao n${e.nivel}`}><span>{nome}</span> {resto.join(" — ")}</Titulo>;
        }
        if (e.tipo === "assinatura") {
            return <div key={i} className="assinatura">{e.linhas.map((l) => <p key={l}>{l}</p>)}</div>;
        }
        const a = e.artigo;
        return (
            <article key={i} id={a.id} className="artigo" data-k={a.k} data-dica={[a.rotulo, a.epigrafe].filter(Boolean).join(": ")}>
                <Titulo nivel={dentroDeDivisao ? base + 1 : base}><span>{a.rotulo}</span> {a.epigrafe}</Titulo>
                <AvisoArtigo artigo={a}/>
                <div className="corpo">
                    {a.blocos.map((b, j) => (
                        <p key={j} className={b.tipo}>{b.marca && <><span className="marca-item">{b.marca}</span> </>}{b.texto}</p>
                    ))}
                </div>
                <div className="accoes">
                    <button type="button" data-citar={citacao(d, a.rotulo, a.noDecreto)} aria-label={`Copiar citação do ${a.rotulo}`}>Copiar citação</button>
                    <button type="button" data-ligar={a.id} aria-label={`Copiar ligação para o ${a.rotulo}`}>Copiar ligação</button>
                </div>
            </article>
        );
    });
}

/** Aviso do topo: diz quem alterou ou revogou, com ligação. */
export function AvisoDiploma({d}: {d: Diploma}) {
    if (d.estado !== "alterada" && d.estado !== "revogada") return null;
    return (
        <p className={`aviso ${d.estado === "revogada" ? "revogado" : "alterado"}`}>
            <b>{comArtigo(d.numero).startsWith("a ") ? "Esta lei foi" : "Este decreto foi"} {d.estado === "revogada" ? "revogad" : "alterad"}{d.numero.startsWith("Lei") ? "a" : "o"}.</b>{" "}
            {d.estado === "revogada" ? "Está aqui para consulta histórica." : "Os artigos afectados têm um aviso próprio."}
        </p>
    );
}
