import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {metadados, PaginaDiploma} from "@/components/PaginaDiploma";
import {diploma, diplomas} from "@/lib/diplomas";

type Props = {params: Promise<{slug: string}>};

export const dynamicParams = false;
export const generateStaticParams = () => diplomas().filter((d) => d.pasta === "regulamentos").map(({slug}) => ({slug}));

export async function generateMetadata({params}: Props): Promise<Metadata> {
    const d = diploma("regulamentos", (await params).slug);
    return d ? metadados(d) : {};
}

export default async function Pagina({params}: Props) {
    const d = diploma("regulamentos", (await params).slug);
    if (!d) notFound();
    return <PaginaDiploma d={d}/>;
}
