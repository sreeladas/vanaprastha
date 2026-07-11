import { parseMarkdown, serializeMarkdown } from '@/lib/markdown';
import { collectionPath, getGitHubClient, json, route } from '@/lib/repo';

export const POST = route(async ({ request, locals }) => {
  const { collection, filename, degrees } = await request.json();
  if (!collection || !filename || ![90, 180, 270].includes(degrees)) {
    return new Response('collection, filename, and degrees (90/180/270) required', { status: 400 });
  }

  const github = getGitHubClient(locals);
  const file = await github.readFile(collectionPath(collection));
  const data = parseMarkdown(file.content);

  const item = data.items.find((it) => it.filename === filename);
  if (!item) return new Response('Item not found', { status: 404 });

  item.rotate = ((item.rotate ?? 0) + degrees) % 360;

  await github.writeFile(
    collectionPath(collection),
    serializeMarkdown(data),
    `Rotate ${filename} in ${collection} by ${degrees}`,
    file.sha,
  );

  return json({ ok: true, rotate: item.rotate });
});
