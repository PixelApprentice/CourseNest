import { existsSync, constants } from 'fs';
import { access, readdir, realpath } from 'fs/promises';
import { basename, join, resolve } from 'path';

export function resolveCourseStorageDir(baseDir: string, courseId: string): string {
  const normBase = resolve(baseDir);
  const baseName = basename(normBase).toLowerCase();
  // If user selected an existing course directory or CourseNest directly, avoid nested CourseNest/CourseNest
  if (baseName === 'coursenest' || baseName === 'coursenest_courses') {
    return join(normBase, courseId);
  }
  if (existsSync(join(normBase, 'CourseNest'))) {
    return join(normBase, 'CourseNest', courseId);
  }
  if (existsSync(join(normBase, 'CourseNest_courses'))) {
    return join(normBase, 'CourseNest_courses', courseId);
  }
  return join(normBase, 'CourseNest', courseId);
}

export interface ExternalMountInfo {
  path: string;
  label: string;
  isMounted: boolean;
  hasCourses: boolean;
  courseCount: number;
}

const COURSE_ROOT_FOLDER_NAMES = [
  'CourseNest',
  'coursenest',
  'CourseNest_courses',
  'coursenest_courses',
];

/**
 * Counts course subdirectories inside known CourseNest root folders on a mount point,
 * deduplicating folders by canonical realpath so case-insensitive filesystems (Windows/macOS)
 * never double-count `CourseNest` and `coursenest`.
 */
export async function inspectMountCourseFolders(
  mountPath: string,
): Promise<{ hasCourses: boolean; courseCount: number }> {
  let hasCourses = false;
  let courseCount = 0;
  const seenCourseDirs = new Set<string>();
  const seenRootDirs = new Set<string>();

  for (const folderName of COURSE_ROOT_FOLDER_NAMES) {
    const folder = join(mountPath, folderName);
    if (!existsSync(folder)) continue;

    let canonicalRoot = folder;
    try {
      canonicalRoot = await realpath(folder);
    } catch {}
    if (seenRootDirs.has(canonicalRoot)) continue;
    seenRootDirs.add(canonicalRoot);

    hasCourses = true;
    try {
      const entries = await readdir(folder, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory() && !entry.name.startsWith('.')) {
          const courseKey = `${canonicalRoot}/${entry.name}`;
          if (!seenCourseDirs.has(courseKey)) {
            seenCourseDirs.add(courseKey);
            courseCount++;
          }
        }
      }
    } catch {}
  }

  return { hasCourses, courseCount };
}

export interface DiscoverExternalMountsOptions {
  platform?: NodeJS.Platform;
  rootsToProbe?: string[];
  winDriveRoots?: string[];
  configuredExternalMountPath?: string | null;
}

export function getDefaultMountProbeRoots(platform: NodeJS.Platform): string[] {
  const roots: string[] = [];
  if (platform === 'linux') {
    const user = process.env.USER || process.env.LOGNAME || '';
    roots.push('/media', '/run/media');
    if (user) {
      roots.push(`/media/${user}`, `/run/media/${user}`);
    }
    roots.push('/mnt');
  } else if (platform === 'darwin') {
    roots.push('/Volumes');
  } else if (platform === 'win32') {
    for (let code = 68; code <= 90; code++) {
      roots.push(`${String.fromCharCode(code)}:\\`);
    }
  }
  return roots;
}

/**
 * Discovers external mount points across Linux, macOS, and Windows.
 * On Windows, inspects drive roots (D:\..Z:\) directly rather than treating
 * arbitrary top-level directories inside a drive as mount points.
 */
export async function discoverExternalMounts(
  options: DiscoverExternalMountsOptions = {},
): Promise<ExternalMountInfo[]> {
  const platform = options.platform ?? process.platform;
  const mounts: ExternalMountInfo[] = [];
  const checkedPaths = new Set<string>();

  if (platform === 'win32') {
    const driveRoots = options.winDriveRoots ?? getDefaultMountProbeRoots('win32');
    for (const driveRoot of driveRoots) {
      if (checkedPaths.has(driveRoot)) continue;
      checkedPaths.add(driveRoot);
      try {
        if (!existsSync(driveRoot)) continue;
        await access(driveRoot, constants.R_OK);
        const { hasCourses, courseCount } = await inspectMountCourseFolders(driveRoot);
        const driveLetter = driveRoot.replace(/[:\\/]+$/, '') || driveRoot;
        mounts.push({
          path: driveRoot,
          label: `Drive (${driveLetter}:)`,
          isMounted: true,
          hasCourses,
          courseCount,
        });
      } catch {}
    }
  } else {
    const rootsToProbe = options.rootsToProbe ?? getDefaultMountProbeRoots(platform);
    for (const root of rootsToProbe) {
      try {
        if (!existsSync(root)) continue;
        const entries = await readdir(root, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          const mountPath = join(root, entry.name);
          if (checkedPaths.has(mountPath)) continue;
          checkedPaths.add(mountPath);

          try {
            await access(mountPath, constants.R_OK);
            const { hasCourses, courseCount } = await inspectMountCourseFolders(mountPath);
            mounts.push({
              path: mountPath,
              label: entry.name,
              isMounted: true,
              hasCourses,
              courseCount,
            });
          } catch {}
        }
      } catch {}
    }
  }

  const configured = options.configuredExternalMountPath;
  if (configured && !mounts.some((m) => m.path === configured)) {
    try {
      await access(configured, constants.R_OK);
      const { hasCourses, courseCount } = await inspectMountCourseFolders(configured);
      mounts.unshift({
        path: configured,
        label: configured.split(/[/\\]/).filter(Boolean).pop() || 'Configured External Mount',
        isMounted: true,
        hasCourses,
        courseCount,
      });
    } catch {}
  }

  return mounts;
}
