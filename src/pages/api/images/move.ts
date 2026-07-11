import { parseMarkdown, serializeMarkdown, type Item } from '@/lib/markdown';
import { collectionPath, getGitHubClient, json, route } from '@/lib/repo';

export const POST = route(async ({ request, locals }) => {
  const { fromCollection, toCollection, itemIndex } = await request.json();
  if (!fromCollection || !toCollection || itemIndex === undefined) {
    return new Response('fromCollection, toCollection, and itemIndex required', { status: 400 });
  }

  const github = getGitHubClient(locals);
  const fromFile = await github.readFile(collectionPath(fromCollection));
  const toFile = await github.readFile(collectionPath(toCollection));
  const fromData = parseMarkdown(fromFile.content);
  const toData = parseMarkdown(toFile.content);

  const item = fromData.items[itemIndex];
  if (!item) return new Response('Item not found', { status: 404 });

  let moved: Item = item;
  if (item.filename && !item.url) {
    const base = import.meta.env.PUBLIC_IMAGE_BASE_URL || '/images';
    moved = { ...item, url: `${base}/collections/${fromCollection}/${item.filename}`, filename: undefined };
  }

  fromData.items.splice(itemIndex, 1);
  toData.items.push(moved);

  await github.writeFile(
    collectionPath(fromCollection),
    serializeMarkdown(fromData),
    `Move item from ${fromCollection} to ${toCollection}`,
    fromFile.sha,
  );
  await github.writeFile(
    collectionPath(toCollection),
    serializeMarkdown(toData),
    `Move item into ${toCollection} from ${fromCollection}`,
    toFile.sha,
  );

  return json({ ok: true });
});
