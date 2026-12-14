#!/usr/bin/env node
/**
 * Browser smoke test for the Learnings panel.
 *
 * Usage:
 *   DSH_SMOKE_URL="http://127.0.0.1:3079/<authenticated-url>" npm run smoke:panel
 *
 * The URL contains the current DSH token, so it is read from the environment and
 * never committed. The script is opt-in: without DSH_SMOKE_URL it exits 0 with a
 * skip message, which keeps the normal unit-test job independent from a browser.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const url = process.env.DSH_SMOKE_URL;
if (!url) {
  console.log('smoke:panel skipped: DSH_SMOKE_URL is not set');
  process.exit(0);
}

function chromiumPath() {
  const candidates = [process.env.DSH_CHROMIUM, chromium.executablePath()];
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  try {
    for (const name of fs.readdirSync(cache).filter((entry) => entry.startsWith('chromium-')).sort().reverse()) {
      candidates.push(path.join(cache, name, 'chrome-linux64', 'chrome'), path.join(cache, name, 'chrome-linux', 'chrome'));
    }
  } catch {
    // The Playwright install command may not have run yet.
  }
  return candidates.find((candidate) => typeof candidate === 'string' && fs.existsSync(candidate));
}

const executablePath = chromiumPath();
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`);
});

function check(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.getByText('Learnings', { exact: true }).first().click();
  await page.waitForSelector('[data-self-improvement-panel]', { timeout: 30000 });
  const panel = page.locator('[data-self-improvement-panel]');
  await page.waitForTimeout(3000);
  let text = await panel.innerText();
  check(text.includes('Entradas'), 'entries tab is missing');
  check(text.includes('Promoções'), 'promotions tab is missing');

  await page.getByRole('button', { name: /^Promoções/ }).first().click();
  await page.waitForTimeout(1200);
  text = await panel.innerText();
  check(text.includes('Promoções'), 'promotions tab did not activate');
  check(!text.includes('Página 2 de'), 'pagination leaked from the entries tab');

  await page.getByRole('button', { name: /^Entradas/ }).first().click();
  await page.waitForTimeout(1200);
  text = await panel.innerText();
  check(text.includes('Página 1 de'), 'pagination is missing on the entries tab');

  // A deselected card must go back to the same border as a card that was never
  // selected. This catches the border shorthand/longhand reset regression.
  const acceptedCard = page.getByRole('button', { name: /^Aceitas/ }).first();
  const dueCard = page.getByRole('button', { name: /^Revisão vencida/ }).first();
  await acceptedCard.click();
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: /^Entradas/ }).first().click();
  await page.waitForTimeout(700);
  const border = (locator) => locator.evaluate((node) => getComputedStyle(node).borderColor);
  check((await border(acceptedCard)) === (await border(dueCard)), 'a deselected card kept its old border');

  await page.getByRole('button', { name: 'Configurações' }).first().click();
  await page.waitForTimeout(1500);
  const settingsText = await page.locator('body').innerText();
  check(settingsText.includes('Exportar só regras com check'), 'the settings split did not render');

  check(errors.length === 0, `page errors: ${errors.slice(0, 3).join(' | ')}`);
  if (process.env.DSH_SMOKE_SCREENSHOT) {
    await page.screenshot({ path: process.env.DSH_SMOKE_SCREENSHOT });
  }
  console.log('smoke:panel ok');
} finally {
  await browser.close();
}
