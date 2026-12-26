import {
  detectSignals,
  eligibleRepos,
  type Analysis,
  type Profile,
  type Repository,
} from "./repolens";

const CACHE_TTL_MS = 60_000;
const responseCache = new Map<string, { expiresAt: number; value: unknown }>();

export function clearGitHubCache() {
  responseCache.clear();
}

export class GitHubError extends Error {
  constructor(
    message: string,
    public status: number,
    public reset: string | null = null,
  ) {
    super(message);
  }
}

export function validUsername(value: string) {
  return /^[a-z\\d](?:[a-z\\d]|-(?=[a-z\\d])){0,38}$/i.test(value);
}

export async function fetchAnalysis(
  username: string,
  signal: AbortSignal,
  onProgress: (message: string) => void,
): Promise<Analysis> {
  if (!validUsername(username))
    throw new GitHubError(
      "Enter a valid GitHub username (1–39 letters, numbers, or single hyphens).",
      400,
    );
  let remaining: number | null = null;
  const warnings: string[] = [];

  async function request<T>(path: string): Promise<T> {
    if (signal.aborted) throw new DOMException("The operation was aborted.", "AbortError");
    const url = `https://api.github.com${path}`;
    const cached = responseCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return structuredClone(cached.value) as T;
    }
    if (cached) responseCache.delete(url);

    const response = await fetch(url, {
      signal,
      headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
    });
    const left = response.headers.get("x-ratelimit-remaining");
    if (left !== null) remaining = Number(left);
    if (!response.ok) {
      const reset = response.headers.get("x-ratelimit-reset");
      const resetText = reset ? new Date(Number(reset) * 1000).toLocaleTimeString() : null;
      throw new GitHubError(
        response.status === 404
          ? "This public GitHub user or resource was not found. Check the username."
          : response.status === 403 || response.status === 429
            ? `GitHub has limited requests. ${resetText ? `Try again after ${resetText}.` : "Please try again later."} You can explore the demo meanwhile.`
            : `GitHub returned an error (${response.status}). Please try again.`,
        response.status,
        resetText,
      );
    }
    const value = (await response.json()) as T;
    responseCache.set(url, { expiresAt: Date.now() + CACHE_TTL_MS, value });
    return structuredClone(value);
  }

  onProgress("Fetching public profile…");
  const profile = await request<Profile>(`/users/${encodeURIComponent(username)}`);
  const repositories: Repository[] = [];
  for (let page = 1; page <= 3; page++) {
    onProgress(`Fetching public repositories · page ${page}…`);
    const rows = await request<Omit<Repository, "readme" | "tests" | "ci" | "inspected">[]>(
      `/users/${encodeURIComponent(username)}/repos?type=owner&sort=pushed&per_page=100&page=${page}`,
    );
    repositories.push(
      ...rows.map((r) => ({
        ...r,
        topics: r.topics ?? [],
        readme: "unknown" as const,
        tests: "unknown" as const,
        ci: "unknown" as const,
        inspected: false,
      })),
    );
    if (rows.length < 100) break;
  }
  if (profile.public_repos > repositories.length)
    warnings.push(
      `Loaded ${repositories.length} of ${profile.public_repos} public repositories (300-repository safety cap).`,
    );
  const sample = eligibleRepos(repositories).slice(0, 12);
  const profileRepo = repositories.find(
    (r) => r.name.toLowerCase() === profile.login.toLowerCase() && !r.fork,
  );
  const inspect = profileRepo && !sample.includes(profileRepo) ? [...sample, profileRepo] : sample;
  for (const [index, repo] of inspect.entries()) {
    if (remaining !== null && remaining < 3) {
      warnings.push(
        "Stopped file checks to preserve your remaining GitHub requests. Unchecked signals remain unknown.",
      );
      break;
    }
    onProgress(`Checking project files · ${index + 1} of ${inspect.length}…`);
    try {
      const tree = await request<{ tree: { path: string }[]; truncated: boolean }>(
        `/repos/${repo.full_name}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`,
      );
      Object.assign(
        repo,
        detectSignals(
          tree.tree.map((f) => f.path),
          tree.truncated,
        ),
        { inspected: true },
      );
      if (tree.truncated)
        warnings.push(
          `${repo.name}: GitHub returned a truncated file tree; missing signals remain unknown.`,
        );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      if (error instanceof GitHubError && (error.status === 403 || error.status === 429)) {
        warnings.push(error.message);
        break;
      }
      warnings.push(`${repo.name}: file checks unavailable; signals are unknown.`);
    }
  }
  warnings.push(
    "File checks cover up to 12 recently pushed, non-fork, non-archived repositories, plus the profile repository. Unknown signals earn no credit; this can lower the score.",
  );
  return {
    profile,
    repositories,
    profileReadme:
      profileRepo?.readme ?? (profile.public_repos > repositories.length ? "unknown" : "absent"),
    demo: false,
    fetchedAt: new Date().toISOString(),
    warnings,
    remaining,
  };
}
