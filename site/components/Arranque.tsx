"use client";

import {usePathname} from "next/navigation";
import {useEffect} from "react";

/**
 * Um diploma longo demora a desenhar num telemóvel fraco. No primeiro carregamento, os artigos fora do ecrã
 * esperam e são desenhados em grupos pequenos. Daí em diante, as páginas desenham-se inteiras, para que
 * uma ligação a um artigo pare no sítio certo.
 */
export function Arranque() {
    const caminho = usePathname();
    useEffect(() => {
        const raiz = document.documentElement;
        if (!raiz.classList.contains("arranque")) return;
        const artigos = [...document.querySelectorAll<HTMLElement>(".artigo")];
        let espera: ReturnType<typeof setTimeout>;
        const passo = () => {
            for (const a of artigos.splice(0, 3)) a.style.contentVisibility = "visible";
            if (artigos.length) espera = setTimeout(passo, 16);
            else raiz.classList.remove("arranque");
        };
        espera = setTimeout(passo, 300);
        return () => {
            clearTimeout(espera);
            raiz.classList.remove("arranque");
        };
    }, [caminho]);
    return null;
}
