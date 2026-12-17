import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const esbuild = require(require.resolve('esbuild', { paths: [process.cwd(), resolve('apps/client')] }));

describe('Platform Storage Facade (Electron / Capacitor Android / Web) (Task 9)', () => {
  let tempDir: string;
  let platformStorageModule: any;

  before(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'coursenest-platform-test-'));
    const outFile = join(tempDir, 'platformStorage.mjs');
    await esbuild.build({
      entryPoints: [resolve('apps/client/src/lib/platformStorage.ts')],
      bundle: true,
      format: 'esm',
      platform: 'neutral',
      outfile: outFile,
    });
    platformStorageModule = await import(pathToFileURL(outFile).href);
  });

  after(() => {
    rmSync(tempDir, { recursive: true, force: true });
    delete (globalThis as any).window;
  });

  beforeEach(() => {
    (globalThis as any).window = {};
  });

  it('dispatches to Electron storage when window.electron is present', async () => {
    const savedPayloads: any[] = [];
    (globalThis as any).window.electron = {
      storage: {
        getPersistentCourses: async () => [{ id: 'elec-1', title: 'Electron Course' }],
        savePersistentCourses: async (courses: any[]) => {
          savedPayloads.push(courses);
        },
      },
    };

    const { platformStorage } = platformStorageModule;
    assert.equal(platformStorage.getPlatform(), 'electron');
    const loaded = await platformStorage.loadPersistentCourses();
    assert.equal(loaded[0].id, 'elec-1');

    await platformStorage.savePersistentCourses([{ id: 'elec-2' }]);
    assert.deepEqual(savedPayloads, [[{ id: 'elec-2' }]]);
  });

  it('dispatches to Capacitor Filesystem & Network plugins on Android', async () => {
    const files = new Map<string, string>();
    (globalThis as any).window.Capacitor = {
      Plugins: {
        Filesystem: {
          async writeFile({ path, data }: { path: string; data: string }) {
            files.set(path, data);
          },
          async readFile({ path }: { path: string }) {
            if (!files.has(path)) throw new Error('File does not exist');
            return { data: files.get(path)! };
          },
        },
        Network: {
          async getStatus() {
            return { connected: false };
          },
        },
      },
    };

    const { platformStorage } = platformStorageModule;
    assert.equal(platformStorage.getPlatform(), 'capacitor');
    assert.equal(await platformStorage.isOnline(), false);

    assert.deepEqual(await platformStorage.loadPersistentCourses(), []);
    await platformStorage.savePersistentCourses([{ id: 'android-c1', title: 'Mobile Course' }]);

    const reloaded = await platformStorage.loadPersistentCourses();
    assert.equal(reloaded.length, 1);
    assert.equal(reloaded[0].id, 'android-c1');
  });

  it('falls back safely in web browser mode without Capacitor or Electron', async () => {
    const { platformStorage } = platformStorageModule;
    assert.equal(platformStorage.getPlatform(), 'web');
    assert.deepEqual(await platformStorage.loadPersistentCourses(), []);
    await platformStorage.savePersistentCourses([{ id: 'web-1' }]);
  });
});
