import Link from "next/link";
import {data} from "@/lib/formatar";
import {ultimaActualizacao} from "@/lib/diplomas";
import {REPO} from "@/lib/sitio";

export function Rodape() {
    return (
        <footer className="rodape">
            <p>
                Projecto independente, sem ligação ao Governo. Não substitui o Diário da República nem aconselhamento
                jurídico: confirme sempre o texto na fonte oficial.
            </p>
            <p>Conteúdo actualizado em {data(ultimaActualizacao())}.</p>
            <nav aria-label="Rodapé">
                <Link href="/sobre" prefetch={false}>Sobre o projecto</Link>
                <a href={REPO}>Contribuir no GitHub</a>
                <a href="https://aquiles-bachira.vercel.app">Feito em Angola por Aquiles Bachira</a>
            </nav>
        </footer>
    );
}
