"use client";

import {useEffect, useMemo, useState} from "react";
import {consulta, dobra, PALAVRA, responde, type Consulta} from "./texto";
import type {IndicePesquisa} from "./tipos";

interface Preparado {
    diploma: number;
    k: number;
    id: string;
    rotulo: string;
    epigrafe: string;
    texto: string;
    efeito: string;
    numero: string;
}

export interface Indice {
    diplomas: (IndicePesquisa["diplomas"][number] & {palavras: string[]})[];
    artigos: Preparado[];
    /** palavra dobrada → [forma escrita, vezes] */
    vocabulario: Map<string, [string, number]>;
    /** palavra dobrada → em que artigos está, e quantas vezes */
    noTexto: Map<string, Map<number, number>>;
    naEpigrafe: Map<string, Set<number>>;
}

export interface Resultado {
    consulta: Consulta;
    diplomas: Indice["diplomas"];
    artigos: Preparado[];
}

const respira = () => new Promise<void>((r) => setTimeout(r));

/** Prepara os textos aos poucos, para quem escreve não sentir. */
async function prepara(bruto: IndicePesquisa): Promise<Indice> {
    const vocabulario: Indice["vocabulario"] = new Map();
    const noTexto: Indice["noTexto"] = new Map();
    const naEpigrafe: Indice["naEpigrafe"] = new Map();
    const dobradas = new Map<string, string>();
    const palavras = (s: string) => (s.match(PALAVRA) ?? []).map((p) => {
        let d = dobradas.get(p);
        if (d === undefined) dobradas.set(p, (d = dobra(p)));
        return [p, d] as const;
    });
    const artigos: Preparado[] = [];
    let inicio = performance.now();
    for (const [diploma, k, id, rotulo, epigrafe, texto, efeito] of bruto.artigos) {
        const i = artigos.length;
        for (const [p, d] of palavras(texto)) {
            let sitios = noTexto.get(d);
            if (!sitios) noTexto.set(d, (sitios = new Map()));
            sitios.set(i, (sitios.get(i) ?? 0) + 1);
            const v = vocabulario.get(d);
            if (v) v[1]++;
            else vocabulario.set(d, [p.toLowerCase(), 1]);
        }
        for (const [, d] of palavras(epigrafe)) {
            const sitios = naEpigrafe.get(d);
            if (sitios) sitios.add(i);
            else naEpigrafe.set(d, new Set([i]));
        }
        artigos.push({diploma, k, id, rotulo, epigrafe, texto, efeito, numero: rotulo.replace(/\D/g, "")});
        if (performance.now() - inicio > 12) {
            await respira();
            inicio = performance.now();
        }
    }
    return {
        vocabulario, noTexto, naEpigrafe, artigos,
        diplomas: bruto.diplomas.map((d) => ({...d, palavras: palavras(`${d.numero} ${d.titulo} ${d.tema}`).map((p) => p[1])})),
    };
}

let pedido: Promise<Indice> | null = null;
let pronto: Indice | undefined;

export const indiceCarregado = () => pronto;

export function carrega(): Promise<Indice> {
    pedido ??= fetch("/indice-pesquisa.json")
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then(prepara)
        .then((i) => (pronto = i))
        .catch((e) => {
            pedido = null;
            throw e;
        });
    return pedido;
}

