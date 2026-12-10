// Arte dos anos de GitHub: SVG com os anos e os dias de conta, desde 11/09/2015.
// Sem dependências. Uso: node scripts/arte-anos.mjs [--data AAAA-MM-DD] [--estreita] [saida.svg], ou --pasta dist
// Sem --data, usa o dia de hoje em Brasília. Sem saída, escreve no stdout.
// No aniversário (11/09), entra o modo celebração; no dia seguinte, volta ao padrão com a cor do novo ano.
import fs from "node:fs";

export const INICIO = { ano: 2015, mes: 9, dia: 11 };
export const FUNDO = "#0d1117";

// Uma cor por ano de conta: [clara, forte]. A clara é a do texto; a forte fecha o gradiente.
// Depois do último ano da tabela, as cores recomeçam do 1.
export const CORES = {
  1: ["#9ecbff", "#58a6ff"], // azul
  2: ["#d2a8ff", "#a371f7"], // roxo
  3: ["#ffa198", "#f85149"], // coral
  4: ["#7ee2b8", "#3fb950"], // menta
  5: ["#ffdf5d", "#d29922"], // amarelo
  6: ["#a5d6ff", "#1f6feb"], // céu
  7: ["#ffb3d1", "#db61a2"], // magenta
  8: ["#b9f6ca", "#2ea043"], // verde-claro
  9: ["#ffc680", "#db6d28"], // laranja
  10: ["#c9d1d9", "#8b949e"], // prata
  11: ["#79e0ee", "#1b9aaa"], // turquesa
  12: ["#ffe08a", "#e3b341"], // dourado
  13: ["#9be9a8", "#40c463"], // verde
  14: ["#ffadd2", "#e85aad"], // rosa
};
const DOURADO = CORES[12];

export function corDoAno(anos) {
  const n = Object.keys(CORES).length;
  return CORES[((Math.max(anos, 1) - 1) % n) + 1];
}

// Data de hoje em Brasília, como {ano, mes, dia}
export function hojeEmBrasilia(agora = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(agora)
      .map((x) => [x.type, x.value]),
  );
  return { ano: +p.year, mes: +p.month, dia: +p.day };
}

export function lerData(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
  if (!m) throw new Error(`data inválida: ${s} (use AAAA-MM-DD)`);
  const d = { ano: +m[1], mes: +m[2], dia: +m[3] };
  const t = new Date(Date.UTC(d.ano, d.mes - 1, d.dia));
  if (t.getUTCMonth() !== d.mes - 1 || t.getUTCDate() !== d.dia) throw new Error(`data inexistente: ${s}`);
  return d;
}

const utc = (d) => Date.UTC(d.ano, d.mes - 1, d.dia);
const DIA = 86400000;

export function calcular(d) {
  if (utc(d) < utc(INICIO)) throw new Error("data antes da criação da conta");
  const fezNesteAno = d.mes > INICIO.mes || (d.mes === INICIO.mes && d.dia >= INICIO.dia);
  const anos = d.ano - INICIO.ano - (fezNesteAno ? 0 : 1);
  const ultimo = { ano: INICIO.ano + anos, mes: INICIO.mes, dia: INICIO.dia };
  const proximo = { ano: ultimo.ano + 1, mes: INICIO.mes, dia: INICIO.dia };
  const dias = Math.round((utc(d) - utc(ultimo)) / DIA);
  const total = Math.round((utc(d) - utc(INICIO)) / DIA);
  const doAno = Math.round((utc(proximo) - utc(ultimo)) / DIA);
  const aniversario = anos >= 1 && dias === 0;
  return { anos, dias, total, doAno, aniversario, cor: aniversario ? DOURADO : corDoAno(anos) };
}

const mil = (n) => n.toLocaleString("pt-BR");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export function frase(c) {
  if (c.aniversario) return `Hoje o perfil faz ${plural(c.anos, "ano", "anos")} de GitHub, desde 11/09/2015`;
  if (c.anos === 0) return `${plural(c.dias, "dia", "dias")} de GitHub, desde 11/09/2015`;
  return `${plural(c.anos, "ano", "anos")} e ${plural(c.dias, "dia", "dias")} de GitHub, desde 11/09/2015`;
}

// Dois formatos: a arte larga (800×240) e a estreita (480×280), para telas de até 600 px.
// Em cada um, "livre" é a área do texto, onde o confete não entra.
export const FORMATOS = {
  larga: { w: 800, h: 240, livre: [30, 28, 700, 220], pecas: 30 },
  estreita: { w: 480, h: 280, livre: [20, 20, 470, 250], pecas: 15 },
};

// Confete em posições fixas (gerador pseudoaleatório com semente), para a arte ser igual a cada execução
export function confete(cores, formato = "larga") {
  const { w, h, livre: [x0, y0, x1, y1], pecas: maximo } = FORMATOS[formato];
  let s = 2015;
  const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pecas = [];
  for (let i = 0; i < 600 && pecas.length < maximo; i++) {
    const x = Math.round(10 + r() * (w - 20)), y = Math.round(8 + r() * (h - 16));
    const cor = cores[i % cores.length], ang = Math.round(r() * 180), tam = r();
    if (x > x0 && x < x1 && y > y0 && y < y1) continue; // não cobre o número nem o texto
    pecas.push(
      i % 3 === 0
        ? `<circle cx="${x}" cy="${y}" r="${(2 + tam * 2.5).toFixed(1)}" fill="${cor}"/>`
        : `<rect x="${x}" y="${y}" width="${(4 + tam * 5).toFixed(1)}" height="3" rx="1" fill="${cor}" transform="rotate(${ang} ${x} ${y})"/>`,
    );
  }
  return pecas.join("");
}

