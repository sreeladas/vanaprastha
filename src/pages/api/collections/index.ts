import { getCollection } from 'astro:content';
import { serializeMarkdown } from '@/lib/markdown';
import { collectionPath, getGitHubClient, json, route } from '@/lib/repo';

export const GET = route(async () => {
  const all = await getCollection('collections');
  const summaries = all
    .map((c) => ({
      slug: c.id,
      title: c.data.title,
      order: c.data.order,
      heroImage: c.data.heroImage,
      itemCount: c.data.items?.length ?? 0,
      blurb: (c.body ?? '').slice(0, 200),
    }))
    .sort((a, b) => a.order - b.order);
  return json(summaries);
});

export const POST = route(async ({ request, locals }) => {
  const { slug, title } = await request.json();
  if (!slug || !title) {
    return new Response('slug and title required', { status: 400 });
  }
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return new Response('slug must be lowercase alphanumeric with dashes', { status: 400 });
  }

  const all = await getCollection('collections');
  const order = all.length + 1;
  const content = serializeMarkdown({ title, order, items: [], body: `${title} collection.` });

  const github = getGitHubClient(locals);
  await github.writeFile(collectionPath(slug), content, `Create collection: ${slug}`);

  return json({ ok: true, slug }, 201);
});
