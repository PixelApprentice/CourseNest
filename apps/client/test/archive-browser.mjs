import { createServer } from 'vite';
import { chromium } from 'playwright';
import { BlobWriter, ZipWriter, TextReader } from '@zip.js/zip.js';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const server = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), server: { port: 5194, host: '127.0.0.1' } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('html[data-theme="manga"]');
  for (const width of [390, 900, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width);
  }
  async function make(password) {
    const writer = new ZipWriter(new BlobWriter(), { password });
    await writer.add('lesson.txt', new TextReader('hello'));
    await writer.add('second.txt', new TextReader('world'));
    return [...new Uint8Array(await (await writer.close()).arrayBuffer())];
  }
  const results = await page.evaluate(async ([a,b]) => {
    const { parseCourseArchives } = await import('/src/lib/zipImporter.ts');
    const file = (data, i) => new File([new Uint8Array(data)], 'Course ' + i + '.zip');
    let calls = 0;
    const start = performance.now();
    const batch = await parseCourseArchives(Array.from({length:75}, (_,i) => file(a,i)), undefined, async () => { calls++; return 'one'; }, 'first');
    const elapsed = performance.now() - start;
    const paths = batch.sections.flatMap(section => section.lessons.flatMap(lesson => lesson.files.map(f => f.path)));
    if (new Set(paths).size !== 150) throw new Error('Duplicate output paths');
    const prompts = calls;
    const content = await (await batch.discoveredFiles[1].getData()).text();
    await parseCourseArchives([file(a,76),file(b,77),file(a,78)], undefined, async () => { calls++; return 'two'; }, 'first');
    let retries = 0;
    await parseCourseArchives([file(a,79)], undefined, async () => ++retries === 1 ? 'bad' : 'one', 'other');
    return {prompts, calls, retries, elapsed, content, files: batch.discoveredFiles.length};
  }, [await make('one'), await make('two')]);
  console.log(results);
  assert.equal(results.prompts, 1);
  assert.equal(results.calls, 2);
  assert.equal(results.retries, 2);
  assert.equal(results.content, 'world');
  assert.equal(results.files, 150);
} finally {
  await browser.close();
  await server.close();
}
