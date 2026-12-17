# CourseNest

CourseNest turns folders and ZIP archives into a course library. Organize lessons, watch lectures with subtitles, read documents, take notes, and track progress on your device.

[Download CourseNest](https://github.com/PixelApprentice/CourseNest/releases) · [View screenshots](docs/screenshots) · [Report an issue](https://github.com/PixelApprentice/CourseNest/issues) · [Contact the maintainer](mailto:Bonsenfuad@gmail.com)

## Choose a build

Open **Assets** on the release page. Choose a stable release for everyday use. Back up your library before trying a preview. Check the files listed on each release for platform availability.

| Platform | Download | How to use it |
| --- | --- | --- |
| Windows x64 | Setup or Portable EXE | Install with Setup or run Portable directly. Portable still stores library data in your user profile. |
| Linux x64 | AppImage or DEB | Make the AppImage executable or install the Debian package. |
| macOS Apple Silicon | DMG or Mac ZIP | Open the disk image or extract the app. Preview builds are unsigned and may be blocked by macOS. |
| Android | Debug APK | For test devices only. A different signing key can prevent an in-place update. Back up data before uninstalling. |
| Browser | CourseNest-Web.zip | Extract into a folder and run `python3 -m http.server 8080 --bind 127.0.0.1` there. Open http://127.0.0.1:8080 and keep using that address for the same library. |

Preview desktop builds are unsigned. Compare the download's SHA-256 digest with the release checksums before installing. GitHub's automatic source archives contain code.

## Import a course

1. Open Import and select the folders or ZIPs belonging to one course. Review the proposed sections and lesson order.
2. For locked ZIPs, enter the password once. CourseNest tries it on subsequent archives in the batch. A different password may prompt again. Desktop users can opt into saving a password for the course when OS encryption is available.
3. Save to the library. On desktop, reconnect a registered external drive to refresh its course manifests. Keep course IDs and lesson IDs stable so saved progress stays associated with the same material. A disconnected course can remain listed while its files are unavailable.

Manga is the default on new installations. Theme Studio lets you change the theme and light or dark mode independently. Existing theme choices are retained.

Local lessons work offline once stored. Online embeds, remote fonts, and external services may require a connection. Browser storage belongs to the current origin and profile. Clearing it can erase your library. Android currently uses app-private storage. External-drive support is a desktop feature.

## Develop and test

Use Node.js 22.18 or newer and pnpm 10.34.5. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm build:packages
pnpm dev
```

Use `pnpm dev:desktop` for Electron. Run `pnpm typecheck`, `pnpm test`, and the [platform checks](docs/testing.md) before submitting a change.

| Directory | Purpose |
| --- | --- |
| [apps/client](apps/client) | Shared React interface and course importer |
| [apps/desktop](apps/desktop) | Electron, SQLite and external-drive access |
| [apps/android](apps/android) | Capacitor shell and Android setup |
| [apps/server](apps/server) | Optional FastAPI service |
| [packages](packages) | Shared models, validation, storage adapters and [MCP server](docs/mcp.md) |
| [docs](docs) | Screenshots, [test matrix](docs/testing.md) and [roadmap](docs/roadmap.md) |

See [native build notes](NATIVE_BUILD_SETUP.md), [package workflow](.github/workflows/downloads.yml) and [contributing](CONTRIBUTING.md). Generated desktop bundles and platform installers stay outside source control.

## Credits and contact

CourseNest contributors built the course organizer, local library, study workflows, player controls and themes. These projects make that work possible.

| Area | Tools and projects |
| --- | --- |
| Interface | React, React Router, TypeScript, Vite, Tailwind CSS, Tabler Icons and open-source typefaces |
| Desktop and mobile | Electron, Electron Builder, Capacitor, SQLite and better-sqlite3 |
| Archives | [zip.js](https://gildas-lormeau.github.io/zip.js/), [JSZip](https://stuk.github.io/jszip/), [7z-wasm](https://github.com/jinfeihan57/7z-wasm) and node-unrar-js |
| Playback | Browser media and Web Audio APIs, with controls inspired by VideoLAN's VLC |
| Services and testing | FastAPI, SQLAlchemy, Pydantic, Zod, Playwright, Node.js and GitHub Actions |

See **Settings → Open Source Credits** in CourseNest. Third-party components retain their own licenses. CourseNest is distributed under the [Apache License 2.0](LICENSE).

Questions, feedback or attribution corrections are welcome at [Bonsenfuad@gmail.com](mailto:Bonsenfuad@gmail.com).
