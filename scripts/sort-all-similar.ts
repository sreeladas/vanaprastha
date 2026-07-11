import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { parseMarkdown, serializeMarkdown } from '../src/lib/markdown.ts';

const CONTENT_DIR = join(import.meta.dirname, '..', 'src', 'content', 'collections');
const STAGING_DIR = join(import.meta.dirname, '..', '.images-staging', 'collections');

async function fingerprint(filePath: string): Promise<Uint8Array | null> {
  try {
    return await sharp(filePath).resize(8, 8, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  } catch { return null; }
}

function distance(a: Uint8Array, b: Uint8Array): number {
  let d = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) d += Math.abs(a[i] - b[i]);
  return d;
}

async function sortCollection(slug: string) {
  const raw = await readFile(join(CONTENT_DIR, `${slug}.md`), 'utf-8');
  const data = parseMarkdown(raw);
  if (data.items.length < 2) { console.log(`${slug}: skipped (${data.items.length} items)`); return; }

  const prints = await Promise.all(data.items.map(item => {
    if (!item.filename) return Promise.resolve(null);
    return fingerprint(join(STAGING_DIR, slug, item.filename));
  }));

  const visited = new Set<number>();
  const order: number[] = [0];
  visited.add(0);
  for (let step = 1; step < data.items.length; step++) {
    const last = order[order.length - 1];
    const lastPrint = prints[last];
    let bestIdx = -1, bestDist = Infinity;
    for (let j = 0; j < data.items.length; j++) {
      if (visited.has(j)) continue;
      if (!lastPrint || !prints[j]) { if (bestIdx === -1) bestIdx = j; continue; }
      const d = distance(lastPrint, prints[j]!);
      if (d < bestDist) { bestDist = d; bestIdx = j; }
    }
    if (bestIdx === -1) break;
    order.push(bestIdx);
    visited.add(bestIdx);
  }

  data.items = order.map(i => data.items[i]);
  await writeFile(join(CONTENT_DIR, `${slug}.md`), serializeMarkdown(data), 'utf-8');
  console.log(`${slug}: sorted ${data.items.length} items`);
}

async function main() {
  const files = await readdir(CONTENT_DIR);
  const slugs = files.filter(f => f.endsWith('.md')).map(f => f.replace('.md', ''));
  for (const slug of slugs) {
    await sortCollection(slug);
  }
  console.log('Done.');
}

main();
