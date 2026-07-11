import yaml from 'js-yaml';

export interface Item {
  filename?: string;
  url?: string;
  title?: string;
  caption?: string;
  rotate?: number;
  fp?: string;
}

export interface CollectionData {
  title: string;
  order: number;
  heroImage?: string;
  heroFocus?: string;
  pdfPage?: number;
  items: Item[];
  body: string;
}

export function parseMarkdown(raw: string): CollectionData {
  const fmEnd = raw.indexOf('---', 3);
  if (fmEnd === -1) throw new Error('Invalid frontmatter');
  const fmBlock = raw.slice(4, fmEnd);
  const body = raw.slice(fmEnd + 3).trim();

  const fm = (yaml.load(fmBlock) ?? {}) as Record<string, any>;
  const rawItems: any[] = Array.isArray(fm.items) ? fm.items : [];
  const items: Item[] = rawItems.map((it) => ({
    filename: it.filename,
    url: it.url,
    title: it.title,
    caption: it.caption,
    rotate: it.rotate,
    fp: it.fp,
  }));

  return {
    title: fm.title ?? '',
    order: fm.order ?? 0,
    heroImage: fm.heroImage,
    heroFocus: fm.heroFocus,
    pdfPage: fm.pdfPage,
    items,
    body,
  };
}

function cleanField(value?: string): string {
  const trimmed = (value ?? '').trim();
  if (/^['"]*$/.test(trimmed)) return '';
  return trimmed;
}

export function serializeMarkdown(data: CollectionData): string {
  const fm: Record<string, unknown> = {
    title: data.title || '',
    order: data.order ?? 0,
  };
  if (data.heroImage) fm.heroImage = data.heroImage;
  if (data.heroFocus) fm.heroFocus = data.heroFocus;
  if (data.pdfPage) fm.pdfPage = data.pdfPage;

  fm.items = data.items.map((item) => {
    const out: Record<string, unknown> = {};
    if (item.filename) out.filename = item.filename;
    if (item.url) out.url = item.url;
    const title = cleanField(item.title);
    const caption = cleanField(item.caption);
    if (title) out.title = title;
    if (caption) out.caption = caption;
    if (item.rotate) out.rotate = item.rotate;
    if (item.fp) out.fp = item.fp;
    return out;
  });

  const yamlBlock = yaml.dump(fm, {
    lineWidth: -1,
    quotingType: '"',
    forceQuotes: true,
  });

  return `---\n${yamlBlock}---\n\n${data.body.trim()}\n`;
}
