// Fluxo principal (critério 3) e acessibilidade (critério 8) do perfil.
// O README desta branch é renderizado pela API de Markdown do GitHub, a mesma da página de perfil.
// O axe roda sobre esse HTML, sem o CSS do GitHub: contraste e tema da página são do GitHub.
import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PORTFOLIO = 'https://douglasabnovato-dev.vercel.app';
const ANIMACAO = 'https://raw.githubusercontent.com/douglasabnovato/douglasabnovato/output/pacman-contribution-graph';

let html;
async function renderizarReadme() {
  if (html) return html;
  const cabecalhos = { Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
  if (process.env.GITHUB_TOKEN) cabecalhos.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const resposta = await fetch('https://api.github.com/markdown', {
    method: 'POST',
    headers: cabecalhos,
    body: JSON.stringify({ text: fs.readFileSync('README.md', 'utf8'), mode: 'gfm', context: 'douglasabnovato/douglasabnovato' }),
  });
  expect(resposta.ok, `API de Markdown respondeu ${resposta.status}`).toBe(true);
  html = await resposta.text();
  return html;
}

async function abrirPerfil(page) {
  const corpo = await renderizarReadme();
  await page.setContent(
    `<!doctype html><html lang="pt-BR"><head><title>Perfil do GitHub (README renderizado)</title></head><body><main>${corpo}</main></body></html>`,
  );
}

// Resposta da navegação até o portfólio (ignora redirecionamentos)
function respostaDoPortfolio(page) {
  return page.waitForResponse(
    (r) => r.request().isNavigationRequest() && r.url().startsWith(PORTFOLIO) && (r.status() < 300 || r.status() >= 400),
  );
}

// axe sem violações nas regras WCAG A e AA
async function semViolacoes(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

test('do perfil ao portfólio em 1 clique, com axe sem violações', async ({ page }) => {
  await abrirPerfil(page);
  await semViolacoes(page);

  // O portfólio é o primeiro link do perfil
  const primeiro = page.locator('main a[href]').first();
  await expect(primeiro).toHaveAttribute('href', new RegExp(`^${PORTFOLIO}/?$`));
  await expect(primeiro).toBeVisible();

  const [resposta] = await Promise.all([respostaDoPortfolio(page), primeiro.click()]);
  expect(resposta?.status()).toBe(200);
  await expect(page).toHaveURL(new RegExp(`^${PORTFOLIO}`));
  await expect(page.locator('body')).not.toBeEmpty();
});

test('só com o teclado: no README renderizado, o primeiro Tab chega ao portfólio com foco visível e o Enter abre', async ({ page }) => {
  await abrirPerfil(page);
  await page.keyboard.press('Tab');
  const focado = await page.evaluate(() => document.activeElement?.getAttribute('href'));
  expect(focado).toMatch(new RegExp(`^${PORTFOLIO}/?$`));
  // Foco visível: o link casa com :focus-visible e tem contorno. O estilo é o padrão do navegador; no perfil publicado, é o do GitHub
  const foco = await page.evaluate(() => {
    const el = document.activeElement;
    const css = getComputedStyle(el);
    return { visivel: el.matches(':focus-visible'), contorno: css.outlineStyle, largura: parseFloat(css.outlineWidth) };
  });
  expect(foco.visivel).toBe(true);
  expect(foco.contorno).not.toBe('none');
  expect(foco.largura).toBeGreaterThan(0);

  const [resposta] = await Promise.all([respostaDoPortfolio(page), page.keyboard.press('Enter')]);
  expect(resposta?.status()).toBe(200);
  await expect(page).toHaveURL(new RegExp(`^${PORTFOLIO}`));
});

test('com os serviços de imagem fora do ar, o perfil segue legível e o portfólio a 1 clique', async ({ page }) => {
  // Simula a queda de selos, cartões do Medium e animação: toda imagem falha (inclusive pelo proxy camo do GitHub)
  await page.route('**/*', (rota) => (rota.request().resourceType() === 'image' ? rota.abort() : rota.continue()));
  await abrirPerfil(page);

  const imagens = page.locator('main img');
  expect(await imagens.count()).toBeGreaterThan(0);
  await expect.poll(() => imagens.evaluateAll((lista) => lista.every((img) => img.complete && img.naturalWidth === 0))).toBe(true);
  // Cada imagem quebrada mostra um alt não vazio; os selos dizem de que são
  const alts = await imagens.evaluateAll((lista) => lista.map((img) => img.alt.trim()));
  expect(alts.filter((alt) => alt === '')).toEqual([]);
  await expect(page.getByAltText('Badge: LinkedIn')).toBeVisible();
  expect(alts.filter((alt) => alt.startsWith('Badge: ')).length).toBeGreaterThan(20);

  const primeiro = page.locator('main a[href]').first();
  await expect(primeiro).toHaveAttribute('href', new RegExp(`^${PORTFOLIO}/?$`));
  await expect(primeiro).toBeVisible();
});

// A animação tem versão clara e escura (<picture> com prefers-color-scheme). É a única parte do perfil que muda com o tema.
for (const [tema, arquivo] of [['light', `${ANIMACAO}.svg`], ['dark', `${ANIMACAO}-dark.svg`]]) {
  test.describe(`tema ${tema}`, () => {
    test.use({ colorScheme: tema });
    test(`a animação usa a versão do tema ${tema}`, async ({ page }) => {
      await abrirPerfil(page);
      const animacao = page.getByAltText(/^Contribuição Pacman/);
      await expect(animacao).toBeVisible();
      await expect.poll(() => animacao.evaluate((img) => img.currentSrc)).toBe(arquivo);
      // A imagem do tema também carregou (um 404 deixaria a largura em 0)
      await expect.poll(() => animacao.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    });
  });
}

// A arte dos anos fica logo abaixo da headline, antes do portfólio. Com <picture>, a API não a embrulha num link:
// se isso mudar, o 1º link do perfil deixaria de ser o portfólio, e este teste acusa antes dos 2 de cima.
test('a arte dos anos vem antes do portfólio, fora de link, com a versão estreita no <picture>', async ({ page }) => {
  await abrirPerfil(page);
  const arte = page.getByAltText('Anos de GitHub, desde 11/09/2015', { exact: true });
  await expect(arte).toHaveCount(1);
  expect(await arte.evaluate((img) => img.closest('a') === null)).toBe(true);
  const antes = await arte.evaluate((img) => {
    const portfolio = document.querySelector('main a[href]');
    return Boolean(portfolio && img.compareDocumentPosition(portfolio) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(antes).toBe(true);
  await expect(page.locator('main picture source[media="(max-width: 600px)"]')).toHaveAttribute('srcset', /\/output\/arte-anos-github-estreita\.svg$/);
});
