# Arte dos anos de GitHub

Uma arte em SVG mostra há quanto tempo o perfil existe: **"11 anos"** grande, **"e 90 dias de GitHub"** menor, a linha "desde 11/09/2015 · 4.108 dias no total" e uma barra até o próximo aniversário. Ela é escrita em código, sem imagem externa, sem fonte externa e sem script, que o GitHub bloquearia.

- **Gerador:** [`scripts/arte-anos.mjs`](../../scripts/arte-anos.mjs), em Node puro, sem dependência. A data é a de hoje em Brasília. Para simular outra data, use `node scripts/arte-anos.mjs --data 2027-09-11 saida.svg`; com `--estreita`, sai a versão estreita. `--pasta dist` grava os 2 formatos, que é o que o workflow usa.
- **Testes:** [`scripts/arte-anos.test.mjs`](../../scripts/arte-anos.test.mjs). Eles rodam no `npm test` e no job `verificar` do CI. Cobrem 10/12/2026, 11/09/2027, 12/09/2027, a véspera, 29/02, o dia da criação e o contraste.
- **Aniversário (11/09):** a arte entra em modo celebração, com confete, a cor dourada e "ANIVERSÁRIO DE PERFIL". No dia seguinte, volta ao padrão com a cor do novo ano.
- **Uma cor por ano:** a tabela `CORES` no gerador traz 12 = dourado, 13 = verde, 14 = rosa e assim por diante. Depois do 14º ano, as cores recomeçam do 1.
- **2 formatos:** a arte larga (800×240) e a estreita (480×280, com tudo empilhado), para telas de até 600 px. O README usa `<picture>` com `media="(max-width: 600px)"`. A 360 px, a estreita fica com escala de ~0,69, e o menor texto passa a ter ~14 px, contra 8 px na larga. Se o navegador ignorar o `<source>`, aparece a arte larga.
- **Contraste:** a arte tem fundo próprio (`#0d1117`), então fica igual nos temas claro e escuro do GitHub. Todo texto passa de 4,5:1 sobre esse fundo, e o teste confere isso para todas as cores da tabela.

## Exemplos (gerados com as datas simuladas)

| Data | Estado | Larga | Estreita |
|---|---|---|---|
| 10/12/2026 | padrão: 11 anos e 90 dias, cor do 11º ano | [`arte-2026-12-10.svg`](arte-2026-12-10.svg) | [`arte-2026-12-10-estreita.svg`](arte-2026-12-10-estreita.svg) |
| 11/09/2027 | aniversário de 12 anos, dourado e com confete | [`arte-2027-09-11.svg`](arte-2027-09-11.svg) | [`arte-2027-09-11-estreita.svg`](arte-2027-09-11-estreita.svg) |
| 12/09/2027 | padrão de novo: 12 anos e 1 dia, cor do 12º ano | [`arte-2027-09-12.svg`](arte-2027-09-12.svg) | [`arte-2027-09-12-estreita.svg`](arte-2027-09-12-estreita.svg) |

## Como a arte chega ao perfil (falta a decisão do responsável, R12)

O README embute `output/arte-anos-github.svg` e `output/arte-anos-github-estreita.svg`. Esses arquivos ainda não existem: ele precisa de um passo no workflow.

**Por que no `main.yml` e não num workflow novo:** a action `crazy-max/ghaction-github-pages`, que publica o Pac-Man, recria a branch `output` só com o que está em `dist/` (`keep_history` vem desligado). Um workflow separado que gravasse a arte na `output` teria o arquivo apagado na próxima rodada do Pac-Man. Por isso, a proposta é gerar a arte no mesmo job, dentro de `dist/`, antes da publicação. Assim, sai 1 commit por rodada, como hoje.

Proposta de mudança no `.github/workflows/main.yml` (este PR **não** muda o arquivo):

```yaml
on:
  schedule: # execute every 12 hours
    - cron: "0 */12 * * *"
    - cron: "0 6 * * *" # arte dos anos: 03h em Brasília, logo depois da virada do dia
  workflow_dispatch:
  push:
    branches:
    - master

jobs:
  generate:
    permissions:
      contents: write
    runs-on: ubuntu-latest
    timeout-minutes: 5

    steps:
      - uses: actions/checkout@v4 # o gerador está no repositório

      - name: generate pacman-contribution-graph.svg
        uses: abozanona/pacman-contribution-graph@7332e1de7903ab780c3692a4127a59cc13872daa # v5.3.2
        with:
          github_user_name: ${{ github.repository_owner }}

      - name: gerar a arte dos anos de GitHub
        run: node scripts/arte-anos.mjs --pasta dist # grava a larga e a estreita

      - name: push pacman-contribution-graph.svg to the output branch
        # (sem mudança)
```

**Ordem para a `master`:** o trecho do README e a mudança no `main.yml` entram juntos. Se o README for antes, o perfil mostra o texto alternativo da arte no lugar da imagem até a primeira rodada do workflow.

**Cache do GitHub:** o proxy de imagens (camo) pode mostrar a arte de ontem por algumas horas depois da virada do dia.
