export type GitHubRepoSummary = {
  name: string;
  language: string;
  stars: number;
  htmlUrl: string;
  updatedAt: string;
};

export type GitHubSnapshot = {
  username: string;
  profileUrl: string;
  publicRepos: number;
  followers: number;
  totalStars: number;
  topLanguages: string[];
  recentRepos: GitHubRepoSummary[];
  fetchedAt: string | null;
  ttlSeconds: number;
  status: 'LIVE' | 'CACHED' | 'STALE_CACHE' | 'UNAVAILABLE';
};

export const UNAVAILABLE_GITHUB: GitHubSnapshot = {
  username: 'hkbharti',
  profileUrl: 'https://github.com/hkbharti',
  publicRepos: 0,
  followers: 0,
  totalStars: 0,
  topLanguages: [],
  recentRepos: [],
  fetchedAt: null,
  ttlSeconds: 0,
  status: 'UNAVAILABLE',
};

const api = process.env.HUB_API_URL?.replace(/\/$/, '');

export async function getGitHubSnapshot(): Promise<GitHubSnapshot> {
  if (!api) return UNAVAILABLE_GITHUB;
  try {
    const res = await fetch(`${api}/api/public/github`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return UNAVAILABLE_GITHUB;
    return (await res.json()) as GitHubSnapshot;
  } catch {
    return UNAVAILABLE_GITHUB;
  }
}
