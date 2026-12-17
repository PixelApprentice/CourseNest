# Release testing

Record the tag, OS version, architecture, display scale, build filename, expected and observed results, and reproduction steps for each check. Use a disposable profile and a copy of a sample course. Keep passwords, private course material and personal data out of reports.

## Automated checks

Run from the repository root on a Unix shell after installing dependencies.

```sh
pnpm build:packages
pnpm typecheck
pnpm test
node --test apps/client/test/*.test.ts apps/desktop/test/*.test.ts
pnpm exec playwright install chromium
pnpm build:client
node scripts/test_theme_polarity.mjs
node apps/client/test/archive-browser.mjs
pnpm build:desktop
```

The browser test checks fresh Manga selection, viewport widths of 390, 900 and 1440 pixels, 75 encrypted ZIPs sharing one password, separate output paths, a different password and retry after a wrong password. The theme check covers nine themes in both modes. Synthetic ZIP timing excludes real disk writes.

## Manual platform matrix

These are outstanding checks. A completed build alone does not establish that these passed.

| Build | Checks before stable release |
| --- | --- |
| Windows Setup and Portable | Clean install, upgrade, drive letter change, paths with spaces and non-Latin text, SQLite persistence, uninstall with backup |
| Linux AppImage and DEB | Launch on clean distributions, desktop entry, permissions, locked keyring, USB remount, Wayland and X11 resize |
| macOS Apple Silicon | Gatekeeper, launch, Keychain prompt, external-volume permissions, full screen, sleep and wake |
| Android APK | Phone and tablet, portrait and landscape, back gesture, low storage, headphones, interruption by calls, restart offline |
| Web | Chromium, Firefox and Safari, keyboard access, storage quota errors, reload offline, download and restore backup |

## Shared acceptance checks

- [ ] Add and remove a lesson in a registered drive manifest. Reconnect under another mount point. Expect one card, updated lessons, preserved course title and progress for unchanged IDs. Repeat with two drives sharing a label, a missing folder and a malformed manifest. No unrelated course should move.
- [ ] Import mixed ZIPs, duplicate filenames, damaged files and a large video. Check password retry, cancel during inspection, disk-full errors, retry after failure and whether temporary data remains. Confirm no plaintext secrets in browser storage or logs.
- [ ] Resize continuously through the desktop minimum of 900 × 600, maximize, restore, and test 125%, 150% and 200% zoom. Check sidebars, long titles, dialogs, focus order, touch targets and card shadows in both modes.
- [ ] Play, seek, change speed, toggle subtitles, switch lessons and enter picture-in-picture. Minimize, lock the screen and return. Record whether playback continues, resumes correctly and avoids duplicate audio. Test disconnecting headphones.
- [ ] Select text across PDF pages, highlight, annotate, edit and remove a highlight where supported. Verify location after zoom, rotation, reopening and backup restore. Record unsupported formats as feature gaps.
- [ ] Complete a lesson and quiz, edit notes, create a flashcard, restart offline and verify progress, search and keyboard navigation.
- [ ] Verify SHA-256 checksums, architecture, version, app icon, credits and contact link for every download. Record signing and upgrade limitations in release notes.
