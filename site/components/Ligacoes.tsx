import Link from "next/link";
import {unido} from "@/lib/formatar";
import type {Ligacao} from "@/lib/diplomas";

/** "altera e republica o Decreto Presidencial n.º 108/16", com ligação quando há ficha. */
export function Ligacoes({ligacoes, className}: {ligacoes: Ligacao[]; className?: string}) {
    if (!ligacoes.length) return null;
    return (
        <ul className={className}>
            {ligacoes.map((l) => (
                <li key={l.antes + l.nome}>
                    {l.antes.charAt(0).toUpperCase() + l.antes.slice(1)}
                    {l.url ? <Link href={l.url} prefetch={false}>{unido(l.nome)}</Link> : unido(l.nome)}
                </li>
            ))}
        </ul>
    );
}
