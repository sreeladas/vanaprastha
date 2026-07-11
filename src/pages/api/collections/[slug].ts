import { getCollection } from 'astro:content';
import { parseMarkdown, serializeMarkdown } from '@/lib/markdown';
import { collectionPath, getGitHubClient, json, route } from '@/lib/repo';

export const GET = route(async ({ params }) => {
  const { slug } = params;
  if (!slug) return new Response('Missing slug', { status: 400 });

  const all = await getCollection('collections');
  const entry = all.find((c) => c.id === slug);
  if (!entry) return new Response('Not found', { status: 404 });

  return json({
    slug,
    title: entry.data.title,
    order: entry.data.order,
    heroImage: entry.data.heroImage,
    heroFocus: entry.data.heroFocus,
    pdfPage: entry.data.pdfPage,
    items: entry.data.items ?? [],
    body: entry.body ?? '',
  });
});

export const PUT = route(async ({ params, request, locals }) => {
  const { slug } = params;
  if (!slug) return new Response('Missing slug', { status: 400 });

  const body = await request.json();
  const github = getGitHubClient(locals);
  const file = await github.readFile(collectionPath(slug));
  const existing = parseMarkdown(file.content);

  const updated = {
    title: body.title ?? existing.title,
    order: body.order ?? existing.order,
    heroImage: body.heroImage ?? existing.heroImage,
    heroFocus: body.heroFocus ?? existing.heroFocus,
    pdfPage: body.pdfPage ?? existing.pdfPage,
    items: body.items ?? existing.items,
    body: body.blurb ?? existing.body,
  };

  await github.writeFile(collectionPath(slug), serializeMarkdown(updated), `Update collection: ${slug}`, file.sha);
  return json({ ok: true });
});

export const DELETE = route(async ({ params, locals }) => {
  const { slug } = params;
  if (!slug) return new Response('Missing slug', { status: 400 });

  const github = getGitHubClient(locals);
  const file = await github.readFile(collectionPath(slug));
  await github.deleteFile(collectionPath(slug), `Delete collection: ${slug}`, file.sha);
  return json({ ok: true });
});
