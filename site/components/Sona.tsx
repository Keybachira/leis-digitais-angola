import {grelha, linha, pontos} from "@/lib/sona";
import type {Efeito} from "@/lib/tipos";

interface Props {
    total: number;
    acesos?: Set<number>;
    afectados?: Map<number, Efeito>;
    apontado?: number;
    desenha?: boolean;
}

const M = 0.4; // margem à volta da linha
const conjunto = (n: number) => Array.from({length: n}, (_, k) => k);

export function Sona({total, acesos, afectados, apontado, desenha}: Props) {
    const g = grelha(total);
    const revogados = [...(afectados ?? [])].filter((a) => a[1] === "revogado").map((a) => a[0]);
    const alterados = [...(afectados ?? [])].filter((a) => a[1] === "alterado").map((a) => a[0]);
    return (
        <svg className={`sona${acesos?.size ? " com-acesos" : ""}`} viewBox={`${-M} ${-M} ${2 * g.p + 2 * M} ${2 * g.q + 2 * M}`} aria-hidden="true">
            <path className={`traco${desenha ? " desenha" : ""}`} pathLength={1} d={linha(g)}/>
            <path className="pontos" d={pontos(g, conjunto(total))}/>
            {g.p * g.q > total && <path className="pontos sobra" d={pontos(g, conjunto(g.p * g.q).slice(total))}/>}
            {alterados.length > 0 && <path className="pontos alterados" d={pontos(g, alterados)}/>}
            {alterados.length > 0 && <path className="pontos miolo" d={pontos(g, alterados)}/>}
            {revogados.length > 0 && <path className="pontos alterados" d={pontos(g, revogados)}/>}
            {revogados.length > 0 && <path className="pontos revogados" d={pontos(g, revogados)}/>}
            {!!acesos?.size && <path className="pontos acesos" d={pontos(g, acesos)}/>}
            {apontado !== undefined && <path className="pontos apontado" d={pontos(g, [apontado])}/>}
        </svg>
    );
}

/** Que ponto está debaixo do rato? */
export function pontoEm(svg: Element, x: number, y: number, total: number): number | undefined {
    const {p, q} = grelha(total);
    const r = svg.getBoundingClientRect();
    const cx = ((x - r.left) / r.width) * (2 * p + 2 * M) - M, cy = ((y - r.top) / r.height) * (2 * q + 2 * M) - M;
    if (cx < 0 || cy < 0 || cx >= 2 * p || cy >= 2 * q) return undefined;
    const k = Math.floor(cy / 2) * p + Math.floor(cx / 2);
    return k < total ? k : undefined;
}
