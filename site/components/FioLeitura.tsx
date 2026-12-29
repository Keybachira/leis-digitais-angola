"use client";

import {useEffect, useRef, useState} from "react";
import {useConsulta} from "@/lib/consulta";
import {usePesquisa} from "@/lib/pesquisa";
import type {Troco} from "@/lib/friso";

const CELULA = 26;

/**
 * O fio que acompanha a leitura: enlaça os artigos que já passaram e vibra quando se desliza depressa.
 * O índice faz o mesmo com o teclado e com leitores de ecrã.
 */
export function FioLeitura({troco}: {troco: Troco}) {
    const barra = useRef<HTMLDivElement>(null);
    const lona = useRef<HTMLCanvasElement>(null);
    const [actual, setActual] = useState(0);
    const [apontado, setApontado] = useState<number>();
    const [dicas, setDicas] = useState<string[]>([]);
    const {indice, resultado} = usePesquisa(useConsulta());
    const chave = resultado?.artigos.filter((a) => indice!.diplomas[a.diploma].url === troco.url).map((a) => a.k).join() ?? "";
    const vista = useRef({acesos: new Set<number>(), apontado: -1, desvio: 0, pinta: () => {}});

    useEffect(() => {
        vista.current.acesos = new Set(chave ? chave.split(",").map(Number) : []);
        vista.current.pinta();
    }, [chave]);

    useEffect(() => {
        const c = lona.current!, ctx = c.getContext("2d")!, caixa = barra.current!;
        const artigos = [...document.querySelectorAll<HTMLElement>(".artigo")];
        const v = vista.current;
        const efeito = new Map(troco.afectados);
        const estilo = getComputedStyle(caixa);
        const [achado, revogado] = ["--achado", "--revogado"].map((n) => estilo.getPropertyValue(n).trim());
        const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const estado = {f: 0, vibra: 0};
        let largura = 0, altura = 0, limpa = () => {};

        const pinta = (v.pinta = () => {
            if (!largura) return;
            const total = troco.total, meio = altura / 2;
            const x0 = (v.desvio = Math.max(0, Math.min(estado.f * CELULA - largura * 0.34, total * CELULA + 12 - largura)));
            const dpr = c.width / largura;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, largura, altura);
            ctx.translate(-x0, 0);
            const de = Math.max(0, Math.floor(x0 / CELULA) - 1), ate = Math.min(total, Math.ceil((x0 + largura) / CELULA) + 1);
            const agora = performance.now() / 1000;

            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 2.4;
            ctx.lineCap = ctx.lineJoin = "round";
            const fim = Math.min(estado.f, ate);
            for (const lado of [1, -1]) {
                ctx.beginPath();
                for (let x = de; x <= fim + 0.001; x += 0.1) {
                    const aperto = Math.min(1, (estado.f - x) * 1.6);
                    const onda = Math.sin(x * 2.1 + agora * 26) * estado.vibra * 6;
                    const y = meio + lado * Math.sin(Math.PI * x) * CELULA * 0.4 * aperto + onda * aperto;
                    if (x === de) ctx.moveTo(x * CELULA + 2, y);
                    else ctx.lineTo(x * CELULA + 2, y);
                }
                ctx.stroke();
            }
            for (let k = de; k < ate; k++) {
                const x = (k + 0.5) * CELULA + 2;
                const e = efeito.get(k);
                const aceso = v.acesos.has(k);
                ctx.globalAlpha = k < estado.f || aceso || k === v.apontado ? 1 : 0.5;
                ctx.fillStyle = k === v.apontado ? "#fff" : aceso ? achado : e === "revogado" ? revogado : "#fff";
                const r = k === v.apontado ? 8 : aceso ? 7 : e === "revogado" ? 6 : 3;
                ctx.beginPath();
                ctx.arc(x, meio, r, 0, 7);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        });

        /** Artigo, com a parte já lida: 46,5 é meio do 47.º da lista. */
        const lugar = () => {
            // no topo da página ainda não se leu nada, e medir obrigava a compor o texto todo
            if (scrollY < 10) return 0;
            const linha = caixa.getBoundingClientRect().height + 60;
            let a = 0, b = artigos.length;
            while (a < b) {
                const m = (a + b) >> 1;
                if (artigos[m].getBoundingClientRect().top <= linha) a = m + 1;
                else b = m;
            }
            if (!a) return 0;
            const r = artigos[a - 1].getBoundingClientRect();
            return a - 1 + Math.max(0.05, Math.min(1, (linha - r.top) / r.height));
        };
        let vai = (f: number) => {
            estado.f = f;
            pinta();
        };
        let pedido = 0;
        const desliza = () => {
            pedido ||= requestAnimationFrame(() => {
                pedido = 0;
                const f = lugar();
                setActual(Math.min(troco.total - 1, Math.floor(f)));
                vai(f);
            });
        };
        const tamanho = new ResizeObserver(() => {
            largura = c.clientWidth;
            altura = c.clientHeight;
            const dpr = Math.min(2, devicePixelRatio);
            c.width = largura * dpr;
            c.height = altura * dpr;
            estado.f = lugar();
            pinta();
        });
        tamanho.observe(c);
        addEventListener("scroll", desliza, {passive: true});
        const depois = setTimeout(() => setDicas(artigos.map((a) => a.dataset.dica!)), 200);

        let vivo = true;
        if (!calmo) void import("gsap").then(({gsap}) => {
            if (!vivo) return;
            const segue = gsap.quickTo(estado, "f", {duration: 0.5, ease: "power3"});
            vai = (f) => {
                const salto = Math.abs(f - estado.f);
                segue(f);
                if (salto > 0.35) gsap.fromTo(estado, {vibra: Math.min(1, estado.vibra + salto * 0.25)}, {vibra: 0, duration: 0.9, ease: "power2.out", overwrite: "auto"});
            };
            const quadro = () => {
                if (gsap.isTweening(estado)) pinta();
            };
            gsap.ticker.add(quadro);
            limpa = () => {
                gsap.ticker.remove(quadro);
                gsap.killTweensOf(estado);
            };
        }, () => {});
        return () => {
            vivo = false;
            clearTimeout(depois);
            limpa();
            v.pinta = () => {};
            cancelAnimationFrame(pedido);
            removeEventListener("scroll", desliza);
            tamanho.disconnect();
        };
    }, [troco]);

    const aponta = (k?: number) => {
        if (k === apontado) return;
        setApontado(k);
        vista.current.apontado = k ?? -1;
        vista.current.pinta();
    };
    const qual = (x: number) => {
        const k = Math.floor((x - lona.current!.getBoundingClientRect().left + vista.current.desvio - 2) / CELULA);
        return k >= 0 && k < troco.total ? k : undefined;
    };
    const [rotulo, ...nome] = (dicas[apontado ?? actual] ?? "").split(": ");

    return (
        <div className="fio" ref={barra} aria-hidden="true">
            <p><b>{rotulo}</b> <span>{nome.join(": ")}</span></p>
            <canvas ref={lona} onPointerMove={(e) => e.pointerType === "mouse" && aponta(qual(e.clientX))} onPointerLeave={() => aponta()}
                    onClick={(e) => {
                        const k = qual(e.clientX);
                        const a = k !== undefined && document.querySelector(`.artigo[data-k="${k}"]`);
                        if (a) location.hash = a.id;
                    }}/>
        </div>
    );
}
