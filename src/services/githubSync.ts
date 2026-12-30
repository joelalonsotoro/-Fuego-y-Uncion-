import type { AppStoreData } from '../types';
import { buildPortableDatabaseJson } from '../data/store';

export const GITHUB_CONFIG_KEY = 'fuego_uncion_github_config_v1';

export const MAX_LOCAL_FILE_BYTES = 3 * 1024 * 1024; // 3 MB for localStorage fallback
export const MAX_GITHUB_FILE_BYTES = 25 * 1024 * 1024; // 25 MB practical browser limit for GitHub Contents API

export interface GitHubConfig {
  owner: string;
  repo: string;
  branch: string;
  token: string;
  autoSync: boolean;
}

export interface GitHubSyncResult {
  ok: boolean;
  error?: string;
  commitUrl?: string;
  fileUrl?: string;
}

export interface GitHubUploadResult {
  ok: boolean;
  error?: string;
  relativePath?: string;
  repoPath?: string;
  fileName?: string;
  fileUrl?: string;
}

export interface GitHubDeleteResult {
  ok: boolean;
  deleted: boolean;
  repoPath: string;
  error?: string;
}

export const GITHUB_PATHS = {
  dataJson: 'docs/data.json',
  mediaDir: 'docs/media',
  relativeMediaPrefix: './media/',
} as const;

// Non-secret repository defaults. The Personal Access Token is NEVER hardcoded
// in source code because GitHub Pages and public repositories expose client bundles.
export const DEFAULT_GITHUB_REPO = {
  owner: 'joelalonsotoro',
  repo: '-Fuego-y-Uncion-',
  branch: 'main',
} as const;

export function loadGitHubConfig(): GitHubConfig | null {
  try {
    const raw = window.localStorage.getItem(GITHUB_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GitHubConfig>;
    if (
      parsed &&
      typeof parsed.owner === 'string' &&
      typeof parsed.repo === 'string' &&
      typeof parsed.branch === 'string' &&
      typeof parsed.token === 'string'
    ) {
      return {
        owner: parsed.owner.trim(),
        repo: parsed.repo.trim(),
        branch: parsed.branch.trim() || 'main',
        token: parsed.token.trim(),
        autoSync: parsed.autoSync !== false,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function saveGitHubConfig(config: GitHubConfig): void {
  try {
    window.localStorage.setItem(
      GITHUB_CONFIG_KEY,
      JSON.stringify({
        owner: config.owner.trim(),
        repo: config.repo.trim(),
        branch: config.branch.trim() || 'main',
        token: config.token.trim(),
        autoSync: config.autoSync,
      })
    );
  } catch {
    // Ignore storage failures
  }
}

export function clearGitHubConfig(): void {
  try {
    window.localStorage.removeItem(GITHUB_CONFIG_KEY);
  } catch {
    // Ignore storage failures
  }
}

function encodeUtf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('No se pudo codificar el archivo.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo local.'));
    reader.readAsDataURL(file);
  });
}

export function isVideoMediaSrc(src?: string): boolean {
  if (!src) return false;
  const lower = src.toLowerCase();
  if (lower.startsWith('data:video/')) return true;
  const withoutQuery = lower.split('?')[0].split('#')[0];
  return (
    withoutQuery.endsWith('.mp4') ||
    withoutQuery.endsWith('.webm') ||
    withoutQuery.endsWith('.mov') ||
    withoutQuery.endsWith('.m4v') ||
    withoutQuery.endsWith('.ogv')
  );
}

export function slugifyMediaFilename(originalName: string): string {
  const dotIdx = originalName.lastIndexOf('.');
  const rawBase = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName;
  const rawExt = dotIdx > 0 ? originalName.slice(dotIdx + 1) : 'bin';

  const cleanBase = rawBase
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'archivo';

  const cleanExt = rawExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 8) || 'bin';

  return `${cleanBase}_${Date.now()}.${cleanExt}`;
}

function encodeRepoPath(repoPath: string): string {
  return repoPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function buildHeaders(token: string, includeContentType = true): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function extractGitHubErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string };
    if (data && typeof data.message === 'string' && data.message.trim()) {
      return `${formatGitHubError(res.status, fallback)} (${data.message.trim()})`;
    }
  } catch {
    // Ignore JSON parse errors
  }
  return formatGitHubError(res.status, fallback);
}

