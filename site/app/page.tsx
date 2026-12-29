import type {Metadata} from "next";
import {Inicio} from "@/components/Inicio";
import {ListaDiplomas} from "@/components/ListaDiplomas";
import {Percursos} from "@/components/Percursos";
import {comTexto, diplomas} from "@/lib/diplomas";
import {trocos} from "@/lib/friso";
import {artigosDe, percursos} from "@/lib/percursos";
import {ALTURA_INICIO, ALTURA_PROCURA} from "@/lib/sitio";

export const metadata: Metadata = {alternates: {canonical: "/"}};

export default function PaginaInicial() {
    return (
        <Inicio repouso={trocos(comTexto(), ALTURA_INICIO)} procura={trocos(comTexto(), ALTURA_PROCURA)}>
            <main className="inicio">
                <section id="criar" aria-labelledby="t-criar">
                    <h2 id="t-criar">Estou a criar…</h2>
                    <Percursos escolhas={percursos.map((p) => ({
                        id: p.id, nome: p.nome,
                        artigos: artigosDe(p).flatMap(({diploma: d, artigos}) => artigos.map((a) => ({url: `${d.url}#${a.id}`, numero: d.numero, rotulo: a.rotulo, epigrafe: a.epigrafe}))),
                    }))}/>
                </section>
                <ListaDiplomas diplomas={diplomas().map(({url, pasta, numero, titulo, estado, data, texto}) => ({url, pasta, numero, titulo, estado, data, texto}))}/>
            </main>
        </Inicio>
    );
}