export function svg(d, formato = "larga") {
  if (!FORMATOS[formato]) throw new Error(`formato inválido: ${formato}`);
  const c = calcular(d);
  const [clara, forte] = c.cor;
  const titulo = frase(c);
  const fonte = `font-family="'Segoe UI', -apple-system, Helvetica, Arial, sans-serif"`;
  const numero = c.anos === 0 ? "" : plural(c.anos, "ano", "anos");
  const dias = `${c.anos === 0 ? "" : "e "}${plural(c.dias, "dia", "dias")} de GitHub`;
  const falta = `${plural(c.doAno - c.dias, "dia", "dias")} para os ${c.anos + 1} anos`;
  const { w, h } = FORMATOS[formato];
  const t = (x, y, tam, cor, txt, extra = "") => `<text x="${x}" y="${y}" ${fonte} font-size="${tam}"${extra} fill="${cor}">${txt}</text>`;
  const barra = (x, y, larg) =>
    `<rect x="${x}" y="${y}" width="${larg}" height="8" rx="4" fill="#30363d"/>
  <rect x="${x}" y="${y}" width="${Math.max(Math.round((c.dias / c.doAno) * larg), 8)}" height="8" rx="4" fill="${clara}"/>`;
  const festa = [DOURADO[0], CORES[13][0], CORES[14][0], CORES[1][0]];
  let corpo;
  if (formato === "larga") {
    corpo = c.aniversario
      ? `${confete(festa, "larga")}
  ${t(40, 58, 20, clara, "ANIVERSÁRIO DE PERFIL", ' font-weight="700" letter-spacing="3"')}
  ${t(36, 150, 96, "url(#g)", numero, ' font-weight="800"')}
  ${t(40, 190, 24, "#e6edf3", `de GitHub, desde 11/09/2015 · ${mil(c.total)} dias no total`)}`
      : `${t(36, 128, 96, "url(#g)", numero, ' font-weight="800"')}
  ${t(40, 166, 30, clara, dias)}
  ${t(40, 204, 20, "#c9d1d9", `desde 11/09/2015 · ${mil(c.total)} dias no total`)}
  ${barra(480, 190, 280)}
  ${t(760, 176, 18, "#c9d1d9", falta, ' text-anchor="end"')}`;
  } else {
    corpo = c.aniversario
      ? `${confete(festa, "estreita")}
  ${t(32, 56, 22, clara, "ANIVERSÁRIO DE PERFIL", ' font-weight="700" letter-spacing="2"')}
  ${t(28, 150, 96, "url(#g)", numero, ' font-weight="800"')}
  ${t(32, 196, 26, "#e6edf3", "de GitHub, desde 11/09/2015")}
  ${t(32, 234, 24, "#e6edf3", `${mil(c.total)} dias no total`)}`
      : `${t(28, 112, 96, "url(#g)", numero, ' font-weight="800"')}
  ${t(32, 156, 32, clara, dias)}
  ${t(32, 192, 22, "#c9d1d9", `desde 11/09/2015 · ${mil(c.total)} dias`)}
  ${t(32, 228, 20, "#c9d1d9", falta)}
  ${barra(32, 242, 416)}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t">
  <title id="t">${esc(titulo)}</title>
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${clara}"/><stop offset="1" stop-color="${forte}"/></linearGradient></defs>
  <rect width="${w}" height="${h}" rx="16" fill="${FUNDO}"/>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="15.5" fill="none" stroke="${forte}" stroke-opacity="0.6"/>
  ${corpo}
</svg>
`;
}

// Contraste WCAG entre duas cores #rrggbb
export function contraste(a, b) {
  const lum = (h) => {
    const [r, g, bb] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bb;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}


// CLI: [--data AAAA-MM-DD] [--estreita] [saida.svg], ou --pasta <dir> para gravar os 2 formatos
// (arte-anos-github.svg e arte-anos-github-estreita.svg), que é o que o workflow usa.
if (process.argv[1]?.replaceAll(String.fromCharCode(92), "/").endsWith("scripts/arte-anos.mjs")) {
  const args = process.argv.slice(2);
  const tirar = (nome, comValor) => {
    const i = args.indexOf(nome);
    if (i < 0) return undefined;
    return comValor ? args.splice(i, 2)[1] : (args.splice(i, 1), true);
  };
  const dataTxt = tirar("--data", true);
  const data = dataTxt ? lerData(dataTxt) : hojeEmBrasilia();
  const pasta = tirar("--pasta", true);
  const estreita = tirar("--estreita", false);
  if (pasta) {
    fs.mkdirSync(pasta, { recursive: true });
    fs.writeFileSync(`${pasta}/arte-anos-github.svg`, svg(data, "larga"));
    fs.writeFileSync(`${pasta}/arte-anos-github-estreita.svg`, svg(data, "estreita"));
  } else {
    const saida = svg(data, estreita ? "estreita" : "larga");
    if (args[0]) fs.writeFileSync(args[0], saida);
    else process.stdout.write(saida);
  }
}
