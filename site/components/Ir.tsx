"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import type {ComponentProps} from "react";

/** Uma ligação que vai buscar a página assim que se aponta para ela, e não antes. Ao clicar, já lá está. */
export function Ir({href, ...resto}: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & {href: string}) {
    const router = useRouter();
    const busca = () => router.prefetch(href.split(/[?#]/)[0] || "/");
    return <Link href={href} prefetch={false} onPointerEnter={busca} onTouchStart={busca} onFocus={busca} {...resto}/>;
}
