import type {Diploma, Efeito} from "./tipos";

/*
 * Um friso: cada ponto é um artigo, lido de cima para baixo e da esquerda para a direita, com uma só linha
 * à volta dos pontos de cada diploma. A linha passa pelo meio dos lados das células. Em cada lado pode
 * cruzar-se, ressaltar, ou correr ao lado; cada capítulo escolhe onde ressalta, e por isso tem o seu desenho.
 * Quando sobram laços soltos, muda-se um cruzamento onde dois se tocam: juntam-se sempre num só.
 */

export type Celula = [coluna: number, linha: number];

/** O que a página precisa de saber de um diploma para o friso. */
export interface Troco {
    url: string;
    numero: string;
    titulo: string;
    total: number;
    x: number;
    colunas: number;
    afectados: [number, Efeito][];
}

const FOLGA = 0.5; // espaço entre diplomas, em células

export function trocos(lista: Diploma[], altura: number): {trocos: Troco[]; largura: number} {
    let x = 0;
    const t = lista.map((d): Troco => {
        const colunas = Math.ceil(d.artigos.length / altura);
        const troco: Troco = {
            url: d.url, numero: d.numero, titulo: d.tituloCurto, total: d.artigos.length, x, colunas,
            afectados: d.artigos.filter((a) => a.efeito).map((a) => [a.k, a.efeito!]),
        };
        x += colunas + FOLGA;
        return troco;
    });
    return {trocos: t, largura: x - FOLGA};
}

/** Linhas do friso de um só diploma: poucas, para o desenho encher a página de lado a lado. */
export const alturaDe = (total: number) => Math.max(3, Math.round(Math.sqrt(total / 5.5)));

type Lado = 0 | 1 | 2 | 3; // cima, direita, baixo, esquerda
const enum Passagem { Cruza, Ressalta, Corre }

// cada célula tem quatro traços à volta do ponto; cada um liga dois lados
const LADOS: [Lado, Lado][] = [[0, 1], [1, 2], [2, 3], [3, 0]];
const MEIO = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]];
const CENTRO = [[0.75, 0.25], [0.75, 0.75], [0.25, 0.75], [0.25, 0.25]];

/** Onde a linha deixa de cruzar, em cada tipo de capítulo. */
const MOTIVOS: ((c: number, r: number, direita: boolean) => Passagem)[] = [
    (c, r, d) => ((c + r) % 3 ? Passagem.Cruza : d ? Passagem.Corre : Passagem.Ressalta),
    (c, r, d) => (r % 2 && (d ? c % 2 : !(c % 2)) ? Passagem.Ressalta : Passagem.Cruza),
    () => Passagem.Cruza,
    (c, r, d) => ((d ? (c * 2 + r) % 4 === 1 : (c + r * 2) % 4 === 2) ? (d ? Passagem.Ressalta : Passagem.Corre) : Passagem.Cruza),
    (c, r, d) => ((d ? c % 3 === 2 && r % 3 === 1 : r % 3 === 2 && c % 3 === 1) ? Passagem.Ressalta : Passagem.Cruza),
];