function formatGitHubError(status: number, fallback: string): string {
  if (status === 401) {
    return 'Token de GitHub inválido o vencido.';
  }
  if (status === 403) {
    return 'Sin permiso de escritura. Revisa que el token tenga Contents: Read and write.';
  }
  if (status === 404) {
    return 'No se encontró el repositorio o la rama. Verifica usuario, repo y rama.';
  }
  if (status === 422) {
    return 'GitHub rechazó la solicitud (verifica la rama o el tamaño del archivo).';
  }
  if (status === 409) {
    return 'Conflicto de versión en GitHub. Vuelve a intentarlo en unos segundos.';
  }
  return fallback;
}

export async function validateGitHubConnection(
  config: GitHubConfig
): Promise<{ ok: boolean; error?: string; defaultBranch?: string }> {
  const owner = config.owner.trim();
  const repo = config.repo.trim();
  const branch = config.branch.trim() || 'main';
  const token = config.token.trim();

  if (!owner || !repo || !token) {
    return { ok: false, error: 'Completa usuario, repositorio y token de GitHub.' };
  }

  try {
    const repoRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      { headers: buildHeaders(token, false) }
    );
    if (!repoRes.ok) {
      return {
        ok: false,
        error: await extractGitHubErrorMessage(repoRes, 'No se pudo acceder al repositorio.'),
      };
    }
    const repoData = (await repoRes.json()) as {
      default_branch?: string;
      permissions?: { push?: boolean };
    };

    const branchRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches/${encodeURIComponent(branch)}`,
      { headers: buildHeaders(token, false) }
    );
    if (!branchRes.ok) {
      return {
        ok: false,
        error: `La rama "${branch}" no existe en el repositorio.`,
      };
    }

    if (repoData.permissions && repoData.permissions.push === false) {
      return {
        ok: false,
        error: 'Este token es de solo lectura. Activa el permiso Contents: Read and write.',
      };
    }

    return { ok: true, defaultBranch: repoData.default_branch };
  } catch {
    return { ok: false, error: 'Error de red al conectar con GitHub.' };
  }
}

interface GitHubDirItem {
  name?: string;
  path?: string;
  sha?: string;
  type?: string;
}

async function fetchFileShaFromTree(
  config: GitHubConfig,
  repoPath: string
): Promise<{ found: boolean; sha?: string; error?: string }> {
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/git/trees/${encodeURIComponent(config.branch)}?recursive=1`;
  const res = await fetch(url, {
    headers: buildHeaders(config.token, false),
    cache: 'no-store',
  });
  if (res.status === 404) {
    return { found: false };
  }
  if (!res.ok) {
    return {
      found: false,
      error: await extractGitHubErrorMessage(res, 'No se pudo leer el árbol del repositorio.'),
    };
  }
  const data = (await res.json()) as {
    tree?: { path?: string; sha?: string; type?: string }[];
  };
  const match = data.tree?.find((entry) => entry.path === repoPath && entry.type === 'blob');
  return match?.sha ? { found: true, sha: match.sha } : { found: false };
}

