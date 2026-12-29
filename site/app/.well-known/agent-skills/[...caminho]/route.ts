import {createHash} from "node:crypto";
import {NOME, skill} from "@/lib/skill";

export const dynamic = "force-static";
export const dynamicParams = false;

/** Deixa instalar a skill a partir do site, sem descarregar os PDFs do repositório. */
export const generateStaticParams = () => [{caminho: ["index.json"]}, {caminho: [NOME, "SKILL.md"]}];

export async function GET(_: Request, {params}: {params: Promise<{caminho: string[]}>}) {
    const {ficheiro, descricao} = skill();
    if ((await params).caminho.length > 1) return new Response(ficheiro, {headers: {"Content-Type": "text/markdown; charset=utf-8"}});
    return Response.json({
        $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
        skills: [{
            name: NOME,
            type: "skill-md",
            description: descricao,
            url: `/.well-known/agent-skills/${NOME}/SKILL.md`,
            digest: `sha256:${createHash("sha256").update(ficheiro).digest("hex")}`,
        }],
    });
}
