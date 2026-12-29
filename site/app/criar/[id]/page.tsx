import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {diplomas} from "@/lib/diplomas";
import {efeitoLegivel, pelo, textoLegivel, unido} from "@/lib/formatar";
import {artigosDe, percursos, primeiraFrase} from "@/lib/percursos";

type Props = {params: Promise<{id: string}>};

export const dynamicParams = false;
export const generateStaticParams = () => percursos.map(({id}) => ({id}));

export async function generateMetadata({params}: Props): Promise<Metadata> {
    const {id} = await params;
    const p = percursos.find((x) => x.id === id);
    if (!p) return {};
    const n = p.artigos.reduce((s, a) => s + a[1].length, 0);
    return {
        title: `Estou a criar ${p.nome.charAt(0).toLowerCase()}${p.nome.slice(1)}`,
        description: `${n} artigos da legislação angolana para ler antes de começar: ${artigosDe(p).flatMap((g) => g.artigos.map((a) => a.epigrafe)).slice(0, 3).join("; ")}.`,
        alternates: {canonical: `/criar/${id}`},
    };
}

export default async function PaginaPercurso({params}: Props) {
    const {id} = await params;
    const percurso = percursos.find((p) => p.id === id);
    if (!percurso) notFound();
    const dados = diplomas().find((d) => d.numero === "Lei n.º 22/11")!;
    return (
        <>
            <section className="campo topo" id="conteudo">
                <h1>Estou a criar {percurso.nome.charAt(0).toLowerCase() + percurso.nome.slice(1)}</h1>
                <nav aria-label="Outras escolhas">
                    <ul className="temas">
                        {percursos.map((p) => <li key={p.id}><Link href={`/criar/${p.id}`} prefetch={false} aria-current={p.id === id ? "page" : undefined}>{p.nome}</Link></li>)}
                    </ul>
                </nav>
            </section>
            <main className="pagina">
                <p className="entrada">Artigos a ler, com a primeira frase do texto oficial. A lista é um ponto de partida: não esgota a lei nem é aconselhamento jurídico.</p>
                {artigosDe(percurso).map(({diploma: d, artigos}) => (
                    <section key={d.slug} className="grupo-percurso" aria-label={d.numero}>
                        <h2><Link href={d.url} prefetch={false}>{unido(d.numero)}</Link> <span>{d.titulo}</span></h2>
                        <ol className="lista-resultados">
                            {artigos.map((a) => (
                                <li key={a.id}>
                                    <Link className="resultado" href={`${d.url}#${a.id}`} prefetch={false}>
                                        <span className="origem"><b>{a.rotulo}</b>
                                            {a.efeito && <span className={`efeito ${a.efeito}`}>{efeitoLegivel[a.efeito]} {unido(pelo(a.por!))}</span>}
                                        </span>
                                        <span className="achado"><span className="epigrafe">{a.epigrafe}</span><span className="excerto">{primeiraFrase(a)}</span></span>
                                    </Link>
                                </li>
                            ))}
                        </ol>
                    </section>
                ))}
                <p className="nota-dados">Se trata dados pessoais, veja também a <Link href={dados.url} prefetch={false}>{unido(dados.numero)}</Link>. {textoLegivel[dados.texto]} neste site.</p>
            </main>
        </>
    );
}
