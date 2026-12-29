import {estadoLegivel, maiuscula} from "@/lib/formatar";
import type {Estado as E} from "@/lib/tipos";

export function Estado({estado, numero}: {estado: E; numero: string}) {
    return <span className={`estado ${estado.replace(" ", "-")}`}>{maiuscula(estadoLegivel(estado, numero))}</span>;
}
