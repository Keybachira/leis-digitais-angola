"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {useRef} from "react";

const LIGACOES = [
    ["/#diplomas", "Diplomas"],
    ["/#criar", "Estou a criar"],
    ["/linha-do-tempo", "Linha do tempo"],
    ["/sobre", "Sobre"],
] as const;

export function Cabecalho() {
    const caminho = usePathname();
    const menu = useRef<HTMLElement>(null);
    const ligacoes = LIGACOES.map(([href, nome]) => (
        <Link key={href} href={href} prefetch={false} aria-current={caminho === href ? "page" : undefined}
              onClick={() => menu.current?.matches(":popover-open") && menu.current.hidePopover()}>{nome}</Link>
    ));
    return (
        <header className="cabecalho">
            <a className="saltar" href="#conteudo">Saltar para o conteúdo</a>
            <Link className="marca" href="/" prefetch={false}>
                {/* eslint-disable-next-line @next/next/no-img-element -- export estático, já optimizada */}
                <img src="/logo.webp" alt="" width={86} height={112}/>
                <span>Leis Digitais de Angola<small>Projecto independente</small></span>
            </Link>
            <nav className="nav" aria-label="Principal">{ligacoes}</nav>
            <button className="abre-menu" type="button" popoverTarget="menu">Menu</button>
            <nav className="menu" id="menu" popover="auto" ref={menu} aria-label="Menu">{ligacoes}</nav>
        </header>
    );
}
