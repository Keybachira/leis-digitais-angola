import type {Diploma, DiplomaMeta, Efeito, Estado, EstadoTexto} from "./tipos";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/** "2011-07-22" → "22 de Julho" ou "22 de Julho de 2011" */
export function data(iso: string, comAno = true): string {
    const [a, m, d] = iso.split("-").map(Number);
    return `${d} de ${MESES[m - 1]}${comAno ? ` de ${a}` : ""}`;
}

export const ano = (iso: string) => iso.slice(0, 4);

const eLei = (numero: string) => numero.startsWith("Lei");

/** Não deixa partir a linha entre "n.º" e o número, nem dentro de "56-A/17". */
export const unido = (s: string) => s.replace(/n\.º /g, "n.º\u00a0").replace(/(\d)-([A-Z])/g, "$1\u2060-\u2060$2");

export const comArtigo = (numero: string) => `${eLei(numero) ? "a" : "o"} ${numero}`;
export const de = (numero: string) => `d${comArtigo(numero)}`;
export const pelo = (numero: string) => `pel${comArtigo(numero)}`;

/** "Decreto Presidencial n.º 202/11, de 22 de Julho" */
export const nomeCompleto = (d: DiplomaMeta) => `${d.numero}, de ${data(d.data, false)}`;

export function estadoLegivel(estado: Estado, numero: string): string {
    if (estado === "por confirmar") return "vigência por confirmar";
    if (estado === "em vigor") return estado;
    return eLei(numero) ? estado : estado.replace(/a$/, "o");
}

export const textoLegivel: Record<EstadoTexto, string> = {
    completo: "Texto completo",
    "so-pdf": "Só PDF",
    "em-falta": "Texto em falta",
};

export const efeitoLegivel: Record<Efeito, string> = {revogado: "Revogado", alterado: "Alterado"};

export const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "45-54, 88" → "45.º a 54.º e 88.º" */
export function listaArtigos(lista: string): string {
    const partes = lista.split(",").map((p) => p.trim().split("-").map((n) => `${n}.º`).join(" a "));
    return partes.length > 1 ? `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}` : partes[0];
}

export function citacao(d: Diploma, rotulo: string, noDecreto: boolean): string {
    if (d.anexoCitacao && !noDecreto) return `${rotulo} do ${d.anexoCitacao} ${nomeCompleto(d)}`;
    return `${rotulo} ${de(nomeCompleto(d))}`;
}
