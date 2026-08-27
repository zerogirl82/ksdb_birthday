// Employee photo storage backed by Vercel Blob.
//
// Why this exists: this app used to save uploaded photos to a local
// `uploads/` folder on disk. On Vercel that folder doesn't persist between
// requests, so photos would disappear. This module uploads photos to Vercel
// Blob instead, which returns a permanent public URL we can store directly
// on the employee record and use as an <img src>.
//
// Setup required in the Vercel dashboard (one time):
//   Project -> Storage tab -> Create Database -> Blob -> Connect.
// That automatically sets the BLOB_READ_WRITE_TOKEN environment variable —
// nothing to copy/paste by hand.

import { put, del } from '@vercel/blob';

export async function uploadPhoto(filename: string, buffer: Buffer, contentType?: string): Promise<string> {
  const blob = await put(`photos/${filename}`, buffer, {
    access: 'public',
    addRandomSuffix: true,
    contentType,
  });
  return blob.url;
}

export async function deletePhoto(url: string | null | undefined): Promise<void> {
  if (!url || !url.startsWith('http')) return;
  try {
    await del(url);
  } catch {
    // Ignore failures (e.g. already deleted) — never block the main request on cleanup.
  }
}
