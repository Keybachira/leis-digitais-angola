import type {Metadata} from "next";
import Link from "next/link";
import {Estado} from "@/components/Estado";
import {Ligacoes} from "@/components/Ligacoes";
import {diplomas, faz, sofre} from "@/lib/diplomas";
import {ano, data, unido} from "@/lib/formatar";
import type {Diploma} from "@/lib/tipos";

export const metadata: Metadata = {
    title: "Linha do tempo",
    description: "Os diplomas digitais de Angola por ano, do mais recente ao mais antigo, com o que cada um revoga, altera ou republica.",
    alternates: {canonical: "/linha-do-tempo"},
};

export default function LinhaDoTempo() {
    const anos = new Map<string, Diploma[]>();
    for (const d of diplomas()) anos.set(ano(d.data), [...(anos.get(ano(d.data)) ?? []), d]);
    return (
        <>
            <section className="campo topo" id="conteudo">
                <h1>Linha do tempo</h1>
                <p className="ident">O que cada diploma revogou, alterou ou republicou, do mais recente ao mais antigo.</p>
            </section>
            <main className="pagina tempo">
                {[...anos].map(([a, lista]) => (
                    <section key={a} aria-labelledby={`ano-${a}`}>
                        <h2 id={`ano-${a}`}>{a}</h2>
                        <ol>
                            {lista.map((d) => (
                                <li key={d.slug} className={d.estado === "revogada" ? "revogado" : ""}>
                                    <time dateTime={d.data}>{data(d.data, false)}</time>
                                    <h3><Link href={d.url} prefetch={false}>{unido(d.numero)}</Link></h3>
                                    <p>{d.titulo}</p>
                                    <Estado estado={d.estado} numero={d.numero}/>
                                    <Ligacoes className="relacoes" ligacoes={[...faz(d), ...sofre(d)]}/>
                                </li>
                            ))}
                        </ol>
                    </section>
                ))}
            </main>
        </>
    );
}
