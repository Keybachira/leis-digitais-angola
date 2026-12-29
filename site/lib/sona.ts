/**
 * Desenho de um diploma: uma linha contínua à volta de uma grelha de p × q pontos, um ponto por artigo.
 * Num rectângulo de 2p × 2q, os pontos ficam nas coordenadas ímpares e a linha parte de (1, 0) a 45°,
 * ressaltando nas margens. Se mdc(p, q) = 1, fecha num único traço.
 */
export interface Grelha {
    p: number;
    q: number;
}

const mdc = (a: number, b: number): number => (b ? mdc(b, a % b) : a);

/** Escolhe a grelha com menos pontos a mais e proporção mais perto de 1,6. */
export function grelha(artigos: number): Grelha {
    let melhor: Grelha = {p: 3, q: 2};
    let custo = Infinity;
    for (let q = 2; q <= 40; q++) {
        for (let p = q; p <= q * 2; p++) {
            if (p * q < artigos || mdc(p, q) !== 1) continue;
            const c = p * q - artigos + Math.abs(p / q - 1.6) * 3;
            if (c < custo) {
                custo = c;
                melhor = {p, q};
            }
        }
    }
    return melhor;
}

export function linha({p, q}: Grelha): string {
    const L = 2 * p, A = 2 * q;
    let x = 1, y = 0, dx = 1, dy = 1;
    const v: [number, number][] = [[1, 0]];
    for (;;) {
        const n = Math.min(dx > 0 ? L - x : x, dy > 0 ? A - y : y);
        x += dx * n;
        y += dy * n;
        if (x === 0 || x === L) dx = -dx;
        if (y === 0 || y === A) dy = -dy;
        if (x === 1 && y === 0) break;
        v.push([x, y]);
    }
    const f = (a: [number, number]) => `${+a[0].toFixed(2)} ${+a[1].toFixed(2)}`;
    // ponto a caminho de "b", onde a curva do ressalto começa ou acaba
    const perto = (a: [number, number], b: [number, number]): [number, number] => {
        const d = Math.abs(b[0] - a[0]);
        const r = Math.min(0.95, d / 2);
        return [a[0] + ((b[0] - a[0]) / d) * r, a[1] + ((b[1] - a[1]) / d) * r];
    };
    return v.map((b, i) => {
        const a = v[(i - 1 + v.length) % v.length], c = v[(i + 1) % v.length];
        return `${i ? "L" : "M"}${f(perto(b, a))}Q${f(b)} ${f(perto(b, c))}`;
    }).join("") + "Z";
}

/** Um traço de comprimento quase nulo por ponto: com pontas redondas, desenha-se como um círculo. */
export function pontos({p}: Grelha, quais: Iterable<number>): string {
    let s = "";
    for (const k of quais) s += `M${2 * (k % p) + 1} ${2 * Math.floor(k / p) + 1}h.01`;
    return s;
}
