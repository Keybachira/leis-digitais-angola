import fs from "node:fs";
import path from "node:path";

export const dynamic = "force-static";

/** As instruções da skill, para IAs que não instalam skills. */
export function GET() {
    const skill = fs.readFileSync(path.join(process.cwd(), "..", "skills", "leis-digitais-angola", "SKILL.md"), "utf8");
    return new Response(skill.replace(/^---[\s\S]*?\n---\s*/, ""), {headers: {"Content-Type": "text/plain; charset=utf-8"}});
}
