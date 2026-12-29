import {diplomas, sofre} from "./diplomas";
import {citacao, estadoLegivel, maiuscula, pelo} from "./formatar";
import {artigosDe, percursos} from "./percursos";
import {SITIO} from "./sitio";
import type {Artigo, Diploma} from "./tipos";

/*
 * Os textos em ficheiros abertos, para programas e IAs. Vêm da mesma fonte que as páginas.
 * Cada artigo leva consigo os avisos: quem lê só esse ficheiro também fica a saber o que falta confirmar.
 */

const AVISO = "Projecto independente, sem ligação ao Governo. Não substitui o Diário da República nem aconselhamento jurídico.";

const ficheiro = (d: Diploma, a?: Artigo) => `${SITIO}/dados/${d.slug}${a ? `/${a.id}` : ""}.json`;
const textoDe = (a: Artigo) => a.blocos.map((b) => (b.marca ? `${b.marca} ${b.texto}` : b.texto)).join("\n");

function avisos(d: Diploma, a?: Artigo): string[] {
    const r: string[] = [];
    if (a?.efeito) r.push(`Este artigo foi ${a.efeito} ${pelo(a.por!)}. O texto aqui é o anterior.`);
    if (d.estado === "por confirmar") r.push("Vigência por confirmar: não há fonte que garanta que o diploma continua em vigor.");
    if (d.estado === "revogada") r.push("Diploma revogado. Serve só para consulta.");
    for (const s of sofre(d)) r.push(maiuscula(`${s.antes}${s.nome}.`));
    if (d.texto === "completo" && !d.revisto) r.push("Texto extraído do PDF, ainda por rever. Confirme no original.");
    if (d.texto !== "completo") r.push("O texto deste diploma não está disponível aqui. Não o cite de memória.");
    if (d.nota) r.push(d.nota);
    return r;
}

const ficha = (d: Diploma) => ({
    id: d.slug,
    numero: d.numero,
    titulo: d.titulo,
    data: d.data,
    diario_da_republica: d.dr,
    estado: estadoLegivel(d.estado, d.numero),
    fontes_do_estado: d.fonteEstado,
    tema: d.tema,
    texto: d.texto,
    revisto: d.revisto,
    avisos: avisos(d),
    pagina: SITIO + d.url,
    pdf: d.pdf && `${SITIO}/pdf/${encodeURIComponent(d.pdf)}`,
    dados: d.texto === "completo" ? ficheiro(d) : undefined,
});

const resumo = (d: Diploma, a: Artigo) => ({artigo: a.rotulo, epigrafe: a.epigrafe || undefined, efeito: a.efeito, dados: ficheiro(d, a)});

/** Caminho dentro de /dados → conteúdo. */
export function ficheiros(): Map<string, unknown> {
    const lista = diplomas();
    const f = new Map<string, unknown>();
    f.set("indice.json", {
        aviso: AVISO,
        diplomas: lista.map(ficha),
        percursos: percursos.map((p) => ({
            id: p.id,
            nome: p.nome,
            pagina: `${SITIO}/criar/${p.id}`,
            artigos: artigosDe(p).flatMap(({diploma: d, artigos}) => artigos.map((a) => ({diploma: d.numero, ...resumo(d, a)}))),
        })),
    });
    for (const d of lista.filter((x) => x.texto === "completo")) {
        let parte = "";
        const divisoes: {nivel: number; texto: string}[] = [];
        const artigos = d.elementos.flatMap((e) => {
            if (e.tipo === "parte") {
                parte = e.texto;
                divisoes.length = 0;
            } else if (e.tipo === "divisao") {
                while (divisoes.length && divisoes.at(-1)!.nivel >= e.nivel) divisoes.pop();
                divisoes.push(e);
            }
            if (e.tipo !== "artigo") return [];
            const a = e.artigo;
            return [{a, onde: [parte, ...divisoes.map((x) => x.texto)].filter(Boolean).join(" > ") || undefined}];
        });
        f.set(`${d.slug}.json`, {
            aviso: AVISO,
            ...ficha(d),
            artigos: artigos.map(({a, onde}) => ({...resumo(d, a), onde, texto: textoDe(a)})),
        });
        for (const {a, onde} of artigos) {
            f.set(`${d.slug}/${a.id}.json`, {
                citacao: citacao(d, a.rotulo, a.noDecreto),
                epigrafe: a.epigrafe || undefined,
                onde,
                texto: textoDe(a),
                estado_do_diploma: estadoLegivel(d.estado, d.numero),
                efeito: a.efeito,
                avisos: avisos(d, a),
                pagina: `${SITIO}${d.url}#${a.id}`,
                pdf: d.pdf && `${SITIO}/pdf/${encodeURIComponent(d.pdf)}`,
                aviso: AVISO,
            });
        }
    }
    // só números e epígrafes, para escolher o artigo sem descarregar as leis inteiras
    f.set("artigos.json", {
        aviso: AVISO,
        como_ler: `O texto de cada artigo está em ${SITIO}/dados/{diploma}/{id}.json`,
        diplomas: lista.filter((d) => d.texto === "completo").map((d) => ({
            diploma: d.slug,
            numero: d.numero,
            estado: estadoLegivel(d.estado, d.numero),
            artigos: d.artigos.map((a) => [a.id, a.epigrafe, ...(a.efeito ? [a.efeito] : [])]),
        })),
    });
    return f;
}
