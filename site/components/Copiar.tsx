"use client";

import {useEffect, useState} from "react";

/** Um só ouvinte para todos os botões "Copiar" da página. */
export function Copiar() {
    const [aviso, setAviso] = useState("");
    useEffect(() => {
        const temporizadores = new Set<ReturnType<typeof setTimeout>>();
        const clique = async (e: MouseEvent) => {
            const b = (e.target as Element).closest<HTMLButtonElement>("button[data-citar], button[data-ligar], button[data-copiar]");
            if (!b || b.dataset.feito) return;
            const {citar, ligar, copiar} = b.dataset;
            const antes = b.textContent;
            let depois = copiar ? "Copiado" : citar ? "Citação copiada" : "Ligação copiada";
            try {
                await navigator.clipboard.writeText(copiar ?? citar ?? `${location.origin}${location.pathname}#${ligar}`);
            } catch {
                depois = "Não foi possível copiar";
            }
            b.dataset.feito = "1";
            b.textContent = depois;
            setAviso(depois);
            temporizadores.add(setTimeout(() => {
                b.textContent = antes;
                delete b.dataset.feito;
                setAviso("");
            }, 2000));
        };
        document.addEventListener("click", clique);
        return () => {
            document.removeEventListener("click", clique);
            temporizadores.forEach(clearTimeout);
        };
    }, []);
    return <p className="so-leitor" role="status">{aviso}</p>;
}
