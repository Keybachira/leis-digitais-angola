import {gsap} from "gsap";
import type {Troco} from "./friso";

/*
 * O friso como um fio a sério. Lê a mesma linha do SVG; o GSAP move o rato, as ondas, o traço e as luzes,
 * e aqui só se calcula onde fica cada ponto da linha. Parado, não gasta nada: só se pinta enquanto há
 * animações a correr.
 */

const RAIO = 2.3, EMPURRA = 0.62; // em células
const COMETA = 44; // segmentos

interface Cores {
    achado: string;
    revogado: string;
    campo: string;
}

interface Onda {
    x: number;
    y: number;
    raio: number;
    forca: number;
}

export class Tecido {
    private ctx: CanvasRenderingContext2D;
    /** por laço: primeiro e último segmento */
    private lacos: [number, number][] = [];
    /** nós: dois por segmento (âncora e controlo), e no fim um por artigo */
    private rx!: Float32Array;
    private ry!: Float32Array;
    private dx!: Float32Array;
    private dy!: Float32Array;
    private pontos0 = 0;
    private inicioPonto: number[] = [];
    /** segmento em que a linha passa por cada artigo pela primeira vez */
    private passa!: Int32Array;
    private luzes: {v: number}[];
    private acesas: Uint8Array;
    private efeito: Uint8Array;
    private fundo: Path2D;
    private rato = {x: 0, y: 0, forca: 0, arrasto: 0, subida: 0};
    private vai: Record<"x" | "y" | "arrasto" | "subida", gsap.QuickToFunc>;
    private ondas: Onda[] = [];
    private preso = false;
    private troco = -1;
    private artigo = -1;
    private realce: {v: number}[];
    private cometa = {s: 0};
    private tracado = {v: 1};
    private escala = 1;
    private visivel = true;
    private janela: [number, number] = [0, Infinity];
    private medidas: [number, number] = [0, 0];
    private limite = 2;
    private lentos = 0;
    private suja = true;
    private quieto = true;
    private ha = false;
    private contexto = gsap.context(() => {});

    constructor(private tela: HTMLCanvasElement, svg: string, private trocos: Troco[], private largura: number, private altura: number, private cores: Cores, private fita: boolean) {
        this.ctx = tela.getContext("2d")!;
        const [fundo, linha] = [...svg.matchAll(/ d="([^"]*)"/g)].map((m) => m[1]);
        this.fundo = new Path2D(fundo);
        const nos: number[] = [];
        for (const l of linha.split("z")) {
            if (!l) continue;
            const [cabeca, ...qs] = l.slice(1).split("q");
            let [x, y] = cabeca.split(" ").map(Number);
            const primeiro = nos.length / 4;
            for (const q of qs) {
                const [a, b, c, d] = q.split(" ").map(Number);
                nos.push(x / 8, y / 8, (x + a) / 8, (y + b) / 8);
                x += c;
                y += d;
            }
            this.lacos.push([primeiro, nos.length / 4]);
        }
        this.pontos0 = nos.length / 2;
        let total = 0;
        for (const t of trocos) {
            this.inicioPonto.push(total);
            total += t.total;
            for (let k = 0; k < t.total; k++) nos.push(t.x + Math.floor(k / altura) + 0.5, (k % altura) + 0.5);
        }
        const n = nos.length / 2;
        this.rx = Float32Array.from({length: n}, (_, i) => nos[i * 2]);
        this.ry = Float32Array.from({length: n}, (_, i) => nos[i * 2 + 1]);
        this.dx = new Float32Array(n);
        this.dy = new Float32Array(n);
        this.passa = new Int32Array(total).fill(1e9);
        trocos.forEach((t, i) => {
            const [a, b] = this.lacos[i];
            for (let s = a; s < b; s++) {
                const k = Math.floor(this.rx[s * 2] - t.x) * altura + Math.floor(this.ry[s * 2]);
                const p = this.inicioPonto[i] + k;
                if (k >= 0 && k < t.total && this.passa[p] > s - a) this.passa[p] = s - a;
            }
        });
        this.luzes = Array.from({length: total}, () => ({v: 0}));
        this.acesas = new Uint8Array(total);
        this.efeito = new Uint8Array(total);
        trocos.forEach((t, i) => t.afectados.forEach(([k, e]) => (this.efeito[this.inicioPonto[i] + k] = e === "revogado" ? 1 : 2)));
        this.realce = trocos.map(() => ({v: 0}));
        const para = (p: "x" | "y" | "arrasto" | "subida", duration: number) => gsap.quickTo(this.rato, p, {duration, ease: "power3"});
        this.vai = {x: para("x", 0.35), y: para("y", 0.35), arrasto: para("arrasto", 0.5), subida: para("subida", 0.5)};
        gsap.ticker.add(this.quadro);
    }

