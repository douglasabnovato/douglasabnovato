// Testes da arte dos anos de GitHub (node --test, sem dependências), com datas simuladas.
import { test } from "node:test";
import assert from "node:assert/strict";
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

test("o confete não entra na área do texto, nos 2 formatos", () => {
  for (const [nome, { livre: [x0, y0, x1, y1] }] of Object.entries(FORMATOS)) {
    const pecas = [...confete(["#fff"], nome).matchAll(/(?:cx|x)="(\d+)" (?:cy|y)="(\d+)"/g)].map((m) => [+m[1], +m[2]]);
    assert.ok(pecas.length >= 20, `${nome}: só ${pecas.length} peças`);
    for (const [x, y] of pecas) assert.ok(!(x > x0 && x < x1 && y > y0 && y < y1), `${nome}: peça em ${x},${y}`);
  }
  assert.ok(FORMATOS.larga.livre[2] >= 680); // cobre o "dias no total" do aniversário
});
