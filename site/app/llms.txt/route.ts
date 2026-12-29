import {skill} from "@/lib/skill";

export const dynamic = "force-static";

/** As instruções da skill, para IAs que não instalam skills. */
export const GET = () => new Response(skill().instrucoes, {headers: {"Content-Type": "text/plain; charset=utf-8"}});
