import type {Metadata} from "next";
import {Copiar} from "@/components/Copiar";
import {REPO, SITIO} from "@/lib/sitio";

export const metadata: Metadata = {
    title: "Ligar uma IA às leis",
    description: "Uma skill e ficheiros abertos para o Claude, o Cursor, o ChatGPT e outras IAs consultarem a legislação digital angolana enquanto criam um projecto.",
    alternates: {canonical: "/para-ias"},
};

const INSTALAR = `npx skills add ${REPO.replace("https://github.com/", "")}`;
const PEDIDO = `Lê ${SITIO}/llms.txt e segue essas instruções. Quero criar uma loja online para Angola.`;

function Comando({texto}: {texto: string}) {
    return (
        <div className="comando">
            <code>{texto}</code>
            <button type="button" data-copiar={texto}>Copiar</button>
        </div>
    );
}

export default function ParaIas() {
    return (
        <>
            <section className="campo topo" id="conteudo">
                <h1>Ponha a sua IA a ler a lei antes de programar</h1>
            </section>
            <main className="pagina prosa">
                <p className="entrada">
                    A IA consulta aqui os artigos que interessam ao seu projecto, cita-os com ligação e deixa escrito o que
                    falta confirmar com um jurista.
                </p>

                <h2>No Claude Code, no Cursor e semelhantes</h2>
                <p>Instale a skill na pasta do projecto. Depois, peça o que quer criar e diga que é para Angola.</p>
                <Comando texto={INSTALAR}/>

                <h2>No ChatGPT e noutras conversas</h2>
                <p>Cole este pedido e troque a última frase pelo seu projecto. A IA tem de conseguir abrir páginas da Internet.</p>
                <Comando texto={PEDIDO}/>

                <h2>O que recebe</h2>
                <p>
                    Além do projecto, um ficheiro <code>LEIS.md</code> com os artigos lidos, o estado de cada diploma, onde
                    foram tidos em conta e as dúvidas que ficam.
                </p>

                <h2>O que não faz</h2>
                <p>
                    Não garante que o projecto cumpre a lei nem substitui um jurista. As IAs também erram: abra as ligações e
                    confirme os artigos. Alguns diplomas ainda não têm texto, e nesses casos a IA deve dizer que falta.
                </p>

                <h2>Para programadores</h2>
                <p>Os textos estão em JSON, sem chave nem conta.</p>
                <dl>
                    <dt><a href="/dados/indice.json">/dados/indice.json</a></dt>
                    <dd>Os diplomas, com estado, fontes e avisos, e os artigos de cada percurso «Estou a criar».</dd>
                    <dt><a href="/dados/artigos.json">/dados/artigos.json</a></dt>
                    <dd>O número e a epígrafe de todos os artigos.</dd>
                    <dt><a href="/dados/protecao-dados-pessoais-lei-22-11/artigo-25.json">/dados/protecao-dados-pessoais-lei-22-11/artigo-25.json</a></dt>
                    <dd>Um artigo, com citação, texto, avisos e ligação para a página.</dd>
                </dl>
            </main>
            <Copiar/>
        </>
    );
}
