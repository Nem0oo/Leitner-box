import { api } from "./api";
import { db } from "./db";

/** A media from the offline cache, or from the server when it is not cached. */
export async function loadMediaBlob(hash: string): Promise<Blob | null> {
  const cached = await db.blobs.get(hash);
  if (cached) return cached.blob;
  const res = await fetch(api.mediaUrl(hash));
  return res.ok ? res.blob() : null;
}
