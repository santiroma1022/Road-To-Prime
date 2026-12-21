// Fotos de perfil: el bucket es privado, así que cada imagen necesita un link temporal.
// Este hook los pide todos juntos y los recuerda, para no hacer un pedido por cada avatar.
import { useEffect, useState } from 'react';

import { signedUrls } from './db';

const TTL = 50 * 60 * 1000; // los links duran 1 hora; los renovamos un poco antes
const cache = new Map<string, { url: string; at: number }>();
let waiting = new Map<string, ((url: string | null) => void)[]>();

const cached = (path: string) => {
  const hit = cache.get(path);
  return hit && Date.now() - hit.at < TTL ? hit.url : null;
};

function request(path: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (!waiting.size) setTimeout(flush, 20);
    waiting.set(path, [...(waiting.get(path) ?? []), resolve]);
  });
}
async function flush() {
  const batch = waiting;
  waiting = new Map();
  const urls = await signedUrls([...batch.keys()]).catch((): Record<string, string> => ({}));
  for (const [path, callbacks] of batch) {
    if (urls[path]) cache.set(path, { url: urls[path], at: Date.now() });
    callbacks.forEach((cb) => cb(urls[path] ?? null));
  }
}

export function useSignedUrl(path?: string | null): string | null {
  const [loaded, setLoaded] = useState<{ path: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!path) return;
    let alive = true;
    const hit = cached(path);
    (hit ? Promise.resolve(hit) : request(path)).then((url) => { if (alive) setLoaded({ path, url }); });
    return () => { alive = false; };
  }, [path]);
  return path && loaded?.path === path ? loaded.url : null;
}
