import { parseMarkdown, serializeMarkdown } from '@/lib/markdown';
import { collectionPath, getGitHubClient, json, route } from '@/lib/repo';

function fpBytes(b64: string): Uint8Array {
  const binary = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function distance(a: Uint8Array, b: Uint8Array): number {
  let d = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    d += Math.abs(a[i] - b[i]);
  }
  return d;
}

export const POST = route(async ({ request, locals }) => {
  const { collection } = await request.json();
  if (!collection) return new Response('collection required', { status: 400 });

  const github = getGitHubClient(locals);
  const file = await github.readFile(collectionPath(collection));
  const data = parseMarkdown(file.content);
  const items = data.items;

  if (items.length < 2) {
    return json({ ok: true, order: items.map((_, i) => i), items });
  }

  const withFp: number[] = [];
  const withoutFp: number[] = [];
  const prints: Record<number, Uint8Array> = {};
  items.forEach((item, i) => {
    if (item.fp) {
      withFp.push(i);
      prints[i] = fpBytes(item.fp);
    } else {
      withoutFp.push(i);
    }
  });

  const sorted: number[] = [];
  if (withFp.length > 0) {
    const remaining = new Set(withFp);
    let current = withFp[0];
    remaining.delete(current);
    sorted.push(current);
    while (remaining.size > 0) {
      const lastPrint = prints[current];
      let best = -1;
      let bestDist = Infinity;
      for (const j of remaining) {
        const d = distance(lastPrint, prints[j]);
        if (d < bestDist) {
          bestDist = d;
          best = j;
        }
      }
      current = best;
      remaining.delete(best);
      sorted.push(best);
    }
  }

  const order = [...sorted, ...withoutFp];
  data.items = order.map((i) => items[i]);

  await github.writeFile(
    collectionPath(collection),
    serializeMarkdown(data),
    `Sort ${collection} by similarity`,
    file.sha,
  );

  return json({ ok: true, order, items: data.items });
});
