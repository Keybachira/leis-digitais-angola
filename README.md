# Leis Digitais de Angola

Repositório aberto da legislação angolana sobre tecnologias digitais: protecção de dados, comunicações electrónicas, cibercriminalidade e segurança.

> Projecto independente. Não é um site oficial e não substitui o Diário da República nem aconselhamento jurídico.

## Estrutura

```
leis/           um ficheiro Markdown por lei
regulamentos/   decretos presidenciais e decretos legislativos presidenciais
dados-brutos/   PDFs originais do Diário da República
scripts/        extracção de texto dos PDFs
skills/         skill para as IAs consultarem as leis ao criar um projecto
design/         logótipo original
site/           website (Next.js) gerado a partir dos ficheiros acima
indice.json     resumo de todas as fichas (gerado automaticamente)
```

O site é estático. No build, lê os ficheiros, valida a sequência dos artigos, gera o índice de pesquisa e desenha uma linha contínua por diploma, inspirada nos *sona* Chokwe.

## Ligar uma IA às leis

```bash
npx skills add https://leis-digitais-angola.vercel.app
```

A skill lê os artigos em `/dados/` no site, cita-os com ligação e deixa um `LEIS.md` no projecto. Mais em [Ligar uma IA às leis](https://leis-digitais-angola.vercel.app/para-ias).

## Correr o site

```bash
cd site
npm install
npm run dev
```

## Contribuir

Lê o [CONTRIBUINDO.md](CONTRIBUINDO.md).
