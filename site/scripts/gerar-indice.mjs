// Corre antes do build: escreve o indice.json do repositório e copia para o site os PDFs citados nas fichas.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const raiz = path.join(process.cwd(), "..");
const destino = path.join(process.cwd(), "public", "pdf");
fs.rmSync(destino, {recursive: true, force: true});
fs.mkdirSync(destino, {recursive: true});

const texto = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v);

const diplomas = ["leis", "regulamentos"].flatMap((pasta) =>
    fs.readdirSync(path.join(raiz, pasta)).filter((f) => f.endsWith(".md")).map((f) => {
        const {data, content} = matter(fs.readFileSync(path.join(raiz, pasta, f), "utf8"));
        if (data.pdf) fs.copyFileSync(path.join(raiz, "dados-brutos", data.pdf), path.join(destino, data.pdf));
        return {
            ficheiro: `${pasta}/${f}`,
            ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, texto(v)])),
            artigos: (content.match(/^### Artigo /gm) ?? []).length,
        };
    }),
).sort((a, b) => b.data_publicacao.localeCompare(a.data_publicacao) || a.ficheiro.localeCompare(b.ficheiro));

const actualizado = diplomas.map((d) => d.actualizado_em).sort().at(-1);
fs.writeFileSync(path.join(raiz, "indice.json"), JSON.stringify({actualizado_em: actualizado, total: diplomas.length, diplomas}, null, 2) + "\n");
console.log(`indice.json: ${diplomas.length} diplomas, ${fs.readdirSync(destino).length} PDFs copiados`);
