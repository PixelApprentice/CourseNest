import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildNativeExtractorCandidates,
  extractArchiveWithNativeTools,
} from '../src/main/native-extractor.ts';

describe('Windows & POSIX Native Archive Extraction (Task 8)', () => {
  let tempRoot: string;

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'coursenest-extract-test-'));
  });

  afterEach(() => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('includes tar.exe and bundled 7za.exe candidates on win32', () => {
    const resDir = join(tempRoot, 'resources');
    mkdirSync(join(resDir, 'bin'), { recursive: true });
    const bundled7za = join(resDir, 'bin', '7za.exe');
    writeFileSync(bundled7za, 'stub');

    const candidates = buildNativeExtractorCandidates({
      platform: 'win32',
      archivePath: 'C:\\temp\\course.7z',
      targetDir: 'C:\\vault\\course-1',
      password: 'secret',
      resourcesPath: resDir,
    });

    assert.equal(candidates[0]?.cmd, 'tar.exe');
    assert.ok(candidates.some((c) => c.cmd === bundled7za));
    assert.ok(candidates.some((c) => c.cmd === '7z'));
  });

  it('prefers bsdtar -> unzip -> 7z on linux', () => {
    const candidates = buildNativeExtractorCandidates({
      platform: 'linux',
      archivePath: '/tmp/course.zip',
      targetDir: '/tmp/out',
      password: 'pw',
    });

    assert.deepEqual(
      candidates.slice(0, 3).map((c) => c.cmd),
      ['bsdtar', 'unzip', '7z'],
    );
  });

  it('cleans up partial files in newly created staging directory when all extractors fail', async () => {
    const stagingDir = join(tempRoot, 'new-staging-dir');

    const result = await extractArchiveWithNativeTools(
      {
        resolvedArchive: join(tempRoot, 'bad.7z'),
        resolvedTarget: stagingDir,
        password: 'wrong',
        platform: 'win32',
      },
      () => {
        // Simulate partial extraction before failing (e.g., wrong password mid-archive)
        writeFileSync(join(stagingDir, 'partial-corrupt.bin'), 'half-written');
        return { status: 2 };
      },
    );

    assert.equal(result.success, false);
    assert.equal(existsSync(stagingDir), false, 'newly created staging dir with partial files should be removed');
  });

  it('preserves pre-existing targetDir contents if targetDir existed before extraction', async () => {
    const existingDir = join(tempRoot, 'existing-dir');
    mkdirSync(existingDir, { recursive: true });
    writeFileSync(join(existingDir, 'keep-me.txt'), 'safe');

    const result = await extractArchiveWithNativeTools(
      {
        resolvedArchive: join(tempRoot, 'bad.7z'),
        resolvedTarget: existingDir,
        platform: 'linux',
      },
      () => ({ status: 1 }),
    );

    assert.equal(result.success, false);
    assert.equal(existsSync(join(existingDir, 'keep-me.txt')), true);
  });
});