async function fetchFileSha(
  config: GitHubConfig,
  repoPath: string
): Promise<{ exists: boolean; sha?: string; error?: string }> {
  const slashIdx = repoPath.lastIndexOf('/');
  const parentDir = slashIdx > 0 ? repoPath.slice(0, slashIdx) : '';
  const targetName = slashIdx > 0 ? repoPath.slice(slashIdx + 1) : repoPath;

  // Query parent directory first because GitHub's single-file GET /contents
  // returns 403 "too_large" for any file larger than 1 MB, while directory
  // listings return the blob SHA regardless of file size.
  const dirUrl = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents${
    parentDir ? `/${encodeRepoPath(parentDir)}` : ''
  }?ref=${encodeURIComponent(config.branch)}`;

  const dirRes = await fetch(dirUrl, {
    headers: buildHeaders(config.token, false),
    cache: 'no-store',
  });

  if (dirRes.status === 404) {
    return { exists: false };
  }

  if (dirRes.ok) {
    const listing = (await dirRes.json()) as unknown;
    if (Array.isArray(listing)) {
      const match = (listing as GitHubDirItem[]).find(
        (item) => item.path === repoPath || item.name === targetName
      );
      if (match?.sha) {
        return { exists: true, sha: match.sha };
      }
      // Directories with >1000 items are truncated by /contents; confirm via git tree
      if (listing.length >= 1000) {
        const treeRes = await fetchFileShaFromTree(config, repoPath);
        if (treeRes.error) return { exists: false, error: treeRes.error };
        return treeRes.found ? { exists: true, sha: treeRes.sha } : { exists: false };
      }
      return { exists: false };
    }
  }

  // Fallback to Git Trees API (handles any file size and large directories)
  const treeRes = await fetchFileShaFromTree(config, repoPath);
  if (treeRes.found && treeRes.sha) {
    return { exists: true, sha: treeRes.sha };
  }
  if (!dirRes.ok) {
    return {
      exists: false,
      error: await extractGitHubErrorMessage(dirRes, 'No se pudo leer el archivo en GitHub.'),
    };
  }
  if (treeRes.error) {
    return { exists: false, error: treeRes.error };
  }
  return { exists: false };
}

export async function uploadMediaToGitHub(
  config: GitHubConfig,
  file: File,
  customLabel?: string
): Promise<GitHubUploadResult> {
  if (file.size > MAX_GITHUB_FILE_BYTES) {
    return {
      ok: false,
      error:
        'El archivo supera 25 MB. Para videos pesados conviene subirlos a YouTube (oculto o público) y usar "Link de página".',
    };
  }

  try {
    const base64 = await fileToBase64(file);
    const fileName = slugifyMediaFilename(file.name);
    const repoPath = `${GITHUB_PATHS.mediaDir}/${fileName}`;
    const relativePath = `${GITHUB_PATHS.relativeMediaPrefix}${fileName}`;
    const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${encodeRepoPath(repoPath)}`;

    const body = {
      message: customLabel
        ? `Subir archivo para "${customLabel}" (${fileName})`
        : `Subir archivo multimedia (${fileName})`,
      content: base64,
      branch: config.branch,
    };

    const res = await fetch(url, {
      method: 'PUT',
      headers: buildHeaders(config.token),
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      return {
        ok: false,
        error: formatGitHubError(res.status, 'No se pudo subir el archivo a docs/media.'),
      };
    }

    const result = (await res.json()) as { content?: { html_url?: string } };
    return {
      ok: true,
      relativePath,
      repoPath,
      fileName,
      fileUrl: result.content?.html_url,
    };
  } catch {
    return {
      ok: false,
      error: 'Error de red al subir el archivo a GitHub.',
    };
  }
}

export function resolveRepoMediaPath(src?: string): string | null {
  if (!src) return null;
  const trimmed = src.trim();
  if (!trimmed) return null;
  const clean = trimmed.split('?')[0].split('#')[0];

  let relativeName = '';
  if (clean.startsWith(GITHUB_PATHS.relativeMediaPrefix)) {
    relativeName = clean.slice(GITHUB_PATHS.relativeMediaPrefix.length);
  } else if (clean.startsWith('media/')) {
    relativeName = clean.slice('media/'.length);
  } else if (clean.startsWith(`${GITHUB_PATHS.mediaDir}/`)) {
    relativeName = clean.slice(`${GITHUB_PATHS.mediaDir}/`.length);
  } else {
    return null;
  }

  // Prevent path traversal or empty segments
  try {
    relativeName = decodeURIComponent(relativeName);
  } catch {
    // Keep raw relativeName if not valid percent-encoding
  }
  if (!relativeName || relativeName.includes('..') || relativeName.startsWith('/')) {
    return null;
  }
  return `${GITHUB_PATHS.mediaDir}/${relativeName}`;
}

