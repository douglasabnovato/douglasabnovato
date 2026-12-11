// Testes da arte dos anos de GitHub (node --test, sem dependências), com datas simuladas.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { calcular, lerData, svg, frase, CORES, FUNDO, contraste, corDoAno, hojeEmBrasilia, confete, FORMATOS } from "./arte-anos.mjs";

const em = (s) => calcular(lerData(s));

test("10/12/2026: 11 anos e 90 dias, 4.108 no total", () => {
  const c = em("2026-12-10");
  assert.deepEqual([c.anos, c.dias, c.total, c.aniversario], [11, 90, 4108, false]);
  assert.equal(frase(c), "11 anos e 90 dias de GitHub, desde 11/09/2015");
  assert.deepEqual(c.cor, CORES[11]);
});

test("11/09/2027: modo aniversário de 12 anos, dourado", () => {
  const c = em("2027-09-11");
  assert.deepEqual([c.anos, c.dias, c.aniversario], [12, 0, true]);
  assert.deepEqual(c.cor, CORES[12]);
  const s = svg(lerData("2027-09-11"));
  assert.match(s, /ANIVERSÁRIO DE PERFIL/);
  assert.match(s, />12 anos</);
});

test("12/09/2027: volta ao padrão, com 1 dia e a cor do 12º ano", () => {
  const c = em("2027-09-12");
  assert.deepEqual([c.anos, c.dias, c.aniversario], [12, 1, false]);
  assert.deepEqual(c.cor, CORES[12]);
  const s = svg(lerData("2027-09-12"));
  assert.doesNotMatch(s, /ANIVERSÁRIO/);
  assert.match(s, />e 1 dia de GitHub</);
});

test("10/09/2027: véspera, ainda 11 anos e 364 dias", () => {
  const c = em("2027-09-10");
  assert.deepEqual([c.anos, c.dias, c.doAno], [11, 364, 365]);
});

test("29/02 existe só em ano bissexto e entra na conta", () => {
  const c = em("2028-02-29");
  assert.deepEqual([c.anos, c.dias], [12, 171]);
  assert.equal(em("2028-03-01").dias, 172);
  assert.equal(em("2028-09-10").doAno, 366); // de 11/09/2027 a 11/09/2028 passa por 29/02
  assert.throws(() => lerData("2027-02-29"), /inexistente/);
});

test("dia da criação e antes dela", () => {
  assert.equal(frase(em("2015-09-11")), "0 dias de GitHub, desde 11/09/2015");
  assert.equal(em("2015-09-11").aniversario, false);
  assert.throws(() => em("2015-09-10"), /antes da criação/);
  assert.throws(() => lerData("10/12/2026"), /inválida/);
});

test("uma cor por ano, recomeçando depois da tabela", () => {
  const n = Object.keys(CORES).length;
  assert.deepEqual([CORES[12], CORES[13], CORES[14]].map((c) => c[0]), ["#ffe08a", "#9be9a8", "#ffadd2"]);
  assert.deepEqual(corDoAno(n + 1), CORES[1]);
  assert.equal(new Set(Object.values(CORES).map((c) => c[0])).size, n);
});

test("contraste: todo texto da arte passa de 4,5:1 sobre o fundo próprio (vale nos temas claro e escuro)", () => {
  for (const [ano, [clara, forte]] of Object.entries(CORES)) {
    assert.ok(contraste(clara, FUNDO) >= 4.5, `ano ${ano}: ${clara} dá ${contraste(clara, FUNDO).toFixed(2)}`);
    assert.ok(contraste(forte, FUNDO) >= 3, `ano ${ano}: ${forte} (número grande) dá ${contraste(forte, FUNDO).toFixed(2)}`);
  }
  for (const cinza of ["#e6edf3", "#c9d1d9"]) assert.ok(contraste(cinza, FUNDO) >= 4.5);
});

test("o SVG é acessível e sem nada que o GitHub bloqueie", () => {
  for (const d of ["2026-12-10", "2027-09-11", "2027-09-12"]) {
    const s = svg(lerData(d));
    assert.match(s, /role="img" aria-labelledby="t"/);
    assert.match(s, /<title id="t">[^<]+de GitHub/);
    assert.doesNotMatch(s, /<script|<image|@import|href=|<foreignObject/);
    assert.equal(svg(lerData(d)), s); // igual a cada execução
  }
});

test("hoje é contado em Brasília", () => {
  assert.deepEqual(hojeEmBrasilia(new Date("2027-09-11T02:00:00Z")), { ano: 2027, mes: 9, dia: 10 });
  assert.deepEqual(hojeEmBrasilia(new Date("2027-09-11T03:00:00Z")), { ano: 2027, mes: 9, dia: 11 });
});

test("versão estreita (480×280): mesma frase, texto de 20 px ou mais", () => {
  for (const d of ["2026-12-10", "2027-09-11", "2027-09-12"]) {
    const larga = svg(lerData(d)), estreita = svg(lerData(d), "estreita");
    assert.match(estreita, /viewBox="0 0 480 280"/);
    assert.equal(estreita.match(/<title id="t">([^<]+)/)[1], larga.match(/<title id="t">([^<]+)/)[1]);
    const tamanhos = [...estreita.matchAll(/font-size="(\d+)"/g)].map((m) => +m[1]);
    assert.ok(Math.min(...tamanhos) >= 20, `menor fonte: ${Math.min(...tamanhos)}`);
    assert.doesNotMatch(estreita, /<script|<image|@import|href=|<foreignObject/);
  }
  assert.match(svg(lerData("2027-09-11"), "estreita"), /ANIVERSÁRIO DE PERFIL/);
  assert.throws(() => svg(lerData("2026-12-10"), "quadrada"), /formato inválido/);
});

