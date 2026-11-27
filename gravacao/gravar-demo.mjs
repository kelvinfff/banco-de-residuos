// Grava um vídeo de demonstração do MVP com o Playwright.
// Pré-requisito: o site rodando em http://localhost:3000 (docker compose up).
// Uso: npm --prefix gravacao install && npm --prefix gravacao run gravar
// O vídeo sai em gravacao/videos/demo-banco-de-residuos.webm

import { chromium } from "playwright";
import { rename, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const ANUNCIO_ID = process.env.ANUNCIO_ID ?? "3"; // "Bagaço de goiaba com sementes", do João
const PASTA = path.resolve(import.meta.dirname, "videos");
const LARGURA = 1280;
const ALTURA = 800;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await rm(PASTA, { recursive: true, force: true });
  await mkdir(PASTA, { recursive: true });

  const browser = await chromium.launch({ slowMo: 120 });
  const context = await browser.newContext({
    viewport: { width: LARGURA, height: ALTURA },
    recordVideo: { dir: PASTA, size: { width: LARGURA, height: ALTURA } },
    locale: "pt-BR",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);

  // Rolagem suave, para o vídeo não "pular".
  const rolar = async (px, passos = 12) => {
    for (let i = 0; i < passos; i++) {
      await page.mouse.wheel(0, px / passos);
      await pausa(60);
    }
    await pausa(600);
  };
  const digitar = async (campo, texto) => {
    await campo.click();
    await campo.fill("");
    await campo.pressSequentially(texto, { delay: 55 });
  };
  const entrarComo = async (rotuloDemo) => {
    await context.clearCookies();
    await page.goto(`${BASE}/entrar`);
    await pausa(800);
    await page.getByRole("button", { name: rotuloDemo }).click();
    await pausa(700);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await page.waitForURL((u) => !u.pathname.startsWith("/entrar"));
    await pausa(1200);
  };

  // 1. Página inicial e vitrine (visitante)
  console.log("1/6 Página inicial e vitrine");
  await page.goto(BASE);
  await pausa(2500);
  await rolar(900);
  await rolar(900);
  await page.goto(`${BASE}/anuncios`);
  await pausa(2500);
  await rolar(700);
  await pausa(800);

  // 2. Compradora faz uma proposta
  console.log("2/6 Compradora envia proposta");
  await entrarComo("Compradora (compostagem)");
  await page.goto(`${BASE}/anuncios/${ANUNCIO_ID}`);
  await pausa(2000);
  await rolar(500);

  const abrirExistente = page.getByRole("link", { name: "Abrir negociação" });
  if (await abrirExistente.isVisible().catch(() => false)) {
    console.log("   (já havia negociação aberta; reaproveitando. Para um vídeo limpo: docker compose down -v)");
    await abrirExistente.click();
  } else {
    await digitar(page.getByLabel("Quantidade"), "500");
    await pausa(500);
    await digitar(page.getByLabel(/^Preço por/), "0,10");
    await pausa(500);
    await digitar(
      page.getByLabel(/^Mensagem/),
      "Olá! Tenho interesse para a compostagem. Posso retirar na próxima semana.",
    );
    await pausa(1500);
    await page.getByRole("button", { name: "Enviar proposta" }).click();
  }
  await page.waitForURL(/\/negociacoes\/\d+/);
  const urlNegociacao = page.url();
  await pausa(3000);

  // 3. Vendedor aceita
  console.log("3/6 Vendedor aceita a proposta");
  await entrarComo("Vendedor (agroindústria)");
  await page.goto(`${BASE}/negociacoes`);
  await pausa(2000);
  await page.goto(urlNegociacao);
  await pausa(2500);
  const aceitar = page.getByRole("button", { name: "Aceitar proposta" });
  if (await aceitar.isVisible().catch(() => false)) {
    await aceitar.click();
    await pausa(1500);
    await page.getByRole("button", { name: "Aceitar e fechar negócio" }).click();
    await page.waitForURL(/\/transacoes\/\d+/);
  } else {
    await page.getByRole("link", { name: "Ver transação" }).click();
    await page.waitForURL(/\/transacoes\/\d+/);
  }
  const urlTransacao = page.url();
  await pausa(2000);
  await rolar(500); // contato liberado
  await pausa(2500);

  // 4. Compradora paga (simulado) e confirma a retirada
  console.log("4/6 Compradora paga e confirma retirada");
  await entrarComo("Compradora (compostagem)");
  await page.goto(urlTransacao);
  await pausa(2500);
  const pagar = page.getByRole("button", { name: /^Pagar .*simulado/ });
  if (await pagar.isVisible().catch(() => false)) {
    await pagar.click();
    await pausa(1200);
    await page.getByRole("button", { name: "Pagar agora" }).click();
    await pausa(2500);
  }
  const retirar = page.getByRole("button", { name: "Confirmar retirada" });
  if (await retirar.first().isVisible().catch(() => false)) {
    await retirar.first().click();
    await pausa(1200);
    await page.getByRole("dialog").getByRole("button", { name: "Confirmar retirada" }).click();
    await pausa(2500);
  }
  await rolar(600);
  await pausa(2000);

  // 5. Painel do usuário
  console.log("5/6 Painel");
  await page.goto(`${BASE}/painel`);
  await pausa(3000);
  await rolar(600);

  // 6. Administração
  console.log("6/6 Administração");
  await entrarComo("Administração");
  await page.goto(`${BASE}/admin`);
  await pausa(3500);
  await rolar(800);
  await rolar(800);
  await pausa(2000);

  const video = page.video();
  await context.close();
  await browser.close();
  const destino = path.join(PASTA, "demo-banco-de-residuos.webm");
  await rename(await video.path(), destino);
  console.log(`\nVídeo salvo em ${destino}`);
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
