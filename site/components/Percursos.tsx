"use client";

import {useState} from "react";
import {Ir} from "./Ir";
import {unido} from "@/lib/formatar";

export interface Escolha {
    id: string;
    nome: string;
    artigos: {url: string; numero: string; rotulo: string; epigrafe: string}[];
}

/** À esquerda o que se está a criar; à direita, os artigos a ler. No telemóvel, só as escolhas. */
export function Percursos({escolhas}: {escolhas: Escolha[]}) {
    const [qual, setQual] = useState(0);
    const e = escolhas[qual];
    return (
        <div className="criar">
            <ul className="percursos">
                {escolhas.map((x, i) => (
                    <li key={x.id} className={i === qual ? "actual" : undefined} onPointerEnter={() => setQual(i)} onFocus={() => setQual(i)}>
                        <Ir href={`/criar/${x.id}`}>{x.nome}</Ir>
                    </li>
                ))}
            </ul>
            <div className="a-ler" key={e.id}>
                <p>{e.artigos.length} artigos a ler</p>
                <ol>
                    {e.artigos.map((a) => (
                        <li key={a.url}><Ir href={a.url}><b>{a.rotulo.replace("Artigo ", "")}</b><span>{a.epigrafe}</span><small>{unido(a.numero.split(" ").at(-1)!)}</small></Ir></li>
                    ))}
                </ol>
            </div>
        </div>
    );
}
