# Leis Digitais de Angola

Repositório aberto da legislação angolana sobre tecnologias digitais: protecção de dados, comunicações electrónicas, cibercriminalidade e segurança.

> Projecto independente. Não é um site oficial e não substitui o Diário da República nem aconselhamento jurídico.

## Estrutura

```
leis/           um ficheiro Markdown por lei
regulamentos/   decretos presidenciais e decretos legislativos presidenciais
dados-brutos/   PDFs originais do Diário da República
scripts/        extracção de texto dos PDFs
design/         logótipo original
site/           website (Next.js) gerado a partir dos ficheiros acima
indice.json     resumo de todas as fichas (gerado automaticamente)
```

O site é estático. No build, lê os ficheiros, valida a sequência dos artigos, gera o índice de pesquisa e desenha uma linha contínua por diploma, inspirada nos *sona* Chokwe.

## Correr o site

```bash
cd site
npm install
npm run dev
```

## Contribuir

Lê o [CONTRIBUINDO.md](CONTRIBUINDO.md).
