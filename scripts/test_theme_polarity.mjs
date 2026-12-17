import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import http from 'node:http';
import assert from 'node:assert/strict';

const PORT = 4174;
const BASE_URL = `http://127.0.0.1:${PORT}/#/dashboard`;

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(url, (res) => {
          if (res.statusCode && res.statusCode < 500) resolve();
          else reject(new Error(`Status ${res.statusCode}`));
        });
        req.on('error', reject);
        req.setTimeout(1000, () => req.destroy());
      });
      return true;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  throw new Error(`Timeout waiting for server at ${url}`);
}

async function main() {
  console.log(`Starting client preview server on port ${PORT}...`);
  const server = spawn(
    'pnpm',
    ['--filter', '@coursenest/client', 'preview', '--port', String(PORT), '--host', '127.0.0.1'],
    { stdio: 'pipe' },
  );

  try {
    await waitForServer(`http://127.0.0.1:${PORT}`);
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    const themes = [
      'obsidian',
      'halal',
      'sakura',
      'toybox',
      'cyberpunk',
      'manga',
      'ghibli',
      'oled',
      'paper',
    ];

    for (const themeId of themes) {
      // Open Theme Studio modal
      await page.getByRole('button', { name: 'Theme Studio' }).click();
      await page.locator(`[data-theme-id="${themeId}"]`).click();

      // Test Light Mode in Theme Studio
      await page.locator('[data-color-mode="light"]').click();
      const lightState = await page.evaluate(() => {
        const cs = getComputedStyle(document.documentElement);
        return {
          theme: document.documentElement.getAttribute('data-theme'),
          hasDark: document.documentElement.classList.contains('dark'),
          bg: cs.getPropertyValue('--cn-bg').trim(),
          text: cs.getPropertyValue('--cn-text-primary').trim(),
        };
      });

      assert.equal(lightState.theme, themeId, `${themeId} light mode lost data-theme`);
      assert.equal(lightState.hasDark, false, `${themeId} light mode should not have .dark`);

      // Close modal and toggle Dark Mode via Header Moon button
      await page.getByRole('button', { name: 'Done' }).click();
      await page.getByRole('button', { name: 'Toggle theme mode' }).click();

      const darkState = await page.evaluate(() => {
        const cs = getComputedStyle(document.documentElement);
        return {
          theme: document.documentElement.getAttribute('data-theme'),
          hasDark: document.documentElement.classList.contains('dark'),
          bg: cs.getPropertyValue('--cn-bg').trim(),
          text: cs.getPropertyValue('--cn-text-primary').trim(),
        };
      });

      assert.equal(darkState.theme, themeId, `${themeId} header dark toggle switched away from theme!`);
      assert.equal(darkState.hasDark, true, `${themeId} dark mode should apply .dark`);
      assert.notEqual(
        lightState.bg.toLowerCase(),
        darkState.bg.toLowerCase(),
        `${themeId} light (${lightState.bg}) and dark (${darkState.bg}) backgrounds must differ`,
      );

      console.log(`  ✔ ${themeId}: light(${lightState.bg}) <-> dark(${darkState.bg})`);
    }

    await browser.close();
    console.log('\nALL 9 THEMES VERIFIED IN BOTH LIGHT & DARK MODES!');
  } finally {
    server.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
