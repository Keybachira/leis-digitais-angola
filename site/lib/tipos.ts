export type Estado = "em vigor" | "alterada" | "revogada" | "por confirmar";
export type EstadoTexto = "completo" | "so-pdf" | "em-falta";
export type TipoRelacao = "revoga" | "altera" | "republica";
export type Efeito = "revogado" | "alterado";

export interface Relacao {
    tipo: TipoRelacao;
    alvo: string; // slug de um diploma do repositório, ou o nome por extenso
}

export interface ArtigosAfectados {
    artigos: string; // "45-54, 88"
    efeito: Efeito;
    por: string; // número do diploma que o fez
}

export interface DiplomaMeta {
    slug: string;
    pasta: "leis" | "regulamentos";
    url: string;
    tipo: string;
    titulo: string;
    tituloCurto: string;
    numero: string;
    data: string; // AAAA-MM-DD
    estado: Estado;
    fonteEstado: string[];
    tema: string[];
    dr?: string;
    pdf?: string;
    texto: EstadoTexto;
    revisto: boolean;
    verificadoEm?: string;
    actualizadoEm: string;
    anexoCitacao?: string;
    nota?: string;
    relacoes: Relacao[];
    afectados: ArtigosAfectados[];
}

export type TipoBloco = "p" | "numero" | "alinea" | "romano";

export interface Bloco {
    tipo: TipoBloco;
    marca?: string;
    texto: string;
}

export interface Artigo {
    k: number; // posição no diploma: é também o ponto no desenho
    id: string;
    rotulo: string; // "Artigo 36.º"
    epigrafe: string;
    noDecreto: boolean;
    blocos: Bloco[];
    efeito?: Efeito;
    por?: string;
}

export type Elemento =
    | {tipo: "parte"; id: string; texto: string}
    | {tipo: "divisao"; id: string; texto: string; nivel: number}
    | {tipo: "artigo"; artigo: Artigo}
    | {tipo: "assinatura"; linhas: string[]};

export interface Diploma extends DiplomaMeta {
    elementos: Elemento[];
    artigos: Artigo[];
}

/** Índice de pesquisa, gerado no build e carregado só quando é preciso. */
export interface IndicePesquisa {
    diplomas: {url: string; numero: string; titulo: string; tema: string; estado: Estado; texto: EstadoTexto; total: number}[];
    /** [diploma, ponto, id, rótulo, epígrafe, texto, efeito] */
    artigos: [number, number, string, string, string, string, Efeito | ""][];
}