    /** Corre a animação e pede quadros enquanto durar. */
    private move(alvo: gsap.TweenTarget, como: gsap.TweenVars) {
        this.contexto.add(() => gsap.to(alvo, {overwrite: "auto", onUpdate: () => (this.suja = true), ...como}));
    }

    mede(largura: number, altura: number) {
        if (!largura) return;
        this.medidas = [largura, altura];
        const dpr = Math.min(devicePixelRatio, this.limite, Math.sqrt(5e6 / (largura * altura)));
        this.tela.width = Math.round(largura * dpr);
        this.tela.height = Math.round(altura * dpr);
        this.escala = this.tela.width / this.largura;
        this.suja = true;
        this.quadro();
    }

    /** No telemóvel o friso é mais largo do que o ecrã: só se pinta o que se vê, em células. */
    olha(de: number, ate: number) {
        this.janela = [de - 3, ate + 3];
        this.suja = true;
    }

    /** Desenha a linha do princípio ao fim, uma vez. */
    nasce() {
        this.tracado.v = 0;
        this.move(this.tracado, {v: 1, duration: 1.7, ease: "power2.inOut"});
    }

    mostra(sim: boolean) {
        this.visivel = sim;
        this.suja = true;
    }

    /** Posição do rato ou do dedo, em células; sem nada, larga o fio e ele vibra até assentar. */
    toca(p?: {x: number; y: number}, troco = -1, artigo = -1) {
        const {rato, vai} = this;
        if (p) {
            if (rato.forca < 0.05) {
                // entra onde está o dedo, sem vir a correr do último sítio
                vai.x(p.x, p.x);
                vai.y(p.y, p.y);
            } else {
                const limite = gsap.utils.clamp(-1, 1);
                vai.arrasto(0, limite((p.x - rato.x) * 0.9));
                vai.subida(0, limite((p.y - rato.y) * 0.9));
                vai.x(p.x);
                vai.y(p.y);
            }
            if (!this.preso) this.move(rato, {forca: 1, duration: 0.3, ease: "power3.out"});
            this.preso = true;
        } else {
            this.preso = false;
            this.move(rato, {forca: 0, duration: 1.1, ease: "elastic.out(1, 0.32)"});
        }

        this.artigo = troco >= 0 && artigo >= 0 ? this.inicioPonto[troco] + artigo : -1;
        this.suja = true;
        if (troco === this.troco) return;
        this.troco = troco;
        this.realce.forEach((r, i) => this.move(r, {v: i === troco ? 1 : 0, duration: 0.25, ease: "power2.out"}));
        gsap.killTweensOf(this.cometa);
        if (troco < 0) return;
        const [a, b] = this.lacos[troco];
        this.cometa.s = artigo >= 0 ? this.passa[this.artigo] : 0;
        this.move(this.cometa, {s: `+=${b - a}`, duration: (b - a) / 62, ease: "none", repeat: -1});
    }

