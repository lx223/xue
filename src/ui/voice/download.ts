// Fetches the voice files in the background, in pieces that are kept as they arrive. A child who leaves partway, or loses
// the connection, only has the rest to fetch next time.

const PIECE = 2_000_000;
/** Ours alone: anything else that caches or clears files (such as a service worker) should leave it be. */
const STORE = "pip-voice";
const SIZE = "x-full-size";

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      removeEventListener("online", done);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    addEventListener("online", done);
    signal.addEventListener("abort", done);
  });

/** One piece from the site. Keeps trying while the page is open, less and less often, unless the file isn't there. */
async function fetchPiece(url: string, from: number, signal: AbortSignal): Promise<Response> {
  for (let tries = 0; ; tries++) {
    signal.throwIfAborted();
    try {
      // Low priority, so that a lesson's own files go first.
      const r = await fetch(url, { headers: { Range: `bytes=${from}-${from + PIECE - 1}` }, cache: "no-store", priority: "low", signal });
      if (r.ok) {
        const piece = await r.blob();
        const size = r.headers.get("content-range")?.split("/")[1] ?? String(piece.size); // 200: the server sent the lot
        return new Response(piece, { headers: { [SIZE]: size } });
      }
      if (r.status < 500 && r.status !== 429) throw new Error(`${url}: HTTP ${r.status}`, { cause: "missing" });
    } catch (e) {
      if (signal.aborted || (e instanceof Error && e.cause === "missing")) throw e;
    }
    await wait(Math.min(5000 * 2 ** tries, 300_000), signal);
  }
}

export async function downloadFile(url: string, signal: AbortSignal): Promise<Blob> {
  // Not there on plain http, and blocked in some private windows. Then the file is fetched on each visit.
  const store = typeof caches === "undefined" ? undefined : await caches.open(STORE).catch(() => undefined);
  const pieces: Blob[] = [];
  let have = 0;
  let size = Infinity;
  while (have < size) {
    const key = `${url}?from=${have}`;
    let piece = await store?.match(key);
    if (!piece) {
      piece = await fetchPiece(url, have, signal);
      await store?.put(key, piece.clone()).catch(() => {}); // no room left: carry on without keeping it
    }
    size = Number(piece.headers.get(SIZE));
    const bytes = await piece.blob();
    if (!bytes.size) throw new Error(`${url}: a piece is empty`);
    pieces.push(bytes);
    have += bytes.size;
  }
  return new Blob(pieces);
}

/** Remove files from an older version of the voices, which are in another folder. */
export async function clearOldFiles(folder: string) {
  if (typeof caches === "undefined") return;
  const store = await caches.open(STORE);
  for (const r of await store.keys()) if (!r.url.startsWith(folder)) await store.delete(r);
}
