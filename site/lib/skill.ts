import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export const NOME = "leis-digitais-angola";

/** O SKILL.md do repositório. */
export function skill() {
    const ficheiro = fs.readFileSync(path.join(process.cwd(), "..", "skills", NOME, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
    const {data, content} = matter(ficheiro);
    return {ficheiro, descricao: data.description as string, instrucoes: content.trimStart()};
}
