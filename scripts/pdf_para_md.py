#!/usr/bin/env python3
"""Converte o texto de um diploma (PDF com texto, ou .txt vindo de OCR) em Markdown por artigos.

Uso:
  python3 scripts/pdf_para_md.py ENTRADA [--inicio REGEX] [--fim REGEX] [--parte REGEX]

  --inicio  primeira linha a aproveitar (salta capa, sumário e índice)
  --fim     linha onde parar (assinaturas, outro diploma no mesmo Diário)
  --parte   linha que abre o regulamento anexo; o que vem antes fica como "Decreto de aprovação"

Escreve em stdout só o corpo. O cabeçalho (frontmatter) é preenchido à mão, a partir do PDF.
O script nunca corrige palavras: só junta linhas, tira cabeçalhos de página e separa artigos.
"""
import argparse, re, subprocess, sys

RUIDO = [
    r"^Publicado na I.? ?S[ée]rie", r"^P[áa]gina \d+ de \d+", r"^\d{1,5}$", r"^(\d+ )?DI[ÁA]RIO DA REP[ÚU]BLICA",
    r"^I ?S[ÉE]RIE\s*[—–-]", r"^(Assembleia Nacional|Presidente da Rep[úu]blica)$",
    r"^(Lei|Decreto Presidencial) n\.º [\d/A-Z-]+ de \d+ de \w+$", r"^[—–\-_.\s]+$",
    r"^[ÍI]ndice$", r"\.{6,}",
]
RUIDO = [re.compile(r) for r in RUIDO]
DIV = re.compile(r"^(T[ÍI]TULO|CAP[ÍI]TULO|SEC[ÇC][ÃA]O|SUBSEC[ÇC][ÃA]O|ANEXO)\s+([IVXLC]+|[ÚU]NIC[OA])\b\s*(.*)$")
ART = re.compile(r"^(?:ARTIGO|Artigo)\s+(\d+)\.?\s*[ºo°](?:-([A-Z]))?\s*[—–-]?\s*(.*)$")
ITEM = re.compile(r"^(\d{1,2}\.\s|[a-z]{1,3}\)|[ivx]+\))")
ASSINA = re.compile(r"^(O Presidente da Rep[úu]blica, J|Apreciado em Conselho|Publique-se|Luanda, aos)")


def pdftotext(caminho, *opcoes):
    return subprocess.run(["pdftotext", *opcoes, "-enc", "UTF-8", caminho, "-"], capture_output=True, encoding="utf-8").stdout


def por_colunas(caminho):
    """O modo -raw mantém a ordem das colunas e os hífenes de fim de linha, mas perde espaços: vêm da leitura normal."""
    junto = lambda l: re.sub(r"\s+", "", l)
    paginas = []
    for normal, raw in zip(pdftotext(caminho).split("\f"), pdftotext(caminho, "-raw").split("\f")):
        certas = {}
        for l in normal.split("\n"):
            certas.setdefault(junto(l), []).append(l)
        pos = [i for i, c in enumerate(normal) if not c.isspace()]
        colado, palavras = junto(normal), normal.split()
        pares = {a + b: f"{a} {b}" for a, b in zip(palavras, palavras[1:])}

        def espacada(l):
            j = junto(l)
            if certas.get(j):
                return certas[j].pop(0)
            i = colado.find(j) if j else -1
            if i >= 0:
                return " ".join(normal[pos[i]:pos[i + len(j) - 1] + 1].split())
            return " ".join(p if p in palavras else pares.get(p, p) for p in l.split())

        paginas.append("\n".join(map(espacada, raw.split("\n"))))
    return "\f".join(paginas)


def junta(t, p):
    """Junta duas linhas; o hífen de fim de linha só cai quando é mera translineação."""
    if re.search(r"[a-zà-ú]-$", t):
        if re.match(r"-[a-zà-ú]", p):
            return t + p[1:]
        if re.search(r"\b(infra|bem)-$", t, re.I) or (re.search(r"(ndo|[aei]r)-$", t) and re.match(r"(se|lhes?)\b", p)):
            return t + p
        if re.match(r"[a-zà-ú]", p):
            return t[:-1] + p
    return t + " " + p


