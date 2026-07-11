export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
  branch?: string;
}

export interface GitHubFile {
  content: string;
  sha: string;
}

export interface GitHubClient {
  readFile(path: string): Promise<GitHubFile>;
  writeFile(path: string, content: string, message: string, sha?: string): Promise<string>;
  deleteFile(path: string, message: string, sha: string): Promise<void>;
}

function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function decodeBase64(b64: string): string {
  const binary = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

export function createGitHubClient(config: GitHubConfig): GitHubClient {
  const branch = config.branch || 'main';
  const base = `https://api.github.com/repos/${config.owner}/${config.repo}/contents`;
  const headers = {
    Authorization: `Bearer ${config.token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': `${config.owner}-${config.repo}-admin`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  async function request(method: string, path: string, body?: unknown, query?: string): Promise<Response> {
    const url = `${base}/${encodePath(path)}${query ?? ''}`;
    const res = await fetch(url, {
      method,
      headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`GitHub ${method} ${path} failed (${res.status}): ${detail}`);
    }
    return res;
  }

  return {
    async readFile(path) {
      const res = await request('GET', path, undefined, `?ref=${encodeURIComponent(branch)}`);
      const data = (await res.json()) as { content: string; sha: string };
      return { content: decodeBase64(data.content), sha: data.sha };
    },

    async writeFile(path, content, message, sha) {
      const res = await request('PUT', path, {
        message,
        content: encodeBase64(content),
        branch,
        ...(sha ? { sha } : {}),
      });
      const data = (await res.json()) as { content: { sha: string } };
      return data.content.sha;
    },

    async deleteFile(path, message, sha) {
      await request('DELETE', path, { message, sha, branch });
    },
  };
}
