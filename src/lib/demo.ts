import type { Analysis, Repository } from "./repolens";
// Intentionally fictional fixtures, never attributed to a real GitHub account.
export function createDemo(): Analysis {
  const now = new Date();
  const ago = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();
  const entries: [string, string, string, number, string[], number][] = [
    [
      "devflow",
      "A focused workspace for developers. Track tasks, organize snippets, and stay in flow.",
      "TypeScript",
      128,
      ["react", "typescript", "productivity"],
      3,
    ],
    [
      "codesnap",
      "Beautiful code snippets, ready to share. Built with React and a little attention to detail.",
      "TypeScript",
      86,
      ["react", "developer-tools"],
      12,
    ],
    [
      "weatherly",
      "A minimal weather app with real-time forecasts and location-based search.",
      "JavaScript",
      42,
      [],
      28,
    ],
    [
      "neural-notes",
      "Exploring text classification with Python and scikit-learn.",
      "Python",
      34,
      ["machine-learning", "python"],
      52,
    ],
    [
      "portfolio",
      "My personal corner of the internet. Projects, writing, and things I’m learning.",
      "TypeScript",
      23,
      ["portfolio", "nextjs"],
      8,
    ],
    [
      "alex-morgan",
      "Developer profile, current projects, and the things I care about.",
      "Markdown",
      8,
      [],
      17,
    ],
    [
      "tiny-api",
      "A lightweight REST API for bookmarking interesting links.",
      "JavaScript",
      16,
      ["api", "nodejs"],
      245,
    ],
    [
      "learning-lab",
      "Small experiments and notes from my developer journey.",
      "Python",
      5,
      [],
      410,
    ],
  ];
  const repositories: Repository[] = entries.map(
    ([name, description, language, stars, topics, days], i) => ({
      id: i + 1,
      name,
      full_name: `alex-morgan/${name}`,
      description,
      language,
      stargazers_count: stars,
      topics,
      pushed_at: ago(days),
      updated_at: ago(days),
      forks_count: [14, 8, 6, 3, 2, 0, 2, 0][i] ?? 0,
      html_url: "",
      homepage: i < 2 ? "https://example.invalid" : null,
      fork: false,
      archived: false,
      default_branch: "main",
      license: i < 5 ? { spdx_id: "MIT", name: "MIT License" } : null,
      readme: i === 2 || i === 7 ? "absent" : "present",
      tests: i === 0 || i === 1 || i === 3 ? "present" : "absent",
      ci: i === 0 || i === 1 ? "present" : "absent",
      inspected: true,
    }),
  );
  return {
    profile: {
      login: "alex-morgan",
      name: "Alex Morgan",
      bio: "Building thoughtful things for the web.\nComputer science student · Open source enthusiast",
      avatar_url: "",
      html_url: "",
      location: "San Francisco, CA",
      blog: "",
      followers: 156,
      following: 84,
      public_repos: 8,
      created_at: "2022-03-01T00:00:00Z",
    },
    repositories,
    profileReadme: "present",
    demo: true,
    fetchedAt: now.toISOString(),
    remaining: null,
    warnings: [
      "This is a fictional sample portfolio. All names, metrics, and repository signals are demo data.",
    ],
  };
}