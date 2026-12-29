import {citacao, comArtigo, nomeCompleto, pelo} from "@/lib/formatar";
import {porNumero} from "@/lib/diplomas";
import type {Artigo, Diploma} from "@/lib/tipos";

const e = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function avisoArtigo(a: Artigo): string {
    if (!a.efeito || !a.por) return "";
    const autor = porNumero(a.por)!;
    const [prep] = pelo(autor.numero).split(" ");
    return `<p class="aviso ${a.efeito}"><b>${a.efeito === "revogado" ? "Revogado" : "Alterado"}</b> ${prep} <a href="${autor.url}">${e(nomeCompleto(autor))}</a>.`
        + `${a.efeito === "alterado" ? " O texto abaixo é o anterior à alteração." : " O texto abaixo é o que existia antes da revogação."}</p>`;
}

/**
 * O texto da lei vai como HTML já feito. Não muda depois de chegar, e assim o browser não tem de
 * voltar a percorrer milhares de elementos em React antes de a página responder.
 */
export function TextoDiploma({d}: {d: Diploma}) {
    return <div className="texto-lei" dangerouslySetInnerHTML={{__html: emHtml(d)}}/>;
}

function emHtml(d: Diploma): string {
    const base = d.elementos.some((x) => x.tipo === "parte") ? 3 : 2;
    let dentroDeDivisao = false;
    return d.elementos.map((x) => {
        if (x.tipo === "parte") {
            dentroDeDivisao = false;
            return `<h2 id="${x.id}" class="parte">${e(x.texto)}</h2>`;
        }
        if (x.tipo === "divisao") {
            dentroDeDivisao = true;
            const [nome, ...resto] = x.texto.split(" — ");
            return `<h${base} id="${x.id}" class="divisao n${x.nivel}"><span>${e(nome)}</span> ${e(resto.join(" — "))}</h${base}>`;
        }
        if (x.tipo === "assinatura") return `<div class="assinatura">${x.linhas.map((l) => `<p>${e(l)}</p>`).join("")}</div>`;
        const a = x.artigo;
        const n = dentroDeDivisao ? base + 1 : base;
        return `<article id="${a.id}" class="artigo" data-k="${a.k}" data-dica="${e([a.rotulo, a.epigrafe].filter(Boolean).join(": "))}">`
            + `<h${n}><span>${a.rotulo}</span> ${e(a.epigrafe)}</h${n}>${avisoArtigo(a)}<div class="corpo">`
            + a.blocos.map((b) => `<p class="${b.tipo}">${b.marca ? `<span class="marca-item">${b.marca}</span> ` : ""}${e(b.texto)}</p>`).join("")
            + `</div><div class="accoes"><button type="button" data-citar="${e(citacao(d, a.rotulo, a.noDecreto))}" aria-label="Copiar citação do ${a.rotulo}">Copiar citação</button>`
            + `<button type="button" data-ligar="${a.id}" aria-label="Copiar ligação para o ${a.rotulo}">Copiar ligação</button></div></article>`;
    }).join("");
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
