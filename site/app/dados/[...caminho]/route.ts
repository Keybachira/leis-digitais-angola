import {ficheiros} from "@/lib/dados";

export const dynamic = "force-static";
export const dynamicParams = false;

const todos = ficheiros();

export const generateStaticParams = () => [...todos.keys()].map((c) => ({caminho: c.split("/")}));

export async function GET(_: Request, {params}: {params: Promise<{caminho: string[]}>}) {
    return Response.json(todos.get((await params).caminho.join("/")));
}
