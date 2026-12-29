import type {MetadataRoute} from "next";
import {diplomas, ultimaActualizacao} from "@/lib/diplomas";
import {percursos} from "@/lib/percursos";
import {SITIO} from "@/lib/sitio";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
    const geral = ultimaActualizacao();
    return [
        ...["", "/linha-do-tempo", "/sobre", "/para-ias", ...percursos.map((p) => `/criar/${p.id}`)].map((c) => ({url: SITIO + c, lastModified: geral})),
        ...diplomas().map((d) => ({url: SITIO + d.url, lastModified: d.actualizadoEm})),
    ];
}
