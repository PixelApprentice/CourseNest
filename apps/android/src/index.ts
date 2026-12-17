import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Device } from '@capacitor/device';
import { Network } from '@capacitor/network';
import { Preferences } from '@capacitor/preferences';

/**
 * Android platform adapter implementing client storage and native interaction.
 */
export class AndroidPlatformAdapter {
  readonly platform = 'capacitor' as const;

  /**
   * Check current network status for offline-first learning.
   */
  async isOnline(): Promise<boolean> {
    const status = await Network.getStatus();
    return status.connected;
  }

  /**
   * Subscribe to network changes.
   */
  async onNetworkChange(callback: (connected: boolean) => void): Promise<() => void> {
    const handle = await Network.addListener('networkStatusChange', (status) => {
      callback(status.connected);
    });
    return () => handle.remove();
  }

  /**
   * Read file content from app-private data directory.
   */
  async readFile(path: string): Promise<string> {
    const result = await Filesystem.readFile({
      path,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
    return typeof result.data === 'string' ? result.data : '';
  }

  /**
   * Write file to app-private data directory safely.
   */
  async writeFile(path: string, data: string): Promise<void> {
    await Filesystem.writeFile({
      path,
      data,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
      recursive: true,
    });
  }

  /**
   * Ensure directories exist.
   */
  async ensureDirectory(path: string): Promise<void> {
    try {
      await Filesystem.mkdir({
        path,
        directory: Directory.Data,
        recursive: true,
      });
    } catch {
      // Directory may already exist
    }
  }

  /**
   * Get device and platform info.
   */
  async getDeviceInfo() {
    const info = await Device.getInfo();
    return {
      model: info.model,
      platform: info.platform,
      osVersion: info.osVersion,
      manufacturer: info.manufacturer,
      isVirtual: info.isVirtual,
    };
  }

  /**
   * Key-value preferences for lightweight offline metadata.
   */
  async getPreference(key: string): Promise<string | null> {
    const { value } = await Preferences.get({ key });
    return value;
  }

  async setPreference(key: string, value: string): Promise<void> {
    await Preferences.set({ key, value });
  }

  async removePreference(key: string): Promise<void> {
    await Preferences.remove({ key });
  }

  /**
   * Persist and rehydrate course vault metadata in app-private storage (Directory.Data).
   * Note: External SD / USB-OTG courses on Android require Storage Access Framework (SAF)
   * `content://` tree URIs in a native Capacitor plugin rather than POSIX paths.
   */
  async loadVaultCourses<T = unknown>(): Promise<T[]> {
    try {
      const raw = await this.readFile('coursenest_vault_courses.json');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  async saveVaultCourses<T = unknown>(courses: T[]): Promise<void> {
    await this.writeFile('coursenest_vault_courses.json', JSON.stringify(courses));
  }
}

export const androidAdapter = new AndroidPlatformAdapter();

export function registerAndroidPlatformBridge(): void {
  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__COURSENEST_ANDROID__ = androidAdapter;
  }
}
