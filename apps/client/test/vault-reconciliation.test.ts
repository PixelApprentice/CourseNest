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

describe('Vault Reconciliation & Shared Poller Consolidation (Task 1)', () => {
  let tempDir: string;
  let courseStore: any;

  before(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'coursenest-store-test-'));

    // Minimal global browser shim for courseStore
    const localMock = createMockStorage();
    const listeners = new Map<string, Set<Function>>();
    const mockWindow: any = {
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
      __listeners: listeners,
    };

    (globalThis as any).localStorage = localMock;
    (globalThis as any).window = mockWindow;
    (globalThis as any).Event = class MockEvent {
      type: string;
      constructor(type: string) {
        this.type = type;
      }
    };

    // Stub react since courseStore only imports hooks for useVaultCourses
    const reactStubPath = join(tempDir, 'react.mjs');
    writeFileSync(
      reactStubPath,
      'export function useState(init) { return [typeof init === "function" ? init() : init, () => {}]; }\nexport function useEffect() {}\n',
    );

    const outFile = join(tempDir, 'courseStore.mjs');
    await esbuild.build({
      entryPoints: [resolve('apps/client/src/lib/courseStore.ts')],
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

    courseStore = await import(pathToFileURL(outFile).href);
  });

  after(() => {
    rmSync(tempDir, { recursive: true, force: true });
    delete (globalThis as any).window;
    delete (globalThis as any).localStorage;
    delete (globalThis as any).Event;
  });

  beforeEach(() => {
    (globalThis as any).localStorage.clear();
  });

  it('does NOT call scanDirectoryForCourses(undefined) during background reconciliation without explicitMountPath', async () => {
    let reconcileCalls = 0;
    let scanCalls = 0;
    let checkAccessCalls = 0;

    (globalThis as any).window.electron = {
      storage: {
        getPersistentCourses: async () => [],
        savePersistentCourses: async () => {},
        reconcileAllVolumes: async () => {
          reconcileCalls++;
          return [
            {
              id: 'ext-course-1',
              title: 'External Course 1',
              description: '',
              language: 'en',
              instructorName: 'Prof',
              subject: 'CS',
              tags: [],
              estimatedDurationMinutes: 60,
              learningObjectives: [],
              version: '1.0.0',
              contentFingerprint: 'fp-1',
              sections: [],
              addedAt: '2026-01-01T00:00:00.000Z',
              storageTier: 'external',
              isExternalMissing: false,
              storageStatus: 'Available',
            },
          ];
        },
        scanDirectoryForCourses: async () => {
          scanCalls++;
          return [];
        },
        checkCoursePathAccess: async () => {
          checkAccessCalls++;
          return { isAccessible: true, status: 'Available' };
        },
      },
    };

    const result = await courseStore.reconcileVaultStorage();
    assert.equal(reconcileCalls, 1, 'should call reconcileAllVolumes once');
    assert.equal(scanCalls, 0, 'should NOT call scanDirectoryForCourses when explicitMountPath is omitted');
    assert.equal(checkAccessCalls, 0, 'should NOT re-check courses already resolved by reconcileAllVolumes');
    assert.equal(result.length, 1);
    assert.equal(result[0].storageStatus, 'Available');
  });

  it('calls scanDirectoryForCourses(mountPath) when an explicitMountPath is provided', async () => {
    let scannedWith: string | undefined;
    (globalThis as any).window.electron = {
      storage: {
        getPersistentCourses: async () => [],
        savePersistentCourses: async () => {},
        reconcileAllVolumes: async () => [],
        scanDirectoryForCourses: async (p?: string) => {
          scannedWith = p;
          return [];
        },
        checkCoursePathAccess: async () => ({ isAccessible: true, status: 'Available' }),
      },
    };

    await courseStore.reconcileVaultStorage('/media/usb-1');
    assert.equal(scannedWith, '/media/usb-1');
  });

  it('coalesces concurrent runSharedReconciliation() calls onto a single in-flight run', async () => {
    let reconcileCalls = 0;
    (globalThis as any).window.electron = {
      storage: {
        getPersistentCourses: async () => [],
        savePersistentCourses: async () => {},
        reconcileAllVolumes: async () => {
          reconcileCalls++;
          await new Promise((r) => setTimeout(r, 30));
          return [];
        },
        scanDirectoryForCourses: async () => [],
      },
    };

    await Promise.all([
      courseStore.runSharedReconciliation(),
      courseStore.runSharedReconciliation(),
      courseStore.runSharedReconciliation(),
    ]);

    assert.equal(reconcileCalls, 1, '3 concurrent callers should share 1 reconciliation run');
  });

  it('does NOT emit coursenest_vault_updated or rewrite storage when steady-state reconciliation has no diff', async () => {
    const sampleCourse = {
      id: 'ext-steady-1',
      title: 'Steady Course',
      description: '',
      language: 'en',
      instructorName: 'Prof',
      subject: 'CS',
      tags: [],
      estimatedDurationMinutes: 60,
      learningObjectives: [],
      version: '1.0.0',
      contentFingerprint: 'fp-steady',
      sections: [
        {
          id: 's1',
          title: 'Sec 1',
          position: 1,
          estimatedDurationMinutes: 30,
          lessons: [
            {
              id: 'l1',
              sectionId: 's1',
              title: 'Les 1',
              position: 1,
              estimatedDurationMinutes: 30,
              completionPolicy: 'all_blocks_completed',
              isRequired: true,
              blocks: [
                { id: 'b1', type: 'video', position: 1, fileSizeBytes: 5 * 1024 * 1024 },
              ],
            },
          ],
        },
      ],
      addedAt: '2026-01-01T00:00:00.000Z',
      storageTier: 'external',
      isExternalMissing: false,
      storageStatus: 'Available',
    };

    let diskSaveCount = 0;
    let vaultEventCount = 0;
    let currentMissing = false;
    let currentStatus: 'Available' | 'Drive disconnected' = 'Available';

    const onVaultUpdated = () => {
      vaultEventCount++;
    };
    (globalThis as any).window.addEventListener('coursenest_vault_updated', onVaultUpdated);

    (globalThis as any).window.electron = {
      storage: {
        getPersistentCourses: async () => [],
        savePersistentCourses: async () => {
          diskSaveCount++;
        },
        reconcileAllVolumes: async () => [
          {
            ...sampleCourse,
            isExternalMissing: currentMissing,
            storageStatus: currentStatus,
          },
        ],
        scanDirectoryForCourses: async () => [],
      },
    };

    try {
      // First pass: adds course and emits update
      await courseStore.reconcileVaultStorage();
      assert.equal(diskSaveCount, 1);
      assert.equal(vaultEventCount, 1);

      // Second pass: identical state -> zero writes, zero events
      await courseStore.reconcileVaultStorage();
      assert.equal(diskSaveCount, 1, 'steady poll should not rewrite persistent storage');
      assert.equal(vaultEventCount, 1, 'steady poll should not re-emit coursenest_vault_updated');

      // Third pass: drive disconnects -> runtime status changes and event fires without needing disk catalog rewrite
      currentMissing = true;
      currentStatus = 'Drive disconnected';
      await courseStore.reconcileVaultStorage();
      assert.equal(vaultEventCount, 2, 'status change should notify listeners');
      const coursesAfterDisconnect = courseStore.getVaultCourses();
      assert.equal(coursesAfterDisconnect[0].storageStatus, 'Drive disconnected');
      assert.equal(coursesAfterDisconnect[0].isExternalMissing, true);
    } finally {
      (globalThis as any).window.removeEventListener('coursenest_vault_updated', onVaultUpdated);
    }
  });

  it('refreshes external lessons without overwriting a local course title', async () => {
    const course = { id: 'drive-sync', title: 'My title', storageTier: 'external',
      sections: [{id: 'old', lessons: []}] };
    (globalThis as any).window.electron = {storage: {
      getPersistentCourses: async () => [],
      savePersistentCourses: async () => {},
      reconcileAllVolumes: async () => [{ ...course, title: 'Drive title',
        sections: [{id: 'new', lessons: []}], externalMountPath: '/media/new' }],
    }};
    courseStore.saveVaultCourses([course]);
    const result = await courseStore.reconcileVaultStorage();
    const updated = result.find((item: any) => item.id === course.id);
    assert.equal(updated.title, 'My title');
    assert.equal(updated.sections[0].id, 'new');
    assert.equal(updated.externalMountPath, '/media/new');
  });

  it('does not convert internal records returned by the native catalog into drive courses', async () => {
    const local = { id: 'internal-only', storageTier: 'internal', sections: [] };
    (globalThis as any).window.electron = {storage: {
      getPersistentCourses: async () => [local],
      savePersistentCourses: async () => {},
      reconcileAllVolumes: async () => [local],
    }};
    const result = await courseStore.reconcileVaultStorage();
    assert.equal(result.find((item: any) => item.id === local.id).storageTier, 'internal');
  });

  it('computes real vault storage analytics instead of hardcoded 142 MB', () => {
    const emptyAnalytics = courseStore.getVaultAnalytics();
    assert.equal(emptyAnalytics.storageSizeBytes, 0);
    assert.equal(emptyAnalytics.estimatedStorageMB, 0);

    courseStore.saveVaultCourses([
      {
        id: 'analytics-c1',
        title: 'Analytics Course',
        description: '',
        language: 'en',
        instructorName: 'Prof',
        subject: 'Math',
        tags: [],
        estimatedDurationMinutes: 45,
        learningObjectives: [],
        version: '1.0.0',
        contentFingerprint: 'fp-a1',
        addedAt: '2026-01-01T00:00:00.000Z',
        sections: [
          {
            id: 's1',
            title: 'Sec 1',
            position: 1,
            estimatedDurationMinutes: 45,
            lessons: [
              {
                id: 'l1',
                sectionId: 's1',
                title: 'Les 1',
                position: 1,
                estimatedDurationMinutes: 45,
                completionPolicy: 'all_blocks_completed',
                isRequired: true,
                blocks: [
                  { id: 'b1', type: 'video', position: 1, fileSizeBytes: 10 * 1024 * 1024 },
                  { id: 'b2', type: 'document', position: 2, fileSizeBytes: 2.5 * 1024 * 1024 },
                ],
              },
            ],
          },
        ],
      },
    ]);

    const populated = courseStore.getVaultAnalytics();
    assert.equal(populated.storageSizeBytes, 12.5 * 1024 * 1024);
    assert.equal(populated.estimatedStorageMB, 12.5);
  });
});
