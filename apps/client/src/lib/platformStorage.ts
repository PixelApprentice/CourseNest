import { detectPlatform, type Platform } from './platform';

const ANDROID_VAULT_FILE = 'coursenest_vault_courses.json';

interface CapacitorFilesystemPlugin {
  readFile(options: {
    path: string;
    directory?: string;
    encoding?: string;
  }): Promise<{ data: string | Blob }>;
  writeFile(options: {
    path: string;
    data: string;
    directory?: string;
    encoding?: string;
    recursive?: boolean;
  }): Promise<unknown>;
}

interface CapacitorNetworkPlugin {
  getStatus(): Promise<{ connected: boolean }>;
}

interface AndroidBridge {
  readFile?: (path: string) => Promise<string>;
  writeFile?: (path: string, data: string) => Promise<void>;
  isOnline?: () => Promise<boolean>;
}

function getElectronStorage(): any | null {
  if (typeof window === 'undefined') return null;
  const win = window as any;
  return (win.electron || win.__ELECTRON__)?.storage ?? null;
}

function getCapacitorPlugins(): {
  Filesystem?: CapacitorFilesystemPlugin;
  Network?: CapacitorNetworkPlugin;
  bridge?: AndroidBridge;
} {
  if (typeof window === 'undefined') return {};
  const win = window as any;
  return {
    Filesystem: win.Capacitor?.Plugins?.Filesystem,
    Network: win.Capacitor?.Plugins?.Network,
    bridge: win.__COURSENEST_ANDROID__,
  };
}

export interface PlatformStorageFacade {
  getPlatform(): Platform;
  loadPersistentCourses<T = any>(): Promise<T[]>;
  savePersistentCourses<T = any>(courses: T[]): Promise<void>;
  isOnline(): Promise<boolean>;
}

export const platformStorage: PlatformStorageFacade = {
  getPlatform(): Platform {
    return detectPlatform();
  },

  async loadPersistentCourses<T = any>(): Promise<T[]> {
    const platform = detectPlatform();

    if (platform === 'electron') {
      const storage = getElectronStorage();
      if (!storage?.getPersistentCourses) return [];
      try {
        const res = await storage.getPersistentCourses();
        return Array.isArray(res) ? res : [];
      } catch {
        return [];
      }
    }

    if (platform === 'capacitor') {
      const { Filesystem, bridge } = getCapacitorPlugins();
      try {
        let raw = '';
        if (bridge?.readFile) {
          raw = await bridge.readFile(ANDROID_VAULT_FILE);
        } else if (Filesystem?.readFile) {
          const result = await Filesystem.readFile({
            path: ANDROID_VAULT_FILE,
            directory: 'DATA',
            encoding: 'utf8',
          });
          raw = typeof result.data === 'string' ? result.data : '';
        }
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    return [];
  },

  async savePersistentCourses<T = any>(courses: T[]): Promise<void> {
    const platform = detectPlatform();

    if (platform === 'electron') {
      const storage = getElectronStorage();
      if (storage?.savePersistentCourses) {
        await storage.savePersistentCourses(courses);
      }
      return;
    }

    if (platform === 'capacitor') {
      const { Filesystem, bridge } = getCapacitorPlugins();
      const serialized = JSON.stringify(courses);
      if (bridge?.writeFile) {
        await bridge.writeFile(ANDROID_VAULT_FILE, serialized);
      } else if (Filesystem?.writeFile) {
        await Filesystem.writeFile({
          path: ANDROID_VAULT_FILE,
          data: serialized,
          directory: 'DATA',
          encoding: 'utf8',
          recursive: true,
        });
      }
    }
  },

  async isOnline(): Promise<boolean> {
    const platform = detectPlatform();
    if (platform === 'capacitor') {
      const { Network, bridge } = getCapacitorPlugins();
      try {
        if (bridge?.isOnline) return await bridge.isOnline();
        if (Network?.getStatus) {
          const status = await Network.getStatus();
          return Boolean(status.connected);
        }
      } catch {}
    }
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  },
};
