import {diplomas} from "./diplomas";
import type {Artigo, Diploma} from "./tipos";

const D202 = "tecnologias-servicos-sociedade-informacao-dp-202-11";
const D271 = "altera-regulamento-geral-comunicacoes-electronicas-dp-271-25";
const D42 = "partilha-infra-estruturas-dp-42-22";
const L22 = "protecao-dados-pessoais-lei-22-11";
const L23 = "comunicacoes-electronicas-lei-23-11";

export interface Percurso {
    id: string;
    nome: string;
    artigos: [slug: string, numeros: number[]][];
}

/** Só aponta para artigos. Não resume nem aconselha. */
export const percursos: Percurso[] = [
    {id: "app-ou-plataforma", nome: "Uma app ou plataforma", artigos: [[D202, [33, 35, 36, 42, 44, 63]], [L22, [12, 25, 30, 35]]]},
    {id: "loja-online", nome: "Uma loja online", artigos: [[D202, [35, 36, 55, 56, 57, 58, 61]], [L22, [12, 25, 30, 35]]]},
    {id: "newsletter-ou-campanha", nome: "Uma newsletter ou campanha", artigos: [[D202, [60, 61]], [L22, [19, 25]], [L23, [15]]]},
    {id: "dominio-ao", nome: "Um site com domínio .ao", artigos: [[D202, [37, 83, 84, 85]]]},
    {id: "alojamento-de-sites", nome: "Alojamento de sites", artigos: [[D202, [38, 42, 44]]]},
    {id: "rede-ou-operadora", nome: "Uma rede ou operadora", artigos: [[D271, [6, 9, 33, 46]], [D42, [7, 45]], [L23, [55, 57]]]},
];

export function artigosDe(p: Percurso): {diploma: Diploma; artigos: Artigo[]}[] {
    return p.artigos.map(([slug, numeros]) => {
        const diploma = diplomas().find((d) => d.slug === slug)!;
        return {
            diploma,
            artigos: numeros.map((n) => {
                const a = diploma.artigos.find((x) => x.id === `artigo-${n}`);
                if (!a) throw new Error(`${p.id}: não há artigo ${n} em ${slug}`);
                return a;
            }),
        };
    });
}

/** Primeira frase do texto oficial, tal como está. */
export function primeiraFrase(a: Artigo): string {
    const t = a.blocos[0].texto;
    const m = t.match(/^[\s\S]{40,}?[.:;](?=\s+[A-ZÀ-Ú«“]|$)/);
    return m ? m[0] : t;
}
