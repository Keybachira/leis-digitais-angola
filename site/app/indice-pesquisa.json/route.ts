import {diplomas} from "@/lib/diplomas";
import type {IndicePesquisa} from "@/lib/tipos";

export const dynamic = "force-static";

export function GET() {
    const lista = diplomas();
    const indice: IndicePesquisa = {
        diplomas: lista.map((d) => ({url: d.url, numero: d.numero, titulo: d.titulo, tema: d.tema.join(" "), estado: d.estado, texto: d.texto, total: d.artigos.length})),
        artigos: lista.flatMap((d, i) => d.artigos.map((a): IndicePesquisa["artigos"][number] => [
            i, a.k, a.id, a.rotulo, a.epigrafe, a.blocos.map((b) => (b.marca ? `${b.marca} ${b.texto}` : b.texto)).join(" "), a.efeito ?? "",
        ])),
    };
    return Response.json(indice);
}
