import { BlobReader, BlobWriter, ZipReader, ERR_INVALID_PASSWORD } from '@zip.js/zip.js';

export async function openLockedZip(file: Blob, password: string, signal?: AbortSignal) {
  const reader = new ZipReader(new BlobReader(file));
  try {
    const entries = (await reader.getEntries({ signal })).filter(entry => !entry.directory);
    const encrypted = entries.filter(entry => entry.encrypted).sort((a,b) => a.uncompressedSize - b.uncompressedSize);
    const first = encrypted[0];
    if (!first) throw new Error('No encrypted entries found');
    // Avoid retaining a large video per archive during inventory.
    const verified = await first.getData(new BlobWriter(), { password, checkSignature: true, signal,
      checkPasswordOnly: first.uncompressedSize > 256 * 1024 });
    return entries.map(entry => ({
      path: entry.filename.replaceAll('\\', '/'),
      size: entry.uncompressedSize,
      read: async (mime: string) => entry === first && verified
        ? verified.slice(0, verified.size, mime)
        : entry.getData(new BlobWriter(mime), { password, checkSignature: true, signal }),
    }));
  } catch (error) {
    if (error instanceof Error && error.message === ERR_INVALID_PASSWORD) throw new Error('Incorrect password');
    throw error;
  } finally {
    await reader.close();
  }
}