// Caixas dos textos medidas no SVG (com folga), independentes da área livre do gerador:
// se o filtro do confete mudar ou sumir, este teste acusa.
const TEXTO = {
  larga: [[36, 36, 340, 62], [32, 68, 430, 156], [36, 168, 680, 198]],
  estreita: [[28, 32, 330, 60], [24, 68, 420, 154], [28, 172, 400, 202], [28, 212, 300, 240]],
};

// Caixa de cada peça como ela aparece: o círculo pelo raio, e o retângulo pelos 4 cantos depois do rotate.
// Não basta o ponto de ancoragem: uma peça de até 9 px, girada a partir de fora, pode entrar no texto.
function caixasDoConfete(s) {
  const caixas = [];
  for (const [, cx, cy, r] of s.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#(?!0d1117|30363d)/g))
    caixas.push([+cx - +r, +cy - +r, +cx + +r, +cy + +r]);
  for (const [, x, y, w, h, ang] of s.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="1" fill="#(?!0d1117|30363d)[^"]*" transform="rotate\(([\d.]+) /g)) {
    const t = (+ang * Math.PI) / 180, c = Math.cos(t), sn = Math.sin(t);
    const cantos = [[0, 0], [+w, 0], [0, +h], [+w, +h]].map(([dx, dy]) => [+x + dx * c - dy * sn, +y + dx * sn + dy * c]);
    caixas.push([Math.min(...cantos.map((p) => p[0])), Math.min(...cantos.map((p) => p[1])), Math.max(...cantos.map((p) => p[0])), Math.max(...cantos.map((p) => p[1]))]);
  }
  return caixas;
}

test("o confete do aniversário não cobre nenhum texto, nos 2 formatos", () => {
  for (const formato of ["larga", "estreita"]) {
    const s = svg(lerData("2027-09-11"), formato);
    const pecas = caixasDoConfete(s);
    assert.equal(pecas.length, FORMATOS[formato].pecas, `${formato}: a caixa de cada peça foi lida`);
    for (const [px0, py0, px1, py1] of pecas)
      for (const [x0, y0, x1, y1] of TEXTO[formato])
        assert.ok(px1 < x0 || px0 > x1 || py1 < y0 || py0 > y1, `${formato}: peça ${[px0, py0, px1, py1].map(Math.round)} cobre o texto ${[x0, y0, x1, y1]}`);
  }
  assert.ok(confete(["#fff"], "estreita").split("<").length - 1 <= 15); // a estreita leva no máximo 15 peças
  assert.ok(FORMATOS.larga.livre[2] >= 680 && FORMATOS.larga.livre[1] <= 28);
});

test("todo aniversário é dourado (12, 13 e 30 anos), e o dia seguinte tem a cor do ano", () => {
  for (const [d, anos] of [["2027-09-11", 12], ["2028-09-11", 13], ["2045-09-11", 30]]) {
    const c = em(d);
    assert.deepEqual([c.anos, c.aniversario, c.cor], [anos, true, CORES[12]]);
  }
  assert.deepEqual(em("2028-09-12").cor, CORES[13]);
  assert.deepEqual(em("2045-09-12").cor, corDoAno(30));
});

test("barra e contagem regressiva", () => {
  const larga = svg(lerData("2026-12-10")), estreita = svg(lerData("2026-12-10"), "estreita");
  assert.match(larga, />275 dias para os 12 anos</);
  assert.match(larga, /<rect x="480" y="190" width="69" height="8"/); // 90 de 365 dias em 280 px
  assert.match(estreita, /<rect x="32" y="242" width="103" height="8"/); // 90 de 365 dias em 416 px
  assert.match(svg(lerData("2027-09-10")), />1 dia para os 12 anos</);
  assert.match(svg(lerData("2027-09-12")), /<rect x="480" y="190" width="8" height="8"/); // largura mínima visível
  assert.doesNotMatch(svg(lerData("2027-09-11")), /para os \d+ anos/); // o aniversário não tem barra
});

test("contraste: a fórmula bate com valores conhecidos da WCAG", () => {
  assert.equal(contraste("#ffffff", "#000000").toFixed(1), "21.0");
  assert.equal(contraste("#767676", "#ffffff").toFixed(2), "4.54");
  assert.equal(contraste("#ffffff", "#ffffff"), 1);
});

test("CLI: --pasta grava os 2 formatos, --estreita e --data funcionam, e data ruim sai com erro", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arte-"));
  const cli = (...a) => spawnSync(process.execPath, ["scripts/arte-anos.mjs", ...a], { encoding: "utf8" });
  assert.equal(cli("--data", "2026-12-10", "--pasta", dir).status, 0);
  assert.equal(fs.readFileSync(path.join(dir, "arte-anos-github.svg"), "utf8"), svg(lerData("2026-12-10")));
  assert.equal(fs.readFileSync(path.join(dir, "arte-anos-github-estreita.svg"), "utf8"), svg(lerData("2026-12-10"), "estreita"));
  assert.equal(cli("--data", "2027-09-11", "--estreita").stdout, svg(lerData("2027-09-11"), "estreita"));
  const ruim = cli("--data", "2027-02-29");
  assert.notEqual(ruim.status, 0);
  assert.match(ruim.stderr, /inexistente/);
  fs.rmSync(dir, { recursive: true, force: true });
});
