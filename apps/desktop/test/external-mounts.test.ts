import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  discoverExternalMounts,
  resolveCourseStorageDir,
  inspectMountCourseFolders,
} from '../src/main/external-mounts.ts';

describe('External Mount Discovery & CourseNest/ Probing (Task 3)', () => {
  let tempRoot: string;

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'coursenest-mounts-test-'));
  });

  afterEach(() => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('creates paths under CourseNest on a fresh drive', () => {
    const root = join(tempRoot, 'External HD');
    assert.equal(resolveCourseStorageDir(root, 'lesson'), join(root, 'CourseNest', 'lesson'));
  });

  it('keeps a legacy library and avoids nesting either library name', () => {
    const legacy = join(tempRoot, 'CourseNest_courses');
    mkdirSync(legacy);
    assert.equal(resolveCourseStorageDir(tempRoot, 'lesson'), join(legacy, 'lesson'));
    for (const name of ['CourseNest', 'CourseNest_courses']) {
      const root = join(tempRoot, name);
      assert.equal(resolveCourseStorageDir(root, 'lesson'), join(root, 'lesson'));
    }
  });

  it('detects courses under <Mount>/CourseNest/ alongside legacy CourseNest_courses/', async () => {
    const usbDrive = join(tempRoot, 'usb-ssd');
    mkdirSync(join(usbDrive, 'CourseNest', 'ml-101'), { recursive: true });
    mkdirSync(join(usbDrive, 'CourseNest', 'systems-202'), { recursive: true });
    mkdirSync(join(usbDrive, 'CourseNest_courses', 'legacy-303'), { recursive: true });

    const info = await inspectMountCourseFolders(usbDrive);
    assert.equal(info.hasCourses, true);
    assert.equal(info.courseCount, 3);
  });

  it('on POSIX probes mount points under rootsToProbe and ignores hidden course folders', async () => {
    const mediaRoot = join(tempRoot, 'media');
    const driveA = join(mediaRoot, 'MyBackupDrive');
    mkdirSync(join(driveA, 'CourseNest', 'course-alpha'), { recursive: true });
    mkdirSync(join(driveA, 'CourseNest', '.hidden-temp'), { recursive: true });

    const mounts = await discoverExternalMounts({
      platform: 'linux',
      rootsToProbe: [mediaRoot],
    });

    assert.equal(mounts.length, 1);
    assert.equal(mounts[0]?.path, driveA);
    assert.equal(mounts[0]?.label, 'MyBackupDrive');
    assert.equal(mounts[0]?.hasCourses, true);
    assert.equal(mounts[0]?.courseCount, 1);
  });

  it('on win32 treats drive roots directly as mounts instead of their subfolders', async () => {
    const fakeDriveD = join(tempRoot, 'DriveD');
    mkdirSync(join(fakeDriveD, 'CourseNest', 'win-course-1'), { recursive: true });
    mkdirSync(join(fakeDriveD, 'RandomDocuments'), { recursive: true });

    const mounts = await discoverExternalMounts({
      platform: 'win32',
      winDriveRoots: [fakeDriveD, join(tempRoot, 'MissingDriveZ')],
    });

    assert.equal(mounts.length, 1);
    assert.equal(mounts[0]?.path, fakeDriveD);
    assert.equal(mounts[0]?.hasCourses, true);
    assert.equal(mounts[0]?.courseCount, 1);
    assert.ok(!mounts.some((m) => m.path.endsWith('RandomDocuments')));
  });
});