export function collectRepoMediaPaths(item: {
  mediaSrc?: string;
  mediaItems?: { src: string }[];
}): string[] {
  const paths = new Set<string>();
  const single = resolveRepoMediaPath(item.mediaSrc);
  if (single) paths.add(single);
  if (Array.isArray(item.mediaItems)) {
    for (const entry of item.mediaItems) {
      const resolved = resolveRepoMediaPath(entry?.src);
      if (resolved) paths.add(resolved);
    }
  }
  return Array.from(paths);
}

export function collectReferencedMediaPaths(store: AppStoreData): Set<string> {
  const refs = new Set<string>();
  for (const c of store.cultos) {
    for (const p of collectRepoMediaPaths(c)) refs.add(p);
  }
  for (const e of store.eventos) {
    for (const p of collectRepoMediaPaths(e)) refs.add(p);
  }
  return refs;
}

export async function deleteMediaFromGitHub(
  config: GitHubConfig,
  repoPath: string,
  customLabel?: string
): Promise<GitHubDeleteResult> {
  const fileName = repoPath.split('/').pop() || repoPath;
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${encodeRepoPath(repoPath)}`;

  const attemptDelete = async (retryOnConflict: boolean): Promise<GitHubDeleteResult> => {
    try {
      const shaInfo = await fetchFileSha(config, repoPath);
      if (shaInfo.error) {
        return { ok: false, deleted: false, repoPath, error: shaInfo.error };
      }
      if (!shaInfo.exists || !shaInfo.sha) {
        // Already removed from GitHub
        return { ok: true, deleted: false, repoPath };
      }

      const res = await fetch(url, {
        method: 'DELETE',
        headers: buildHeaders(config.token),
        body: JSON.stringify({
          message: customLabel
            ? `Eliminar archivo de "${customLabel}" (${fileName})`
            : `Eliminar archivo multimedia (${fileName})`,
          sha: shaInfo.sha,
          branch: config.branch,
        }),
      });

      if (res.status === 404) {
        return { ok: true, deleted: false, repoPath };
      }
      if (res.status === 409 && retryOnConflict) {
        return attemptDelete(false);
      }
      if (!res.ok) {
        return {
          ok: false,
          deleted: false,
          repoPath,
          error: await extractGitHubErrorMessage(res, `No se pudo eliminar ${fileName} de GitHub.`),
        };
      }
      return { ok: true, deleted: true, repoPath };
    } catch {
      return {
        ok: false,
        deleted: false,
        repoPath,
        error: `Error de red al eliminar ${fileName} de GitHub.`,
      };
    }
  };

  return attemptDelete(true);
}

export async function commitDataJsonToGitHub(
  config: GitHubConfig,
  store: AppStoreData,
  commitMessage = 'Actualizar docs/data.json desde Administrador'
): Promise<GitHubSyncResult> {
  const payload = buildPortableDatabaseJson(store);
  const encodedContent = encodeUtf8ToBase64(JSON.stringify(payload, null, 2));
  const repoPath = GITHUB_PATHS.dataJson;
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${encodeRepoPath(repoPath)}`;

  const attemptPut = async (retryOnConflict: boolean): Promise<GitHubSyncResult> => {
    try {
      const shaInfo = await fetchFileSha(config, repoPath);
      if (shaInfo.error) {
        return { ok: false, error: shaInfo.error };
      }

      const body: Record<string, string> = {
        message: commitMessage,
        content: encodedContent,
        branch: config.branch,
      };
      if (shaInfo.exists && shaInfo.sha) {
        body.sha = shaInfo.sha;
      }

      const res = await fetch(url, {
        method: 'PUT',
        headers: buildHeaders(config.token),
        body: JSON.stringify(body),
      });

      if (res.status === 409 && retryOnConflict) {
        return attemptPut(false);
      }

      if (!res.ok) {
        return {
          ok: false,
          error: formatGitHubError(res.status, 'No se pudo actualizar docs/data.json en GitHub.'),
        };
      }

      const data = (await res.json()) as {
        commit?: { html_url?: string };
        content?: { html_url?: string };
      };

      return {
        ok: true,
        commitUrl: data.commit?.html_url,
        fileUrl: data.content?.html_url,
      };
    } catch {
      return { ok: false, error: 'Error de red al guardar docs/data.json en GitHub.' };
    }
  };

  return attemptPut(true);
}
