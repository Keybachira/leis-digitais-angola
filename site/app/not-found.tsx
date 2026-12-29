import type {Metadata} from "next";
import Link from "next/link";

export const metadata: Metadata = {title: "Página não encontrada"};

export default function NaoEncontrada() {
    return (
        <>
            <section className="campo topo" id="conteudo">
                <h1>Esta página não existe</h1>
                <p className="ident">O endereço pode ter mudado ou estar mal escrito.</p>
            </section>
            <main className="pagina prosa">
                <p><Link href="/">Pesquisar por tema</Link> ou ver a <Link href="/#diplomas">lista de diplomas</Link>.</p>
            </main>
        </>
    );
}