    /** Acende os artigos encontrados, da esquerda para a direita, e faz o fio vibrar em cada um. */
    acende(acesos?: Set<number>[]) {
        this.ha = !!acesos;
        const novos: number[] = [], velhos: number[] = [];
        this.trocos.forEach((t, i) => {
            for (let k = 0; k < t.total; k++) {
                const p = this.inicioPonto[i] + k;
                const sim = acesos?.[i]?.has(k) ? 1 : 0;
                if (sim !== this.acesas[p]) (sim ? novos : velhos).push(p);
                this.acesas[p] = sim;
            }
        });
        this.suja = true;
        const passo = Math.min(0.014, 0.32 / (novos.length || 1));
        if (velhos.length) this.move(velhos.map((p) => this.luzes[p]), {v: 0, duration: 0.15, ease: "power2.out"});
        if (!novos.length) return;
        this.move(novos.map((p) => this.luzes[p]), {v: 1, duration: 0.5, ease: "back.out(2.4)", stagger: passo});
        if (novos.length > 40) return;
        this.ondas = novos.map((p) => ({x: this.rx[this.pontos0 + p], y: this.ry[this.pontos0 + p], raio: 0, forca: 0.55}));
        const estas = this.ondas;
        this.move(estas, {raio: 3.2, forca: 0, duration: 0.8, ease: "power2.out", stagger: passo, onComplete: () => {
            if (this.ondas === estas) this.ondas = [];
        }});
    }

    larga() {
        gsap.ticker.remove(this.quadro);
        this.contexto.revert();
        gsap.killTweensOf(this.rato);
        this.visivel = false;
    }

    private quadro = () => {
        const {rato} = this;
        // o quickTo não avisa: enquanto houver força, o fio ainda se mexe
        if (gsap.isTweening(rato)) this.suja = true;
        if (!this.suja || !this.visivel || !this.tela.width) return;
        this.suja = false;
        const antes = performance.now();
        this.desloca();
        this.pinta(this.tracado.v);
        // num aparelho lento, menos definição e o mesmo movimento
        if (this.limite > 1 && performance.now() - antes > 9 && ++this.lentos > 6) {
            this.limite = 1;
            this.mede(...this.medidas);
        }
    };

    private desloca() {
        const {rx, ry, dx, dy, rato, ondas} = this;
        const quieto = !rato.forca && !ondas.length;
        if (quieto && this.quieto) return;
        this.quieto = quieto;
        for (let i = 0; i < rx.length; i++) {
            let x = 0, y = 0;
            const a = rx[i] - rato.x, b = ry[i] - rato.y;
            const d2 = a * a + b * b;
            if (rato.forca && d2 < RAIO * RAIO) {
                const d = Math.sqrt(d2) || 0.01;
                const f = (1 - d / RAIO) ** 2 * rato.forca;
                // o que está mesmo por baixo do dedo quase não foge, para se poder apontar
                const perto = Math.min(1, d / 0.8);
                x = (a / d) * f * EMPURRA * perto + rato.arrasto * f * 0.5;
                y = (b / d) * f * EMPURRA * perto + rato.subida * f * 0.5;
            }
            for (const o of ondas) {
                const u = rx[i] - o.x, v = ry[i] - o.y;
                if (Math.abs(u) > 4 || Math.abs(v) > 4 || !o.raio) continue;
                const d = Math.sqrt(u * u + v * v) || 0.01;
                const longe = Math.abs(d - o.raio);
                if (longe > 0.9) continue;
                const f = (o.forca * (1 - longe / 0.9)) / d;
                x += u * f;
                y += v * f;
            }
            dx[i] = x;
            dy[i] = y;
        }
    }

    private curva(de: number, ate: number, [a, b]: [number, number]) {
        const {ctx, rx, ry, dx, dy} = this;
        const n = b - a;
        const [esq, dir] = this.janela;
        const no = (s: number) => (a + (((s % n) + n) % n)) * 2;
        let solta = true;
        for (let s = de; s < ate; s++) {
            const i = no(s), j = no(s + 1);
            if (rx[i] < esq || rx[i] > dir) {
                solta = true;
                continue;
            }
            if (solta) ctx.moveTo(rx[i] + dx[i], ry[i] + dy[i]);
            solta = false;
            ctx.quadraticCurveTo(rx[i + 1] + dx[i + 1], ry[i + 1] + dy[i + 1], rx[j] + dx[j], ry[j] + dy[j]);
        }
    }

