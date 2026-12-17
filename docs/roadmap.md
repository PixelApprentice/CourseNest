# CourseNest roadmap

The following work is proposed. Track results against the [release checklist](testing.md).

## Before a stable release

- [ ] Run the device matrix and fix any loss of progress, unreadable imports or installation failures. Add a regression test for each confirmed defect.
- [ ] Sign Windows and macOS packages, notarize macOS, and establish a persistent Android release key. Test upgrades without clearing the library.
- [ ] Add automated install and launch tests with a sample library. Verify SQLite loading, a lesson opening and persistence after restart.
- [ ] Test imports on USB hard disks and SSDs. Record time to preview, time to first lesson, sustained write speed and peak memory. Add safe cancellation and rollback during final writes.
- [ ] Compare manifest revisions with local lesson edits. Preview conflicts and offer a restore path before applying deletions. Add Android folder access through Storage Access Framework.

## Everyday study

- [ ] Remember window size and sidebar width per display. Recover windows moved off-screen after unplugging a monitor.
- [ ] Offer explicit background audio and pause-on-minimize preferences. Coordinate mini-player, media keys, lock screen controls and audio focus so only one lesson plays.
- [ ] Anchor highlights to document text and page coordinates. Include color, notes, keyboard navigation, search, export and links back to the source passage.
- [ ] Link timestamped notes and transcript search to playback. Let students turn a selection into a flashcard and review due cards offline.
- [ ] Improve captions, screen reader labels, reduced motion and high contrast. Test Manga at small sizes and audit long translated labels.
- [ ] Add a storage overview showing free space, expected import size, missing files and the date of the latest restorable backup.
