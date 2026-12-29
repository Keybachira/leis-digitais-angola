import {comTexto} from "@/lib/diplomas";
import {alturaDe, svg} from "@/lib/friso";
import {ALTURA_INICIO, ALTURA_PROCURA} from "@/lib/sitio";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => ["inicio", "procura", ...comTexto().map((d) => d.slug)].map((n) => ({nome: `${n}.svg`}));

export async function GET(_: Request, {params}: {params: Promise<{nome: string}>}) {
    const nome = (await params).nome.replace(/\.svg$/, "");
    const um = comTexto().filter((d) => d.slug === nome);
    const corpo = um.length ? svg(um, alturaDe(um[0].artigos.length)) : svg(comTexto(), nome === "procura" ? ALTURA_PROCURA : ALTURA_INICIO);
    return new Response(corpo, {headers: {"Content-Type": "image/svg+xml"}});
}
