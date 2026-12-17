# CourseNest Android Application

Capacitor-based Android mobile application for tablets and phones, powered by the shared React client (`@coursenest/client`).

## Setup and Development

1. **Build shared client**:
   ```bash
   pnpm --filter @coursenest/client build
   ```

2. **Create or sync the Android project**. On a fresh checkout, run `pnpm --dir apps/android exec cap add android` once with JDK 21 and Android SDK 35 installed. For later updates run
   ```bash
   pnpm --filter @coursenest/android cap:sync
   ```

3. **Open in Android Studio**:
   ```bash
   pnpm --filter @coursenest/android cap:open
   ```

## Architecture

- Uses `@capacitor/filesystem` for app-private local storage (`Directory.Data`) via `platformStorage` in `@coursenest/client`
- Uses `@capacitor/network` for offline detection and offline-first mode
- Interacts with `@capacitor/preferences` for lightweight metadata storage
- Shares all TypeScript domain models, schemas, and UI components with the desktop app
- **External SD / USB-OTG note:** Android scoped storage requires Storage Access Framework (`content://` tree URIs) via a native Capacitor plugin; current Android integration targets app-private internal storage first.

## Testing on a Physical Android Phone via USB (Recommended — No Heavy Emulator)

1. Enable **Developer Options** and **USB Debugging** on your Android phone and plug it in via USB.
2. Verify the device is recognized:
   ```bash
   adb devices
   ```
3. Build the shared React client and sync assets into the Android project:
   ```bash
   pnpm --filter @coursenest/client build
   pnpm --filter @coursenest/android cap:sync
   ```
4. Deploy and run directly on your USB-connected phone:
   ```bash
   pnpm --filter @coursenest/android cap:run
   ```
   *(Or build a debug APK without opening Android Studio IDE: `cd apps/android/android && ./gradlew assembleDebug && adb install -r app/build/outputs/apk/debug/app-debug.apk`.)*
