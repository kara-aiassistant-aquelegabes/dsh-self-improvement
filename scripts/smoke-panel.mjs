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

/** Resolve an existing Chromium executable from the environment, Playwright or its cache. */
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

/** Throw with the given message when the condition does not hold. */
function check(condition, message) {
  if (!condition) throw new Error(message);
}

try {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1500);
  if ((await page.locator('[data-self-improvement-panel]').count()) === 0) {
    const label = /Learnings|Aprendizados|Aprendizajes|学习记录/;
    const sidebarRows = page.locator('[data-slot="sidebar.panellist"] [data-slot-item]').filter({ hasText: label });
    if ((await sidebarRows.count()) > 0) await sidebarRows.first().click();
    else await page.getByRole('button', { name: label }).first().click();
  }
  await page.waitForSelector('[data-self-improvement-panel]', { timeout: 30000 });
  const panel = page.locator('[data-self-improvement-panel]');
  await page.waitForTimeout(3000);

  const tabs = panel.locator('[role="tablist"] [role="tab"]');
  check((await tabs.count()) >= 2, 'panel tabs are missing');
  check((await panel.locator('[role="tabpanel"]').count()) === 1, 'exactly one panel tabpanel must be mounted');

  await panel.locator('#self-improvement-tab-promotions').click();
  await page.waitForTimeout(800);
  check((await page.locator('#self-improvement-panel-promotions').count()) === 1, 'promotions tabpanel did not activate');
  check((await page.locator('#self-improvement-panel-entries').count()) === 0, 'entries tabpanel leaked into promotions');

  await panel.locator('#self-improvement-tab-entries').click();
  await page.waitForTimeout(800);
  check((await page.locator('#self-improvement-panel-entries').count()) === 1, 'entries tabpanel did not activate');
  check((await panel.locator('[data-searchable-select]').count()) >= 3, 'entries filters are not searchable selects');

  await panel.locator('#self-improvement-tab-journal').click();
  await page.waitForTimeout(800);
  check((await page.locator('#self-improvement-panel-journal').count()) === 1, 'journal tabpanel did not activate');
  check((await page.locator('#self-improvement-panel-entries').count()) === 0, 'entries tabpanel leaked into journal');

  await panel.locator('[data-plugin-settings-shortcut]').click();
  await page.waitForSelector('[data-plugin-settings]', { timeout: 30000 });
  await page.waitForSelector('[data-plugin-settings] [data-searchable-select]', { timeout: 30000 });
  const settings = page.locator('[data-plugin-settings]');
  check((await settings.locator('[role="tablist"] [role="tab"]').count()) === 5, 'settings must have five tabs');
  check((await settings.locator('[role="tabpanel"]').count()) === 1, 'settings tabpanel is missing');
  check((await settings.locator('[data-searchable-select]').count()) >= 2, 'General tab must render searchable selects');
  check((await settings.locator('input[type="checkbox"], select').count()) === 0, 'settings must not render raw selects or checkboxes');

  await settings.locator('#self-improvement-settings-tab-memory').click();
  await page.waitForTimeout(400);
  check((await page.locator('#self-improvement-settings-panel-memory').count()) === 1, 'memory settings tab did not activate');
  check((await page.locator('#self-improvement-settings-panel-general').count()) === 0, 'general settings panel leaked into memory');

  await settings.locator('#self-improvement-settings-tab-journal').click();
  await page.waitForTimeout(600);
  check((await page.locator('#self-improvement-settings-panel-journal').count()) === 1, 'journal settings tab did not activate');
  check((await page.locator('#self-improvement-settings-panel-memory').count()) === 0, 'memory settings panel leaked into journal');

  check(errors.length === 0, `page errors: ${errors.slice(0, 3).join(' | ')}`);
  if (process.env.DSH_SMOKE_SCREENSHOT) {
    await page.screenshot({ path: process.env.DSH_SMOKE_SCREENSHOT });
  }
  console.log('smoke:panel ok');
} finally {
  await browser.close();
}