export function procura(indice: Indice, q: string): Resultado {
    const c = consulta(q);
    if (!c.termos.length && !c.artigo) return {consulta: c, diplomas: [], artigos: []};
    const doDiploma = indice.diplomas.map((d) => c.termos.map((t) => d.palavras.some((p) => responde(p, t))));
    // os termos seguidos, com "de", "da"… pelo meio: "proteção dados" encontra "protecção de dados"
    const frase = c.termos.length > 1
        ? new RegExp(c.termos.join("[a-z-]*(?:\\s+(?:d?[aeo]s?|em|n[ao]s?))*\\s+"))
        : null;
    const pontuados: [Preparado, number][] = [];

    // de cada termo às palavras que lhe respondem, e daí aos artigos
    const porTermo = c.termos.map((t) => {
        const vezes = new Map<number, number>();
        const epigrafe = new Set<number>();
        for (const [p, sitios] of indice.noTexto) if (responde(p, t)) for (const [i, n] of sitios) vezes.set(i, (vezes.get(i) ?? 0) + n);
        for (const [p, sitios] of indice.naEpigrafe) if (responde(p, t)) for (const i of sitios) epigrafe.add(i);
        return {vezes, epigrafe};
    });

    for (const [i, a] of indice.artigos.entries()) {
        if (c.artigo && a.numero !== c.artigo) continue;
        let pontos = 0;
        let noArtigo = !!c.artigo;
        const todos = c.termos.every((t, j) => {
            const vezes = porTermo[j].vezes.get(i) ?? 0;
            const naEpigrafe = porTermo[j].epigrafe.has(i);
            const noNumero = a.numero === t;
            if (vezes || naEpigrafe || noNumero) noArtigo = true;
            pontos += (naEpigrafe ? 12 : 0) + (noNumero ? 10 : 0) + Math.min(vezes, 6);
            return vezes || naEpigrafe || noNumero || doDiploma[a.diploma][j];
        });
        if (!todos || !noArtigo) continue;
        if (frase?.test(dobra(a.epigrafe))) pontos += 25;
        else if (frase?.test(dobra(a.texto))) pontos += 15;
        pontuados.push([a, pontos]);
    }
    return {
        consulta: c,
        diplomas: c.termos.length && !c.artigo ? indice.diplomas.filter((_, i) => doDiploma[i].every(Boolean)) : [],
        artigos: pontuados.sort((x, y) => y[1] - x[1] || x[0].diploma - y[0].diploma || x[0].k - y[0].k).map((x) => x[0]),
    };
}

/** Termos parecidos que existem mesmo nos textos. */
export function sugestoes(indice: Indice, c: Consulta): string[] {
    const achadas = new Map<string, number>();
    for (const t of c.termos) {
        if (t.length < 4) continue;
        for (const [p, [forma, vezes]] of indice.vocabulario) {
            if (p.length < 4 || p.includes("-") || /\d/.test(p)) continue;
            const d = distancia(t, p.slice(0, t.length + 1), 2);
            if (d <= (t.length > 6 ? 2 : 1) || p.startsWith(t.slice(0, Math.max(4, t.length - 3)))) {
                achadas.set(forma, vezes - d * 5);
            }
        }
    }
    const melhores = [...achadas].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    const vistas = new Set<string>();
    const unicas = melhores.filter((f) => {
        const r = dobra(f).slice(0, 7);
        return vistas.has(r) ? false : vistas.add(r);
    });
    const base = ["consumidor", "domínio", "contrato", "publicidade"].filter((f) => indice.vocabulario.has(dobra(f)));
    return [...new Set([...unicas.slice(0, 4), ...base])].slice(0, 6);
}

function distancia(a: string, b: string, max: number): number {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let linha = Array.from({length: b.length + 1}, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const nova = [i];
        for (let j = 1; j <= b.length; j++) {
            nova[j] = Math.min(linha[j] + 1, nova[j - 1] + 1, linha[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        linha = nova;
    }
    return linha[b.length];
}

export type EstadoIndice = {indice?: Indice; falhou?: boolean};

/** Carrega o índice só quando há algo para procurar. */
export function usePesquisa(q: string): EstadoIndice & {resultado?: Resultado; tenta: () => void} {
    const [{indice, falhou}, define] = useState<EstadoIndice>({});
    const [vez, outraVez] = useState(0);
    const precisa = !!q.trim();
    useEffect(() => {
        if (!precisa || indice) return;
        let vivo = true;
        carrega().then((i) => vivo && define({indice: i}), () => vivo && define({falhou: true}));
        return () => {
            vivo = false;
        };
    }, [precisa, indice, vez]);
    const resultado = useMemo(() => (indice && precisa ? procura(indice, q) : undefined), [indice, precisa, q]);
    return {indice, falhou, resultado, tenta: () => {
        define({});
        outraVez((n) => n + 1);
    }};
}
