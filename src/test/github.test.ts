import { afterEach, describe, expect, it, vi } from "vitest";
import { clearGitHubCache, fetchAnalysis } from "@/lib/github";

const profile = {
  login: "octocat",
  name: "The Octocat",
  bio: "Building things",
  avatar_url: "https://avatars.githubusercontent.com/u/1",
  html_url: "https://github.com/octocat",
  location: null,
  blog: "",
  followers: 10,
  following: 5,
  public_repos: 1,
  created_at: "2011-01-25T18:44:36Z",
};

const repository = {
  id: 42,
  name: "hello-world",
  full_name: "octocat/hello-world",
  description: "A sample project",
  html_url: "https://github.com/octocat/hello-world",
  language: "TypeScript",
  stargazers_count: 12,
  forks_count: 2,
  topics: ["typescript"],
  fork: false,
  archived: false,
  homepage: null,
  pushed_at: "2026-12-20T12:00:00Z",
  updated_at: "2026-12-20T12:00:00Z",
  default_branch: "main",
  license: { spdx_id: "MIT", name: "MIT License" },
};

function jsonResponse(data: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...Object.fromEntries(new Headers(headers)) },
  });
}

afterEach(() => {
  clearGitHubCache();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GitHub public API analysis", () => {
  it("rejects invalid usernames before making a network request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchAnalysis("not/a-user", new AbortController().signal, vi.fn())).rejects.toMatchObject({
      status: 400,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loads a profile, repositories, and file signals into a complete analysis", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(profile, 200, { "x-ratelimit-remaining": "48" }))
      .mockResolvedValueOnce(jsonResponse([repository], 200, { "x-ratelimit-remaining": "47" }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            truncated: false,
            tree: [
              { path: "README.md" },
              { path: "src/__tests__/dashboard.test.tsx" },
              { path: ".github/workflows/ci.yml" },
            ],
          },
          200,
          { "x-ratelimit-remaining": "46" },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const progress = vi.fn();
    const analysis = await fetchAnalysis("octocat", new AbortController().signal, progress);

    expect(analysis.profile.login).toBe("octocat");
    expect(analysis.repositories).toHaveLength(1);
    expect(analysis.repositories[0]).toMatchObject({
      readme: "present",
      tests: "present",
      ci: "present",
      inspected: true,
    });
    expect(analysis.profileReadme).toBe("absent");
    expect(analysis.remaining).toBe(46);
    expect(analysis.demo).toBe(false);
    expect(progress).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.github.com/users/octocat");
  });

  it("surfaces GitHub rate limits with the reset time", async () => {
    const reset = String(Math.floor(Date.now() / 1000) + 600);
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ message: "API rate limit exceeded" }, 403, {
        "x-ratelimit-remaining": "0",
        "x-ratelimit-reset": reset,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchAnalysis("octocat", new AbortController().signal, vi.fn()),
    ).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining("GitHub has limited requests"),
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not convert an aborted request into a generic API error", async () => {
    const controller = new AbortController();
    const abortError = new DOMException("The operation was aborted.", "AbortError");
    const fetchMock = vi.fn().mockRejectedValue(abortError);
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchAnalysis("octocat", controller.signal, vi.fn())).rejects.toBe(abortError);
  });

  it("reuses successful public API responses during the short cache window", async () => {
    clearGitHubCache();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(profile, 200, { "x-ratelimit-remaining": "48" }))
      .mockResolvedValueOnce(jsonResponse([repository], 200, { "x-ratelimit-remaining": "47" }))
      .mockResolvedValueOnce(
        jsonResponse({
          truncated: false,
          tree: [{ path: "README.md" }, { path: "src/app.test.ts" }],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const first = await fetchAnalysis("octocat", new AbortController().signal, vi.fn());
    const second = await fetchAnalysis("octocat", new AbortController().signal, vi.fn());

    expect(first.repositories[0]?.readme).toBe("present");
    expect(second.repositories[0]?.tests).toBe("present");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(second.repositories).not.toBe(first.repositories);
  });
});
