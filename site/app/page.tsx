import type {Metadata} from "next";
import Link from "next/link";
import {Inicio} from "@/components/Inicio";
import {ListaDiplomas} from "@/components/ListaDiplomas";
import {comTexto, diplomas} from "@/lib/diplomas";
import {estadoLegivel} from "@/lib/formatar";
import {percursos} from "@/lib/percursos";
import {grelha} from "@/lib/sona";

export const metadata: Metadata = {alternates: {canonical: "/"}};

export default function PaginaInicial() {
    return (
        <Inicio desenhos={comTexto().map((d) => ({
            url: d.url, numero: d.numero, titulo: d.tituloCurto, estado: estadoLegivel(d.estado, d.numero),
            total: d.artigos.length, colunas: grelha(d.artigos.length).p,
        }))}>
            <main className="pagina inicio">
                <section id="criar" aria-labelledby="t-criar">
                    <h2 id="t-criar">Estou a criar…</h2>
                    <ul className="percursos">
                        {percursos.map((p) => <li key={p.id}><Link href={`/criar/${p.id}`} prefetch={false}>{p.nome}</Link></li>)}
                    </ul>
                </section>
                <ListaDiplomas diplomas={diplomas().map(({url, pasta, numero, titulo, estado, data, texto}) => ({url, pasta, numero, titulo, estado, data, texto}))}/>
            </main>
        </Inicio>
    );
}
