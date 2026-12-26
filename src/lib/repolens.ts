export type Signal = "present" | "absent" | "unknown";
export interface Profile {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  location: string | null;
  blog: string;
  followers: number;
  following: number;
  public_repos: number;
  created_at: string;
}
export interface Repository {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics: string[];
  fork: boolean;
  archived: boolean;
  homepage: string | null;
  pushed_at: string;
  updated_at: string;
  default_branch: string;
  license: { spdx_id: string; name: string } | null;
  readme: Signal;
  tests: Signal;
  ci: Signal;
  inspected: boolean;
}
export interface Analysis {
  profile: Profile;
  repositories: Repository[];
  profileReadme: Signal;
  demo: boolean;
  fetchedAt: string;
  warnings: string[];
  remaining: number | null;
}
export interface ScorePart {
  name: string;
  earned: number;
  max: number;
  explanation: string;
}
export interface Recommendation {
  title: string;
  detail: string;
  category: string;
}
export const eligibleRepos = (repos: Repository[]) => repos.filter((r) => !r.fork && !r.archived);
export function ageDays(date: string, now = new Date()): number {
  const time = Date.parse(date);
  return Number.isFinite(time) ? Math.max(0, (now.getTime() - time) / 86400000) : Infinity;
}
export function relativeDate(date: string, now = new Date()): string {
  const days = Math.floor(ageDays(date, now));
  if (!Number.isFinite(days)) return "Unknown date";
  if (days === 0) return "today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}
export function compactNumber(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n);
}
export function scoreAnalysis(a: Analysis, now = new Date(a.fetchedAt)) {
  const repos = eligibleRepos(a.repositories);
  const ratio = (fn: (r: Repository) => boolean) =>
    repos.length ? repos.filter(fn).length / repos.length : 0;
  const parts: ScorePart[] = [
    {
      name: "Profile identity",
      max: 20,
      earned:
        (a.profile.bio?.trim() ? 8 : 0) +
        (a.profile.avatar_url && !a.profile.avatar_url.includes("identicon") ? 4 : 0) +
        (a.profileReadme === "present" ? 8 : 0),
      explanation:
        "Bio 8 · available non-identicon avatar 4 · profile README 8. Avatar customization cannot be verified.",
    },
    {
      name: "Documentation",
      max: 25,
      earned: Math.round(
        10 * ratio((r) => !!r.description?.trim()) + 15 * ratio((r) => r.readme === "present"),
      ),
      explanation: "Description coverage 10 · detected README coverage 15.",
    },
    {
      name: "Discoverability",
      max: 15,
      earned: Math.round(
        10 * ratio((r) => r.topics.length > 0) + 5 * ratio((r) => !!r.homepage?.trim()),
      ),
      explanation: "Topic coverage 10 · project website coverage 5.",
    },
    {
      name: "Engineering signals",
      max: 25,
      earned: Math.round(
        10 * ratio((r) => !!r.license && r.license.spdx_id !== "NOASSERTION") +
          8 * ratio((r) => r.tests === "present") +
          7 * ratio((r) => r.ci === "present"),
      ),
      explanation:
        "Recognized license coverage 10 · test-path signals 8 · workflow files 7. Presence does not prove passing tests or CI.",
    },
    {
      name: "Recent activity",
      max: 15,
      earned: repos.length
        ? Math.round(
            (15 *
              repos.reduce(
                (n, r) =>
                  n +
                  (ageDays(r.pushed_at, now) <= 180
                    ? 1
                    : ageDays(r.pushed_at, now) <= 365
                      ? 0.5
                      : 0),
                0,
              )) /
              repos.length,
          )
        : 0,
      explanation:
        "Per repository: pushed within 180 days earns full credit; 181–365 days earns half.",
    },
  ];
  const recommendations: Recommendation[] = [];
  if (!a.profile.bio?.trim())
    recommendations.push({
      title: "Tell your developer story",
      detail: "Add a short bio with your focus, skills, and the work you want to do.",
      category: "Profile",
    });
  if (a.profileReadme !== "present")
    recommendations.push({
      title: "Introduce yourself with a profile README",
      detail: `Create a public repository named ${a.profile.login} with a README that highlights your best work. ${a.profileReadme === "unknown" ? "This signal could not be verified." : ""}`,
      category: "Profile",
    });
  const missingReadme = repos.filter((r) => r.readme === "absent");
  if (missingReadme.length)
    recommendations.push({
      title: "Give your projects a clear starting point",
      detail: `Add setup steps, screenshots, and usage examples to ${missingReadme
        .map((r) => r.name)
        .slice(0, 3)
        .join(", ")}.`,
      category: "Documentation",
    });
  const missingTopics = repos.filter((r) => !r.topics.length);
  if (missingTopics.length)
    recommendations.push({
      title: "Make your work easier to discover",
      detail: `Add relevant language and use-case topics to ${missingTopics
        .slice(0, 3)
        .map((r) => r.name)
        .join(", ")}.`,
      category: "Discoverability",
    });
  const missingLicense = repos.filter((r) => !r.license || r.license.spdx_id === "NOASSERTION");
  if (missingLicense.length)
    recommendations.push({
      title: "Clarify how others can use your code",
      detail: `Choose an appropriate license for ${missingLicense
        .slice(0, 3)
        .map((r) => r.name)
        .join(", ")}.`,
      category: "Engineering",
    });
  const missingTests = repos.filter((r) => r.tests === "absent" || r.ci === "absent");
  if (missingTests.length)
    recommendations.push({
      title: "Show that your projects are reliable",
      detail: `Add useful tests and a CI workflow to ${missingTests
        .slice(0, 3)
        .map((r) => r.name)
        .join(", ")}. File detection is only a signal, not test-quality assessment.`,
      category: "Engineering",
    });
  if (repos.some((r) => !r.description?.trim()))
    recommendations.push({
      title: "Explain the problem each project solves",
      detail:
        "Add a concise description to repositories without one: what it does and who it helps.",
      category: "Documentation",
    });
  if (repos.some((r) => ageDays(r.pushed_at, now) > 180))
    recommendations.push({
      title: "Keep your portfolio current",
      detail:
        "Revisit older projects, improve documentation, or archive work you no longer maintain.",
      category: "Activity",
    });
  return {
    parts,
    total: parts.reduce((n, p) => n + p.earned, 0),
    recommendations,
    eligible: repos.length,
    inspected: repos.filter((r) => r.inspected).length,
  };
}
export function filterRepos(
  repos: Repository[],
  q: string,
  language: string,
  sort: string,
  hideForks: boolean,
) {
  return repos
    .filter(
      (r) =>
        (!hideForks || !r.fork) &&
        (language === "All" || (r.language ?? "Other") === language) &&
        `${r.name} ${r.description ?? ""} ${r.topics.join(" ")}`
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "stars"
        ? b.stargazers_count - a.stargazers_count
        : sort === "name"
          ? a.name.localeCompare(b.name)
          : Date.parse(b.pushed_at) - Date.parse(a.pushed_at),
    );
}
export function repositoriesCsv(repos: Repository[]): string {
  const cell = (v: unknown) => {
    const value = String(v ?? "");
    return `"${(/^[=+\-@\t\r]/.test(value) ? "'" : "") + value.replace(/"/g, '""')}"`;
  };
  const rows = repos.map((r) => [
    r.name,
    r.html_url,
    r.description,
    r.language,
    r.stargazers_count,
    r.forks_count,
    r.topics.join("; "),
    r.pushed_at,
    r.readme,
    r.tests,
    r.ci,
    r.license?.spdx_id ?? "",
    r.fork,
    r.archived,
  ]);
  return [
    [
      "name",
      "url",
      "description",
      "language",
      "stars",
      "forks",
      "topics",
      "last_push",
      "readme",
      "test_signal",
      "ci_signal",
      "license",
      "is_fork",
      "archived",
    ],
    ...rows,
  ]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
}
export function downloadReport(a: Analysis, format: "json" | "csv") {
  const content =
    format === "json"
      ? JSON.stringify({ ...a, scoring: scoreAnalysis(a) }, null, 2)
      : repositoriesCsv(a.repositories);
  const url = URL.createObjectURL(
    new Blob([content], {
      type: format === "json" ? "application/json" : "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `repolens-${a.profile.login}${a.demo ? "-demo" : ""}.${format}`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function detectSignals(
  paths: string[],
  truncated = false,
): Pick<Repository, "readme" | "tests" | "ci"> {
  const detect = (fn: (path: string) => boolean): Signal =>
    paths.some(fn) ? "present" : truncated ? "unknown" : "absent";
  return {
    readme: detect((p) => /^readme(?:\.[^/]+)?$/i.test(p)),
    tests: detect((p) => /(^|\/)(__tests__|tests?|spec)(\/|\.)|\.(test|spec)\.[^/]+$/i.test(p)),
    ci: detect((p) => /^\.github\/workflows\/[^/]+\.ya?ml$/i.test(p)),
  };
}