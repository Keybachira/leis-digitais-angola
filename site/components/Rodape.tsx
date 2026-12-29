import {Ir} from "@/components/Ir";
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
                <Ir href="/sobre">Sobre o projecto</Ir>
                <Ir href="/para-ias">Ligar uma IA às leis</Ir>
                <a href={REPO}>Contribuir no GitHub</a>
                <a href="https://aquiles-bachira.vercel.app">Feito em Angola por Aquiles Bachira</a>
            </nav>
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG gerado no build */}
            <img src="/friso/procura.svg" alt="" loading="lazy" width={835} height={60}/>
        </footer>
    );
}