function lacos(cels: Celula[], motivo: number[]): [k: number, traco: number, sai: Lado][][] {
    const onde = new Map(cels.map(([c, r], k) => [`${c},${r}`, k]));
    const vizinha = (k: number, l: Lado) => onde.get(`${cels[k][0] + [0, 1, 0, -1][l]},${cels[k][1] + [-1, 0, 1, 0][l]}`);
    const passagens = new Map<number, Passagem>(); // célula × 4 + lado, só direita e baixo
    cels.forEach(([c, r], k) => {
        for (const l of [1, 2] as const) if (vizinha(k, l) !== undefined) passagens.set(k * 4 + l, MOTIVOS[motivo[k] % MOTIVOS.length](c, r, l === 1));
    });
    const outro = (t: number, l: Lado) => LADOS.findIndex((x, i) => i !== t && x.includes(l));
    const segue = (k: number, t: number, l: Lado): [number, number, Lado] => {
        const v = vizinha(k, l);
        const oposto = ((l + 2) % 4) as Lado;
        const p = v === undefined ? Passagem.Ressalta : passagens.get(l === 1 || l === 2 ? k * 4 + l : v * 4 + oposto)!;
        if (p === Passagem.Ressalta) return [k, outro(t, l), l];
        const ao_lado = LADOS.findIndex((x) => x.includes(oposto) && x.some((y) => y !== oposto && LADOS[t].includes(y)));
        return [v!, p === Passagem.Corre ? ao_lado : outro(ao_lado, oposto), oposto];
    };
    const percorre = () => {
        const dono = new Int32Array(cels.length * 4).fill(-1);
        const todos: [number, number, Lado][][] = [];
        for (let s = 0; s < dono.length; s++) {
            if (dono[s] >= 0) continue;
            const laco: [number, number, Lado][] = [];
            let k = s >> 2, t = s & 3, l = LADOS[t][1];
            do {
                dono[k * 4 + t] = todos.length;
                laco.push([k, t, l]);
                const [k2, t2, entra] = segue(k, t, l);
                k = k2;
                t = t2;
                l = LADOS[t].find((x) => x !== entra)!;
            } while (k * 4 + t !== s);
            todos.push(laco);
        }
        return {dono, todos};
    };

    let agora = percorre();
    // visita os cruzamentos salteados, para as emendas não ficarem todas no mesmo canto
    const ordem = [...passagens.keys()].sort((a, b) => ((a * 7919) % 101) - ((b * 7919) % 101) || a - b);
    while (agora.todos.length > 1) {
        const donos = (k: number, l: Lado) => LADOS.flatMap((x, t) => (x.includes(l) ? [agora.dono[k * 4 + t]] : []));
        const emenda = ordem.find((c) => {
            const [a, b] = donos(c >> 2, (c & 3) as Lado);
            return a !== b;
        // onde a linha ressalta, o outro laço está do lado de lá
        }) ?? ordem.find((c) => {
            const l = (c & 3) as Lado;
            return donos(c >> 2, l)[0] !== donos(vizinha(c >> 2, l)!, ((l + 2) % 4) as Lado)[0];
        });
        if (emenda === undefined) throw new Error("friso: ficou mais de uma linha num diploma");
        const e = passagens.get(emenda)!;
        passagens.set(emenda, e === Passagem.Cruza ? ((emenda & 3) === 1 ? Passagem.Ressalta : Passagem.Corre) : Passagem.Cruza);
        agora = percorre();
    }
    return agora.todos;
}

export const celulas = (total: number, altura: number, x = 0): Celula[] => Array.from({length: total}, (_, k) => [x + Math.floor(k / altura), k % altura]);

/** SVG completo: servido como ficheiro à parte, para não pesar na página. */
export function svg(lista: Diploma[], altura: number): string {
    const {trocos: ts, largura} = trocos(lista, altura);
    let linha = "", fundo = "", pontos = "";
    lista.forEach((d, i) => {
        // o motivo muda em cada capítulo
        let capitulo = i;
        const motivo: number[] = [];
        for (const e of d.elementos) {
            if (e.tipo === "artigo") motivo.push(capitulo);
            else if (e.tipo !== "assinatura" && motivo.length && motivo.at(-1) === capitulo) capitulo++;
        }
        const base = celulas(d.artigos.length, altura);
        const ox = ts[i].x * 8;
        for (const laco of lacos(base, motivo)) {
            const p = laco.map(([k, t, l]) => {
                const [c, r] = base[k];
                return [ox + (c + CENTRO[t][0]) * 8, (r + CENTRO[t][1]) * 8, ox + (c + MEIO[l][0]) * 8, (r + MEIO[l][1]) * 8];
            });
            linha += `M${p[0][0]} ${p[0][1]}`;
            p.forEach((a, j) => {
                const b = p[(j + 1) % p.length];
                linha += `q${a[2] - a[0]} ${a[3] - a[1]} ${b[0] - a[0]} ${b[1] - a[1]}`;
            });
            linha += "z";
            // um quarto de célula sim, outro não, ao longo da linha
            laco.forEach(([k, t], j) => {
                if (j % 2) return;
                const [c, r] = base[k];
                fundo += `M${ox + (c + [0.5, 0.5, 0, 0][t]) * 8} ${(r + [0, 0.5, 0.5, 0][t]) * 8}h4v4h-4z`;
            });
        }
        for (const [c, r] of base) pontos += `M${ox + c * 8 + 4} ${r * 8 + 4}h.01`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura * 8} ${altura * 8}">`
        + `<path fill="#fff" fill-opacity=".07" d="${fundo}"/>`
        + `<path fill="none" stroke="#fff" stroke-width=".95" stroke-linejoin="round" d="${linha}"/>`
        + `<path fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" d="${pontos}"/></svg>`;
}