def linhas(caminho):
    if caminho.endswith(".pdf"):
        t = por_colunas(caminho)
    else:
        t = open(caminho, encoding="utf8").read()
    for l in t.replace("\f", "\n").split("\n"):
        l = re.sub(r"\s+", " ", l).strip()
        # "SECÇÃO I I" é "SECÇÃO II" com o numeral partido pela extracção
        l = re.sub(r"^((?:T[ÍI]TULO|CAP[ÍI]TULO|SEC[ÇC][ÃA]O|SUBSEC[ÇC][ÃA]O) )([IVXLC]+(?: [IVXLC]+)+)$", lambda m: m[1] + m[2].replace(" ", ""), l)
        if l and not any(r.search(l) for r in RUIDO):
            yield l


def maius(t):
    return sum(c.isupper() for c in t) > 0.6 * max(1, sum(c.isalpha() for c in t))


def converter(ls, parte=None):
    out, buf, assinado = [], [], False

    def despeja():
        if buf:
            t = buf[0]
            for p in buf[1:]:
                t = junta(t, p)
            t = re.sub(r"^([a-z]{1,3}\))\s*-\s*", r"\1 ", t)
            out.append(re.sub(r"([;.](?: e| ou)?) ([a-z]{1,2}\)) ", r"\1\n\n\2 ", t))
            buf.clear()

    i, comecou = 0, False
    while i < len(ls):
        l = ls[i]
        if parte and re.search(parte, l):
            despeja(); nome = [l]
            while i + 1 < len(ls) and not DIV.match(ls[i + 1]) and not ART.match(ls[i + 1]) and maius(ls[i + 1]):
                i += 1; nome.append(ls[i])
            out.append("# " + " ".join(nome)); comecou = True; i += 1; continue
        d, a = DIV.match(l), ART.match(l)
        if d or a: assinado = False
        if d:
            despeja(); nome = [d[3]] if d[3] else []
            while i + 1 < len(ls) and not DIV.match(ls[i + 1]) and not ART.match(ls[i + 1]) and (not nome or maius(ls[i + 1]) or not d[3]):
                i += 1; nome.append(ls[i])
            nome = " ".join(nome).strip(" .")
            out.append(f"## {d[1].capitalize().replace('Capitulo', 'Capítulo')} {d[2]}" + (f" — {nome}" if nome else "")); comecou = True
        elif a and (a[3] == "" or a[3].startswith("(") or "—" in l):
            despeja(); num, resto, epi = a[1] + ".º" + (f"-{a[2]}" if a[2] else ""), a[3], ""
            if not resto and i + 1 < len(ls) and ls[i + 1].startswith("("):
                i += 1; resto = ls[i]
            if resto.startswith("("):
                while ")" not in resto and i + 1 < len(ls):
                    i += 1; resto += " " + ls[i]
                epi, resto = resto[1:].split(")", 1)
                resto = resto.strip(" .")
            out.append(f"### Artigo {num}" + (f" — {epi.strip()}" if epi else "")); comecou = True
            if resto: buf.append(resto)
        elif comecou:
            if ASSINA.match(l):
                despeja()
                if not assinado: out.append("---"); assinado = True
            elif ITEM.match(l) and not (buf and re.search(r"\b(n\.º|al[ií]neas?|artigos?|e|a|ou)$", buf[-1]) and not re.search(r"; (e|ou)$", buf[-1])
                                      and not re.match(r"\d{1,2}\. [A-ZÀ-Ú][a-zà-ú]+ ", l)): despeja()
            buf.append(l)
        i += 1
    despeja()
    return "\n\n".join(out) + "\n"


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", newline="\n"); sys.stderr.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("entrada"); p.add_argument("--inicio"); p.add_argument("--fim"); p.add_argument("--parte")
    a = p.parse_args()
    ls = list(linhas(a.entrada))
    if a.inicio:
        ini = [i for i, l in enumerate(ls) if re.search(a.inicio, l)]
        if not ini: sys.exit("--inicio não encontrado")
        ls = ls[ini[0]:]
    if a.fim:
        fim = [i for i, l in enumerate(ls) if re.search(a.fim, l)]
        if fim: ls = ls[:fim[0]]
    md = converter(ls, a.parte)
    n = re.findall(r"^### Artigo (\d+)", md, re.M)
    print(f"{len(n)} artigos: " + ",".join(n), file=sys.stderr)
    print(md, end="")