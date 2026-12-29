import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import {blocos} from "./texto";
import {comArtigo, listaArtigos, pelo} from "./formatar";
import type {Artigo, ArtigosAfectados, Diploma, DiplomaMeta, Efeito, Elemento, Estado, EstadoTexto, Relacao, TipoRelacao} from "./tipos";

// O build corre dentro de site/, por isso a raiz do repositório é "..".
const RAIZ = path.join(process.cwd(), "..");
const ESTADOS: Estado[] = ["em vigor", "alterada", "revogada", "por confirmar"];
const TEXTOS: EstadoTexto[] = ["completo", "so-pdf", "em-falta"];
const NIVEIS = ["Título", "Capítulo", "Secção", "Subsecção"];

/** O YAML converte datas sem aspas em Date: normalizamos sempre para AAAA-MM-DD. */
function str(v: unknown): string {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    return v == null ? "" : String(v);
}

function expande(lista: string): Set<number> {
    const s = new Set<number>();
    for (const parte of lista.split(",")) {
        const [a, b = a] = parte.split("-").map(Number);
        for (let n = a; n <= b; n++) s.add(n);
    }
    return s;
}

function corpo(md: string, decreto: string, afectados: ArtigosAfectados[], erro: (m: string) => never) {
    const elementos: Elemento[] = [];
    const artigos: Artigo[] = [];
    const temAnexo = /^# /m.test(md);
    let noDecreto = temAnexo;
    let actual: {artigo: Artigo; paragrafos: string[]} | null = null;
    let assinatura: string[] | null = null;
    let esperado = 1;
    let divisoes = 0;

    const fecha = () => {
        if (!actual) return;
        if (!actual.paragrafos.length) erro(`${actual.artigo.rotulo} está vazio`);
        actual.artigo.blocos = blocos(actual.paragrafos);
        actual = null;
    };

    if (temAnexo) elementos.push({tipo: "parte", id: "decreto", texto: decreto});

    for (const linha of md.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
        if (linha.startsWith("# ")) {
            fecha();
            assinatura = null;
            noDecreto = false;
            esperado = 1;
            elementos.push({tipo: "parte", id: "regulamento", texto: linha.slice(2)});
        } else if (linha.startsWith("## ")) {
            fecha();
            assinatura = null;
            const texto = linha.slice(3);
            const nivel = Math.max(0, NIVEIS.findIndex((n) => texto.startsWith(n)));
            elementos.push({tipo: "divisao", id: `divisao-${++divisoes}`, texto, nivel});
        } else if (linha.startsWith("### ")) {
            fecha();
            assinatura = null;
            const m = linha.match(/^### Artigo (\d+)\.º(-[A-Z])?(?: — (.+))?$/);
            if (!m) return erro(`título de artigo que não se percebe: "${linha}"`);
            const n = Number(m[1]);
            if (!m[2]) {
                if (n !== esperado) erro(`esperava o artigo ${esperado}.º e encontrou o ${n}.º`);
                esperado = n + 1;
            }
            const af = noDecreto || m[2] ? undefined : afectados.find((a) => expande(a.artigos).has(n));
            const artigo: Artigo = {
                k: artigos.length,
                id: `${noDecreto ? "decreto-" : ""}artigo-${n}${(m[2] ?? "").toLowerCase()}`,
                rotulo: `Artigo ${n}.º${m[2] ?? ""}`,
                epigrafe: m[3] ?? "",
                noDecreto,
                blocos: [],
                efeito: af?.efeito,
                por: af?.por,
            };
            artigos.push(artigo);
            elementos.push({tipo: "artigo", artigo});
            actual = {artigo, paragrafos: []};
        } else if (linha === "---") {
            fecha();
            assinatura = [];
            elementos.push({tipo: "assinatura", linhas: assinatura});
        } else if (assinatura) {
            assinatura.push(linha);
        } else if (actual) {
            actual.paragrafos.push(linha);
        } else {
            erro(`texto fora de um artigo: "${linha.slice(0, 60)}"`);
        }
    }
    fecha();
    return {elementos, artigos};
}

function le(pasta: "leis" | "regulamentos", ficheiro: string): Diploma {
    const erro = (m: string): never => {
        throw new Error(`${pasta}/${ficheiro}: ${m}`);
    };
    const {data: f, content} = matter(fs.readFileSync(path.join(RAIZ, pasta, ficheiro), "utf8"));
    const slug = ficheiro.replace(/\.md$/, "");
    const estado = str(f.estado) as Estado;
    const texto = str(f.texto) as EstadoTexto;
    const fonteEstado: string[] = ([] as unknown[]).concat(f.fonte_estado ?? []).map(str);
    for (const c of ["tipo", "titulo", "numero", "data_publicacao", "actualizado_em"]) if (!str(f[c])) erro(`falta "${c}"`);
    if (!ESTADOS.includes(estado)) erro(`estado desconhecido: "${estado}"`);
    if (!TEXTOS.includes(texto)) erro(`texto desconhecido: "${texto}"`);
    if (estado === "em vigor" && !fonteEstado.length) erro(`"em vigor" precisa de "fonte_estado". Sem fonte, usa "por confirmar"`);
    if (texto === "so-pdf" && !f.pdf) erro(`"so-pdf" precisa de "pdf"`);
    if (f.pdf && !fs.existsSync(path.join(RAIZ, "dados-brutos", str(f.pdf)))) erro(`o PDF não está em dados-brutos/`);
    if (texto !== "completo" && content.trim()) erro(`tem texto, mas está marcado "${texto}"`);

    const afectados = ((f.artigos_afectados ?? []) as Record<string, unknown>[]).map((a) => ({
        artigos: str(a.artigos), efeito: str(a.efeito) as Efeito, por: str(a.por),
    }));
    const relacoes = ((f.relacoes ?? []) as Record<string, unknown>[]).map((r) => ({tipo: str(r.tipo) as TipoRelacao, alvo: str(r.alvo)}));
    const decreto = relacoes.some((r) => r.tipo === "republica") ? "Decreto de alteração" : "Decreto de aprovação";
    const {elementos, artigos} = corpo(content, decreto, afectados, erro);
    if (texto === "completo" && !artigos.length) erro(`"completo", mas sem artigos`);

    return {
        slug, pasta, url: `/${pasta}/${slug}`,
        tipo: str(f.tipo), titulo: str(f.titulo), tituloCurto: str(f.titulo_curto) || str(f.titulo),
        numero: str(f.numero), data: str(f.data_publicacao),
        estado, fonteEstado, tema: ((f.tema ?? []) as unknown[]).map(str),
        dr: str(f.dr) || undefined, pdf: str(f.pdf) || undefined, texto,
        revisto: f.revisto === true, verificadoEm: str(f.verificado_em) || undefined, actualizadoEm: str(f.actualizado_em),
        anexoCitacao: str(f.anexo_citacao) || undefined, nota: str(f.nota) || undefined,
        relacoes,
        afectados, elementos, artigos,
    };
}

let guardados: Diploma[] | null = null;

/** Todos os diplomas, do mais recente ao mais antigo. */
export function diplomas(): Diploma[] {
    if (guardados && process.env.NODE_ENV === "production") return guardados;
    const lista = (["leis", "regulamentos"] as const).flatMap((pasta) =>
        fs.readdirSync(path.join(RAIZ, pasta)).filter((f) => f.endsWith(".md")).map((f) => le(pasta, f)));
    for (const d of lista) {
        for (const a of d.afectados) {
            if (!lista.some((x) => x.numero === a.por)) throw new Error(`${d.slug}: não há ficha de "${a.por}"`);
        }
        for (const r of d.relacoes) {
            if (!r.alvo.includes(" ") && !lista.some((x) => x.slug === r.alvo)) throw new Error(`${d.slug}: não há "${r.alvo}"`);
        }
    }
    return (guardados = lista.sort((a, b) => b.data.localeCompare(a.data) || a.numero.localeCompare(b.numero)));
}

export const diploma = (pasta: string, slug: string) => diplomas().find((d) => d.pasta === pasta && d.slug === slug);
export const porNumero = (numero: string) => diplomas().find((d) => d.numero === numero);
export const comTexto = () => diplomas().filter((d) => d.texto === "completo").sort((a, b) => a.data.localeCompare(b.data));
export const ultimaActualizacao = () => diplomas().map((d) => d.actualizadoEm).sort().at(-1)!;

export interface Ligacao {
    antes: string; // "altera e republica o "
    nome: string;
    url?: string;
}

const junta = (tipos: string[]) => tipos.join(" e ");

/** O que este diploma faz a outros, por palavras. */
export function faz(d: DiplomaMeta): Ligacao[] {
    const porAlvo = new Map<string, Relacao[]>();
    for (const r of d.relacoes) porAlvo.set(r.alvo, [...(porAlvo.get(r.alvo) ?? []), r]);
    return [...porAlvo].map(([alvo, rel]) => {
        const x = diplomas().find((y) => y.slug === alvo);
        const nome = x?.numero ?? alvo;
        const [artigo] = comArtigo(nome);
        // quando só alguns artigos foram revogados, diz quais
        const parcial = x?.estado !== "revogada" && x?.afectados.find((a) => a.por === d.numero && a.efeito === "revogado");
        if (parcial) return {antes: `revoga os artigos ${listaArtigos(parcial.artigos)} d${artigo} `, nome, url: x!.url};
        return {antes: `${junta(rel.map((r) => r.tipo))} ${artigo} `, nome, url: x?.url};
    });
}

const PARTICIPIO: Record<TipoRelacao, string> = {revoga: "revogad", altera: "alterad", republica: "republicad"};

/** O que outros diplomas fizeram a este. */
export function sofre(d: DiplomaMeta): Ligacao[] {
    const g = d.numero.startsWith("Lei") ? "a" : "o";
    return diplomas().flatMap((x) => {
        const tipos = x.relacoes.filter((r) => r.alvo === d.slug).map((r) => r.tipo);
        if (!tipos.length) return [];
        const parcial = d.estado !== "revogada" && d.afectados.find((a) => a.por === x.numero && a.efeito === "revogado");
        const verbo = parcial ? `artigos ${listaArtigos(parcial.artigos)} revogados` : junta(tipos.map((t) => PARTICIPIO[t] + g));
        return [{antes: `${verbo} ${pelo(x.numero).split(" ")[0]} `, nome: x.numero, url: x.url}];
    });
}
