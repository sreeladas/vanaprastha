import type { APIContext, APIRoute } from 'astro';
import { createGitHubClient, type GitHubClient } from './github';

const CONTENT_PREFIX = 'src/content/collections';

export function collectionPath(slug: string): string {
  return `${CONTENT_PREFIX}/${slug}.md`;
}

export function getGitHubClient(locals: any): GitHubClient {
  const env = locals?.runtime?.env ?? {};
  const token = env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN is not configured on the Worker');
  return createGitHubClient({
    token,
    owner: env.GITHUB_OWNER || 'sreeladas',
    repo: env.GITHUB_REPO || 'vanaprastha',
    branch: env.GITHUB_BRANCH || 'main',
  });
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function route(handler: (ctx: APIContext) => Promise<Response>): APIRoute {
  return async (ctx) => {
    try {
      return await handler(ctx);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return new Response(message, { status: 500 });
    }
  };
}
