import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

interface ReviewPhoto {
  filename: string;
  content: Buffer;
}

/** The sandbox uses a process-local, private directory outside the site's asset tree. */
let reviewDirectory: Promise<string> | undefined;
export function getReviewPhotoDirectory(): Promise<string> {
  reviewDirectory ??= mkdtemp(path.join(tmpdir(), 'altivelor-review-photos-'));
  return reviewDirectory;
}

/** Publish a complete batch to private review storage. Retries with identical photos reuse it. */
export async function storeReviewPhotos(root: string, listingId: number, photos: readonly ReviewPhoto[]): Promise<string> {
  const digest = createHash('sha256');
  for (const photo of photos) {
    digest.update(JSON.stringify([photo.filename, photo.content.byteLength]));
    digest.update(photo.content);
  }
  const batchId = digest.digest('hex');
  const listingDir = path.join(root, String(listingId));
  await mkdir(listingDir, { recursive: true, mode: 0o700 });
  const working = await mkdtemp(path.join(listingDir, '.pending-'));

  try {
    for (const photo of photos) {
      await writeFile(path.join(working, photo.filename), photo.content, { mode: 0o600, flag: 'wx' });
    }
    try {
      await rename(working, path.join(listingDir, batchId));
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'EEXIST' && code !== 'ENOTEMPTY') throw error;
    }
    return batchId;
  } finally {
    await rm(working, { recursive: true, force: true });
  }
}
