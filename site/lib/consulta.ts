"use client";

import {useSyncExternalStore} from "react";

/** O que se pesquisa vive no endereço (?q=). A escrita espera um pouco, porque o Safari limita replaceState. */
let pendente: {valor: string; caminho: string} | null = null;
let espera: ReturnType<typeof setTimeout> | undefined;
const ouvintes = new Set<() => void>();
const avisa = () => ouvintes.forEach((f) => f());

function le(): string {
    if (pendente && pendente.caminho === location.pathname) return pendente.valor;
    return new URLSearchParams(location.search).get("q") ?? "";
}

function volta() {
    pendente = null;
    avisa();
}

function assina(f: () => void) {
    if (!ouvintes.size) {
        addEventListener("popstate", volta);
        addEventListener("click", grava, true);
    }
    ouvintes.add(f);
    return () => {
        ouvintes.delete(f);
        if (ouvintes.size) return;
        removeEventListener("popstate", volta);
        removeEventListener("click", grava, true);
    };
}

/** Também corre antes de cada clique: mudar o endereço a meio de uma navegação cancelava-a. */
function grava() {
    if (espera === undefined) return;
    clearTimeout(espera);
    espera = undefined;
    const p = pendente;
    if (!p || p.caminho !== location.pathname) return void (pendente = null);
    const u = new URL(location.href);
    if (p.valor.trim()) u.searchParams.set("q", p.valor.trim());
    else u.searchParams.delete("q");
    history.replaceState(null, "", u);
}

export function defineConsulta(valor: string) {
    pendente = {valor, caminho: location.pathname};
    avisa();
    clearTimeout(espera);
    espera = setTimeout(grava, 300);
}

export const useConsulta = () => useSyncExternalStore(assina, le, () => "");
