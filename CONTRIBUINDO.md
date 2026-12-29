# Como contribuir

Obrigado por ajudares a manter a legislação digital angolana acessível.

## Regras

1. **Só texto oficial.** O texto vem do Diário da República. Não inventes, não completes e não corrijas nada.
2. **As gralhas ficam.** Se o PDF tem um erro, copia-o tal como está e descreve-o no *pull request*.
3. **Falta texto? Diz que falta.** Usa `texto: so-pdf` ou `texto: em-falta`. Nunca escrevas um artigo de exemplo.
4. **"Em vigor" só com fonte.** Sem uma fonte em `fonte_estado`, o estado é `por confirmar`. O site não compila de outra forma.
5. **Sem interpretações.** Este repositório guarda os textos, não comentários jurídicos.
6. **Um ficheiro por diploma**, em minúsculas e sem acentos: `protecao-dados-pessoais-lei-22-11.md`.

## Onde colocar

- `leis/`: leis
- `regulamentos/`: decretos presidenciais e decretos legislativos presidenciais
- `dados-brutos/`: o PDF original

## A ficha

```yaml
---
tipo: Decreto Presidencial
titulo: "Regulamento das Tecnologias e dos Serviços da Sociedade da Informação"
numero: "Decreto Presidencial n.º 202/11"
data_publicacao: "2011-07-22"
estado: alterada
fonte_estado:
  - "https://..."
tema: [comércio electrónico]
dr: "I Série, n.º 139"
pdf: "nome-do-ficheiro.pdf"
texto: completo
revisto: false
actualizado_em: "2026-12-29"
anexo_citacao: "Regulamento aprovado pelo"
artigos_afectados:
  - { artigos: "45-54, 88", efeito: revogado, por: "Decreto Legislativo Presidencial n.º 14/26" }
---
```

| Campo | O que é |
| --- | --- |
| `tipo` | `Lei`, `Decreto Presidencial` ou `Decreto Legislativo Presidencial` |
| `titulo_curto` | Opcional. Nome para espaços pequenos |
| `estado` | `em vigor`, `alterada`, `revogada` ou `por confirmar` |
| `fonte_estado` | Ligações que provam o estado. Obrigatório para `em vigor` |
| `pdf` | Nome do ficheiro em `dados-brutos/` |
| `texto` | `completo`, `so-pdf` ou `em-falta` |
| `revisto` | `true` só depois de alguém comparar o texto todo com o PDF. Junta então `verificado_em` |
| `actualizado_em` | Data da última mudança no conteúdo do ficheiro |
| `anexo_citacao` | Para textos aprovados por um decreto. Entra na citação: "Artigo 36.º do Regulamento aprovado pelo…" |
| `nota` | Opcional. Um aviso para quem lê |
| `relacoes` | O que este diploma faz a outros: `{ tipo: revoga, alvo: "nome-do-ficheiro-sem-md" }`. O tipo pode ser `revoga`, `altera` ou `republica` |
| `artigos_afectados` | Artigos deste diploma que outro revogou ou alterou. `efeito` é `revogado` ou `alterado`; `por` é o número do outro diploma, que também tem de ter ficha |

Escreve as datas entre aspas: `"2011-07-22"`.

## O texto

```markdown
### Artigo 1.º

É aprovado o Regulamento…

---

Assinaturas e datas do decreto.

# REGULAMENTO DAS TECNOLOGIAS…

## Capítulo I — Disposições Gerais

### Artigo 1.º — Objecto

1. Primeiro número.

a) Primeira alínea;

i) Primeira subalínea.
```

- Cada número, alínea e subalínea fica no seu parágrafo, com uma linha em branco antes.
- `# ` só para separar o decreto do texto que aprova. Uma lei começa logo em `## ` ou `### `.
- O build pára se faltar um artigo na sequência, se houver um artigo vazio ou se uma relação apontar para uma ficha que não existe.

O `scripts/pdf_para_md.py` ajuda a extrair o texto de um PDF que já tenha texto. Confere sempre o resultado.

## Processo

1. Faz *fork* e cria ou altera o ficheiro.
2. Dentro de `site/`, corre `npm run build`. Se algo estiver errado na ficha ou no texto, a mensagem diz o quê.
3. Abre um *pull request*.

Se encontrares um erro num texto já publicado, abre uma *issue* com o número do artigo e a página do PDF.