    private pinta(tracado: number) {
        const {ctx, trocos, rx, ry, dx, dy, pontos0, luzes, efeito, cores} = this;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.tela.width, this.tela.height);
        ctx.setTransform(this.escala, 0, 0, this.escala, 0, 0);
        ctx.lineCap = ctx.lineJoin = "round";
        ctx.fillStyle = ctx.strokeStyle = "#fff";

        ctx.save();
        ctx.scale(1 / 8, 1 / 8);
        ctx.globalAlpha = 0.07 * tracado;
        ctx.fill(this.fundo);
        ctx.restore();

        const algum = Math.max(...this.realce.map((r) => r.v));
        const base = this.ha ? 0.5 : 1;
        trocos.forEach((t, i) => {
            if (t.x > this.janela[1] || t.x + t.colunas < this.janela[0]) return;
            const laco = this.lacos[i];
            const n = laco[1] - laco[0];
            const alfa = base * (1 - 0.6 * algum * (1 - this.realce[i].v));
            ctx.globalAlpha = alfa;
            ctx.lineWidth = 0.119;
            ctx.beginPath();
            this.curva(0, Math.round(n * tracado), laco);
            ctx.stroke();

            // enquanto se aponta, um traço percorre a linha: vê-se que é uma só
            if (this.realce[i].v > 0.02 && tracado === 1) {
                ctx.globalAlpha = this.realce[i].v;
                const fim = Math.floor(this.cometa.s);
                for (let parte = 0; parte < 4; parte++) {
                    ctx.lineWidth = 0.119 + 0.05 * (parte + 1);
                    ctx.beginPath();
                    this.curva(fim - Math.round(COMETA * (1 - parte / 4)), fim, laco);
                    ctx.stroke();
                }
            }

            ctx.globalAlpha = alfa;
            const p0 = this.inicioPonto[i];
            const feito = n * tracado;
            ctx.beginPath();
            for (let k = 0; k < t.total; k++) {
                const p = p0 + k, j = pontos0 + p;
                if (this.passa[p] > feito || efeito[p] === 1) continue;
                const x = rx[j] + dx[j], y = ry[j] + dy[j];
                const r = p === this.artigo ? 0.36 : 0.119;
                ctx.moveTo(x + r, y);
                ctx.arc(x, y, r, 0, 7);
            }
            ctx.fill();
            for (const [k, e] of t.afectados) {
                const p = p0 + k, j = pontos0 + p;
                if (this.passa[p] > feito) continue;
                const x = rx[j] + dx[j] * 0.6, y = ry[j] + dy[j] * 0.6;
                ctx.globalAlpha = 1 - 0.5 * algum * (1 - this.realce[i].v);
                if (e === "revogado") {
                    ctx.fillStyle = p === this.artigo ? "#fff" : cores.revogado;
                    // meio pixel a mais, para os vizinhos não deixarem frestas
                    const f = 0.5 + 0.5 / this.escala;
                    ctx.fillRect(x - f, y - f, 2 * f, 2 * f);
                } else if (p !== this.artigo) {
                    ctx.fillStyle = cores.campo;
                    ctx.lineWidth = 0.1;
                    ctx.fillRect(x - 0.17, y - 0.17, 0.34, 0.34);
                    ctx.strokeRect(x - 0.17, y - 0.17, 0.34, 0.34);
                }
                ctx.fillStyle = "#fff";
            }
        });

        ctx.globalAlpha = 1;
        const cheio = this.fita ? 0.62 : 0.5;
        for (let p = 0; p < luzes.length; p++) {
            const luz = luzes[p].v;
            if (luz < 0.02) continue;
            const j = pontos0 + p;
            const x = rx[j] + dx[j], y = ry[j] + dy[j];
            ctx.fillStyle = p === this.artigo ? "#fff" : cores.achado;
            ctx.beginPath();
            ctx.arc(x, y, cheio * luz, 0, 7);
            ctx.fill();
            if (this.fita) continue;
            ctx.fillStyle = "#12294A";
            ctx.beginPath();
            ctx.arc(x, y, 0.119 * luz, 0, 7);
            ctx.fill();
        }
    }
}
