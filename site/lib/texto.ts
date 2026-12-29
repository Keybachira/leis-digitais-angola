import type {Bloco} from "./tipos";

/* ---------- números, alíneas e subalíneas ---------- */

const MARCA = /^(\d{1,2}\.|[a-z]{1,3}\)|[ivx]+\.)\s*([\s\S]+)$/;
const ROMANO = /^[ivx]+$/;

/** "h" → "i", "hh" → "ii": a letra seguinte, com a mesma repetição (k, w e y podem faltar). */
function segue(antes: string, agora: string): boolean {
    if (!antes) return agora === "a" || agora === "aa";
    if (antes.length !== agora.length) return agora === "aa" && antes === "z";
    if (new Set(agora).size !== 1) return false;
    const salto = agora.charCodeAt(0) - antes.charCodeAt(0);
    return salto === 1 || (salto === 2 && "kwy".includes(String.fromCharCode(antes.charCodeAt(0) + 1)));
}

export function blocos(paragrafos: string[]): Bloco[] {
    const marcas = paragrafos.map((t) => t.match(MARCA));
    const nome = (i: number) => marcas[i]?.[1].replace(/[.)]$/, "") ?? "";
    let alinea = "";
    let romano = false;
    return paragrafos.map((texto, i) => {
        const m = marcas[i];
        if (!m) return {tipo: "p", texto};
        const n = nome(i);
        if (/^\d/.test(n)) {
            alinea = "";
            romano = false;
            return {tipo: "numero", marca: m[1], texto: m[2]};
        }
        const podeSerAlinea = segue(alinea, n) && !(n === "i" && nome(i + 1) === "ii");
        if (m[1].endsWith(".") || (ROMANO.test(n) && (!podeSerAlinea || (romano && n !== "i")))) {
            romano = true;
            return {tipo: "romano", marca: m[1], texto: m[2]};
        }
        alinea = n;
        romano = false;
        return {tipo: "alinea", marca: m[1], texto: m[2]};
    });
}

/* ---------- comparação sem acentos e nas duas grafias ---------- */

/** "protecção" e "proteção" dão o mesmo; "electrónica" e "eletrônica" também. */
export function dobra(s: string): string {
    return s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/cc|pc/g, "c")
        .replace(/ct|pt/g, "t");
}

export const PALAVRA = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu;
const VAZIAS = new Set("a o as os e de da do das dos em no na nos nas um uma para por com que ao se sobre lhe n".split(" "));

export interface Consulta {
    termos: string[];
    /** Quando se escreve "artigo 36". */
    artigo?: string;
}

/** Tira o plural, para que "contratos" encontre "contrato". */
function raiz(t: string): string {
    if (t.length < 5 || /\d/.test(t)) return t;
    if (t.endsWith("oes")) return t.slice(0, -3);
    if (/[rz]es$/.test(t)) return t.slice(0, -2);
    if (/[aei]is$/.test(t)) return t.slice(0, -2);
    if (/[aeiou]s$/.test(t)) return t.slice(0, -1);
    return t;
}

export function consulta(q: string): Consulta {
    let artigo: string | undefined;
    const resto = q.replace(/\bart(?:igos?|s?\.)?\s*(\d{1,3})(?![\d/])(?:\.?\s*[ºo°])?/iu, (_, n: string) => {
        artigo = n;
        return " ";
    });
    const todas = (resto.match(PALAVRA) ?? []).map((p) => dobra(p).replaceAll("-", ""));
    const uteis = todas.filter((t) => !VAZIAS.has(t));
    return {termos: [...new Set((uteis.length || artigo ? uteis : todas).map(raiz))], artigo};
}

/** Uma palavra do texto responde a um termo? Os números têm de ser iguais; o resto basta começar igual. */
export function responde(palavra: string, termo: string): boolean {
    if (/^\d+$/.test(termo)) return palavra === termo;
    if (!palavra.includes("-")) return palavra.startsWith(termo);
    return palavra.replaceAll("-", "").startsWith(termo) || palavra.split("-").some((p) => p.startsWith(termo));
}

/** Parte um texto em pedaços, com os encontrados assinalados. */
export function assinala(texto: string, termos: string[]): {t: string; sim: boolean}[] {
    const saida: {t: string; sim: boolean}[] = [];
    let i = 0;
    for (const m of texto.matchAll(PALAVRA)) {
        const p = dobra(m[0]);
        if (!termos.some((t) => responde(p, t))) continue;
        if (m.index > i) saida.push({t: texto.slice(i, m.index), sim: false});
        saida.push({t: m[0], sim: true});
        i = m.index + m[0].length;
    }
    if (i < texto.length) saida.push({t: texto.slice(i), sim: false});
    return saida;
}
