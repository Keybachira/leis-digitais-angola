import type {Metadata} from "next";
import Link from "next/link";
import {Sona} from "@/components/Sona";
import {comTexto, diplomas} from "@/lib/diplomas";
import {REPO} from "@/lib/sitio";

export const metadata: Metadata = {
    title: "Sobre o projecto",
    description: "O que é o Leis Digitais de Angola, de onde vêm os textos, o que significa cada estado e o que são os desenhos inspirados nos sona Chokwe.",
    alternates: {canonical: "/sobre"},
};

export default function Sobre() {
    const textos = comTexto();
    const artigos = textos.reduce((s, d) => s + d.artigos.length, 0);
    return (
        <>
            <section className="campo topo" id="conteudo">
                <h1>Encontrar o artigo certo não devia exigir um curso de Direito</h1>
            </section>
            <main className="pagina prosa">
                <p className="entrada">
                    O Leis Digitais de Angola junta num só sítio as leis e os decretos que se aplicam a quem cria, vende ou
                    comunica pela Internet em Angola. Pesquise por tema e leia o texto oficial, artigo a artigo.
                </p>
                <p>
                    Hoje há {diplomas().length} diplomas catalogados. {textos.length} têm o texto completo, num total de {artigos} artigos;
                    os outros têm ficha e, quando existe, o PDF original.
                </p>

                <h2>Um projecto independente</h2>
                <p>
                    Este site não pertence ao Governo nem ao Diário da República. Mostra o texto da lei e aponta para os
                    artigos, mas não os interpreta nem dá aconselhamento jurídico. Antes de tomar uma decisão, confirme
                    no original e fale com um jurista.
                </p>

                <h2>De onde vêm os textos</h2>
                <p>
                    Cada texto é extraído do PDF publicado, sem correcções: se o original tem uma gralha, ela fica. Enquanto
                    ninguém o comparar com o PDF, a página avisa que está por rever.
                </p>

                <h2>O que quer dizer cada estado</h2>
                <dl>
                    <dt>Vigência por confirmar</dt>
                    <dd>Não temos uma fonte que garanta que o diploma continua em vigor. Não quer dizer que tenha deixado de estar.</dd>
                    <dt>Em vigor</dt>
                    <dd>Há uma fonte que o confirma, indicada na página.</dd>
                    <dt>Alterado</dt>
                    <dd>Outro diploma mudou ou revogou alguns artigos. Os artigos afectados têm um aviso.</dd>
                    <dt>Revogado</dt>
                    <dd>Outro diploma substituiu-o. Fica no site para consulta.</dd>
                </dl>

                <h2 id="desenhos">Os desenhos</h2>
                <div className="com-desenho">
                    <p>
                        Cada diploma tem um desenho inspirado nos <i lang="cjk">sona</i>, que os Chokwe do Leste de Angola traçam na areia
                        com uma linha contínua à volta de uma grelha de pontos; aqui, cada ponto é um artigo. O crédito
                        da ideia é dessa tradição: estes são desenhos gerados por computador, não são sona tradicionais.
                    </p>
                    <div className="amostra"><Sona total={textos[0].artigos.length}/></div>
                </div>

                <h2>Ajudar</h2>
                <p>
                    Encontrou um erro ou tem o PDF de um diploma em falta? <a href={`${REPO}/issues`}>Avise no GitHub</a>. Os
                    diplomas sem texto estão assinalados na <Link href="/#diplomas">lista</Link>.
                </p>
            </main>
        </>
    );
}
