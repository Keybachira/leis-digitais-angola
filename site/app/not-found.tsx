import type {Metadata} from "next";
import {Ir} from "@/components/Ir";

export const metadata: Metadata = {title: "Página não encontrada"};

export default function NaoEncontrada() {
    return (
        <>
            <section className="campo topo" id="conteudo">
                <h1>Esta página não existe</h1>
                <p className="ident">O endereço pode ter mudado ou estar mal escrito.</p>
            </section>
            <main className="pagina prosa">
                <p><Ir href="/">Pesquisar por tema</Ir> ou ver a <Ir href="/#diplomas">lista de diplomas</Ir>.</p>
            </main>
        </>
    );
}
