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
    if (!ouvintes.size) addEventListener("popstate", volta);
    ouvintes.add(f);
    return () => {
        ouvintes.delete(f);
        if (!ouvintes.size) removeEventListener("popstate", volta);
    };
}

export function defineConsulta(valor: string) {
    pendente = {valor, caminho: location.pathname};
    avisa();
    clearTimeout(espera);
    espera = setTimeout(() => {
        const p = pendente;
        if (!p || p.caminho !== location.pathname) return void (pendente = null);
        const u = new URL(location.href);
        if (p.valor.trim()) u.searchParams.set("q", p.valor.trim());
        else u.searchParams.delete("q");
        history.replaceState(null, "", u);
    }, 300);
}

export const useConsulta = () => useSyncExternalStore(assina, le, () => "");
