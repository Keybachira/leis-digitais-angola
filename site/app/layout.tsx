import type {Metadata, Viewport} from "next";
import {Literata, Schibsted_Grotesk} from "next/font/google";
import {Arranque} from "@/components/Arranque";
import {Cabecalho} from "@/components/Cabecalho";
import {Rodape} from "@/components/Rodape";
import {SITIO} from "@/lib/sitio";
import "./globals.css";

const interface_ = Schibsted_Grotesk({subsets: ["latin"], variable: "--f-interface", display: "swap"});
const leitura = Literata({subsets: ["latin"], variable: "--f-leitura", display: "swap", preload: false});

const DESCRICAO = "Encontre em segundos o artigo certo da legislação digital angolana: comunicações electrónicas, comércio em linha, domínios, publicidade e protecção de dados. Projecto independente.";

export const metadata: Metadata = {
    metadataBase: new URL(SITIO),
    title: {default: "Leis Digitais de Angola: pesquise a lei artigo a artigo", template: "%s | Leis Digitais de Angola"},
    description: DESCRICAO,
    authors: [{name: "Aquiles Bachira", url: "https://aquiles-bachira.vercel.app"}],
    openGraph: {
        siteName: "Leis Digitais de Angola", locale: "pt_AO", type: "website",
        images: [{url: "/partilha.png", width: 1200, height: 630, alt: "Leis Digitais de Angola. O que diz a lei sobre…"}],
    },
    twitter: {card: "summary_large_image", creator: "@aquiles_bachira"},
};

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: [{media: "(prefers-color-scheme: light)", color: "#0B4F3A"}, {media: "(prefers-color-scheme: dark)", color: "#083B2B"}],
};

export default function RootLayout({children}: {children: React.ReactNode}) {
    return (
        <html lang="pt-AO" className={`arranque ${interface_.variable} ${leitura.variable}`}>
            <body>
                <Arranque/>
                <Cabecalho/>
                {children}
                <Rodape/>
            </body>
        </html>
    );
}
