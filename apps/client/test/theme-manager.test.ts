import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const esbuild = require(require.resolve('esbuild', { paths: [process.cwd(), resolve('apps/client')] }));

function createMockStorage() {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, val: string) {
      store.set(key, String(val));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
  };
}

describe('Two-Axis Theme Polarity (Task 4)', () => {
  let tempDir: string;
  let themeManager: any;
  let classSet: Set<string>;
  let attributes: Map<string, string>;
  let metaSchemeContent: string;

  before(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'coursenest-theme-test-'));
    classSet = new Set<string>();
    attributes = new Map<string, string>();
    metaSchemeContent = 'dark';

    const localMock = createMockStorage();
    const sessionMock = createMockStorage();
    const listeners = new Map<string, Set<Function>>();

    (globalThis as any).localStorage = localMock;
    (globalThis as any).sessionStorage = sessionMock;
    (globalThis as any).window = {
      addEventListener(type: string, fn: Function) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      },
      removeEventListener(type: string, fn: Function) {
        listeners.get(type)?.delete(fn);
      },
      dispatchEvent(evt: { type: string }) {
        for (const fn of listeners.get(evt.type) ?? []) fn(evt);
        return true;
      },
    };
    (globalThis as any).CustomEvent = class MockCustomEvent {
      type: string;
      detail: any;
      constructor(type: string, init?: { detail?: any }) {
        this.type = type;
        this.detail = init?.detail;
      }
    };
    (globalThis as any).document = {
      cookie: '',
      documentElement: {
        setAttribute(name: string, val: string) {
          attributes.set(name, val);
        },
        getAttribute(name: string) {
          return attributes.get(name) ?? null;
        },
        classList: {
          add(cls: string) {
            classSet.add(cls);
          },
          remove(cls: string) {
            classSet.delete(cls);
          },
          contains(cls: string) {
            return classSet.has(cls);
          },
        },
      },
      querySelector(selector: string) {
        if (selector === 'meta[name="color-scheme"]') {
          return {
            setAttribute(_name: string, val: string) {
              metaSchemeContent = val;
            },
            getAttribute() {
              return metaSchemeContent;
            },
          };
        }
        return null;
      },
    };

    const reactStubPath = join(tempDir, 'react.mjs');
    writeFileSync(
      reactStubPath,
      'export function useState(init) { return [typeof init === "function" ? init() : init, () => {}]; }\nexport function useEffect() {}\n',
    );

    const outFile = join(tempDir, 'themeManager.mjs');
    await esbuild.build({
      entryPoints: [resolve('apps/client/src/lib/themeManager.ts')],
      bundle: true,
      format: 'esm',
      platform: 'neutral',
      outfile: outFile,
      plugins: [
        {
          name: 'stub-react',
          setup(build: any) {
            build.onResolve({ filter: /^react$/ }, () => ({ path: reactStubPath }));
          },
        },
      ],
    });

    themeManager = await import(pathToFileURL(outFile).href);
  });

  after(() => {
    rmSync(tempDir, { recursive: true, force: true });
    delete (globalThis as any).window;
    delete (globalThis as any).document;
    delete (globalThis as any).localStorage;
    delete (globalThis as any).sessionStorage;
    delete (globalThis as any).CustomEvent;
  });

  beforeEach(() => {
    (globalThis as any).localStorage.clear();
    (globalThis as any).sessionStorage.clear();
    (globalThis as any).document.cookie = '';
    classSet.clear();
    attributes.clear();
    metaSchemeContent = 'dark';
  });

  it('preserves data-theme when toggling dark mode on light themes (halal, sakura, manga, toybox, ghibli, paper)', () => {
    for (const id of ['halal', 'sakura', 'toybox', 'manga', 'ghibli', 'paper']) {
      themeManager.applyTheme(id, 'light');
      assert.equal(attributes.get('data-theme'), id);
      assert.equal(classSet.has('dark'), false);
      assert.equal(metaSchemeContent, 'light');

      const nextMode = themeManager.toggleColorMode();
      assert.equal(nextMode, 'dark');
      assert.equal(attributes.get('data-theme'), id, `${id} should keep its data-theme in dark mode`);
      assert.equal(classSet.has('dark'), true, `${id} should apply .dark class`);
      assert.equal(metaSchemeContent, 'dark');
    }
  });

  it('preserves data-theme when toggling light mode on studio dark themes (obsidian, cyberpunk, oled)', () => {
    for (const id of ['obsidian', 'cyberpunk', 'oled']) {
      themeManager.applyTheme(id, 'dark');
      assert.equal(attributes.get('data-theme'), id);
      assert.equal(classSet.has('dark'), true);

      const nextMode = themeManager.toggleColorMode();
      assert.equal(nextMode, 'light');
      assert.equal(attributes.get('data-theme'), id, `${id} should keep its data-theme in light mode`);
      assert.equal(classSet.has('dark'), false);
      assert.equal(metaSchemeContent, 'light');
    }
  });

  it('keeps the selected colorMode when switching between themes', () => {
    themeManager.applyTheme('halal', 'dark');
    assert.equal(themeManager.getCurrentColorMode(), 'dark');

    themeManager.applyTheme('sakura');
    assert.equal(attributes.get('data-theme'), 'sakura');
    assert.equal(classSet.has('dark'), true);
    assert.equal(themeManager.getCurrentColorMode(), 'dark');
  });

  it('provides distinct lightPalette and darkPalette for all 9 themes', () => {
    for (const theme of themeManager.THEMES) {
      const light = themeManager.getThemePalette(theme, 'light');
      const dark = themeManager.getThemePalette(theme, 'dark');
      assert.ok(light.bg && light.surface && light.text, `${theme.id} missing lightPalette`);
      assert.ok(dark.bg && dark.surface && dark.text, `${theme.id} missing darkPalette`);
      assert.notEqual(light.bg, dark.bg, `${theme.id} light & dark backgrounds should differ`);
    }
  });
});
