import {assinala, dobra, responde} from "@/lib/texto";

export function Marcado({texto, termos}: {texto: string; termos: string[]}) {
    return assinala(texto, termos).map((p, i) => (p.sim ? <mark key={i}>{p.t}</mark> : p.t));
}

/** O pedaço do texto onde aparecem mais termos juntos. */
export function excerto(texto: string, termos: string[]): string {
    const achados: [posicao: number, termo: number][] = [];
    let i = 0;
    for (const p of assinala(texto, termos)) {
        if (p.sim) achados.push([i, termos.findIndex((t) => responde(dobra(p.t), t))]);
        i += p.t.length;
    }
    let ate = 0, melhor = 0;
    for (const [inicio] of achados) {
        const juntos = new Set(achados.filter(([x]) => x >= inicio && x < inicio + 130).map((x) => x[1])).size;
        if (juntos > melhor) [ate, melhor] = [inicio, juntos];
    }
    const a = ate < 90 ? 0 : texto.indexOf(" ", ate - 80) + 1;
    const corte = texto.length <= a + 240 ? texto.length : texto.lastIndexOf(" ", a + 240);
    return `${a ? "… " : ""}${texto.slice(a, corte)}${corte < texto.length ? " …" : ""}`;
}
