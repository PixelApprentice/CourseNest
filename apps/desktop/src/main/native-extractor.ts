import { spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { mkdir, readdir, rm } from 'fs/promises';
import { join } from 'path';

export interface ExtractorCandidate {
  cmd: string;
  args: string[];
}

export interface BuildCandidatesParams {
  platform?: NodeJS.Platform;
  archivePath: string;
  targetDir: string;
  password?: string;
  resourcesPath?: string;
}

export type CommandRunner = (
  cmd: string,
  args: string[],
) => { status: number | null; error?: Error };

function defaultRunner(cmd: string, args: string[]): { status: number | null; error?: Error } {
  const res = spawnSync(cmd, args, { encoding: 'utf-8', timeout: 120000 });
  return { status: res.status, error: res.error };
}

/**
 * Builds ordered native extractor candidates for the current OS.
 * On Windows, includes built-in `tar.exe`, optional bundled `7za.exe`/`7z.exe`
 * in Electron resources, and standard 7-Zip installation paths.
 */
export function buildNativeExtractorCandidates(params: BuildCandidatesParams): ExtractorCandidate[] {
  const platform = params.platform ?? process.platform;
  const { archivePath, targetDir, password, resourcesPath } = params;
  const candidates: ExtractorCandidate[] = [];

  const bsdtarArgs = ['-xf', archivePath, '-C', targetDir];
  if (password) {
    bsdtarArgs.push('--passphrase', password);
  }

  const sevenZipArgs = ['x', archivePath, `-o${targetDir}`, '-y'];
  if (password) {
    sevenZipArgs.push(`-p${password}`);
  }

  const unzipArgs = ['-q', '-o'];
  if (password) {
    unzipArgs.push('-P', password);
  }
  unzipArgs.push(archivePath, '-d', targetDir);

  if (platform === 'win32') {
    // Windows 10/11 ships bsdtar as `tar.exe`
    candidates.push({ cmd: 'tar.exe', args: bsdtarArgs });
    candidates.push({ cmd: 'bsdtar', args: bsdtarArgs });

    if (resourcesPath) {
      for (const rel of [join('bin', '7za.exe'), join('bin', '7z.exe'), '7za.exe', '7z.exe']) {
        const bundled = join(resourcesPath, rel);
        if (existsSync(bundled)) {
          candidates.push({ cmd: bundled, args: sevenZipArgs });
        }
      }
    }

    for (const cmd of ['7z', '7za', '7zr']) {
      candidates.push({ cmd, args: sevenZipArgs });
    }

    for (const win7z of [
      'C:\\Program Files\\7-Zip\\7z.exe',
      'C:\\Program Files (x86)\\7-Zip\\7z.exe',
    ]) {
      if (existsSync(win7z)) {
        candidates.push({ cmd: win7z, args: sevenZipArgs });
      }
    }

    candidates.push({ cmd: 'unzip', args: unzipArgs });
  } else {
    candidates.push({ cmd: 'bsdtar', args: bsdtarArgs });
    candidates.push({ cmd: 'unzip', args: unzipArgs });
    for (const cmd of ['7z', '7za', '7zr']) {
      candidates.push({ cmd, args: sevenZipArgs });
    }
  }

  return candidates;
}

export interface NativeExtractionResult {
  success: boolean;
  extractedFiles: string[];
  durationMs?: number;
  extractorUsed?: string;
  error?: string;
}

/**
 * Extracts an archive directly to disk via native streaming extractors.
 * If all extractors fail on a newly created staging directory, removes the
 * directory recursively (including partial files) to prevent orphaned artifacts.
 */
export async function extractArchiveWithNativeTools(
  params: {
    resolvedArchive: string;
    resolvedTarget: string;
    password?: string;
    platform?: NodeJS.Platform;
    resourcesPath?: string;
  },
  runner: CommandRunner = defaultRunner,
): Promise<NativeExtractionResult> {
  const { resolvedArchive, resolvedTarget, password, platform, resourcesPath } = params;
  const startTime = Date.now();
  const targetExistedBefore = existsSync(resolvedTarget);

  await mkdir(resolvedTarget, { recursive: true });

  const candidates = buildNativeExtractorCandidates({
    platform,
    archivePath: resolvedArchive,
    targetDir: resolvedTarget,
    password,
    resourcesPath,
  });

  for (const candidate of candidates) {
    try {
      const res = runner(candidate.cmd, candidate.args);
      if (res.status === 0) {
        const files = await readdir(resolvedTarget, { recursive: true });
        return {
          success: true,
          extractedFiles: files.map((f) => f.toString()),
          durationMs: Date.now() - startTime,
          extractorUsed: candidate.cmd,
        };
      }
    } catch {}
  }

  // Clean up newly created staging directory even if partial files were written before failure
  try {
    if (existsSync(resolvedTarget)) {
      if (!targetExistedBefore) {
        await rm(resolvedTarget, { recursive: true, force: true });
      } else {
        const remaining = await readdir(resolvedTarget);
        if (remaining.length === 0) {
          await rm(resolvedTarget, { recursive: true, force: true });
        }
      }
    }
  } catch {}

  return {
    success: false,
    extractedFiles: [],
    error: 'No native extractor available or archive password incorrect',
  };
}
