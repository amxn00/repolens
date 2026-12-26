import type { Repository } from "@/lib/repolens";
import { ageDays } from "@/lib/repolens";
export const languageClass = (language: string | null) =>
  language === "TypeScript"
    ? "lang-typescript"
    : language === "JavaScript"
      ? "lang-javascript"
      : language === "Python"
        ? "lang-python"
        : language === "Markdown"
          ? "lang-markdown"
          : "lang-other";
export function LanguageChart({ repositories }: { repositories: Repository[] }) {
  const counts = new Map<string, number>();
  for (const r of repositories)
    counts.set(r.language ?? "Other", (counts.get(r.language ?? "Other") ?? 0) + 1);
  const entries = [...counts].sort((a, b) => b[1] - a[1]);
  const total = repositories.length;
  let offset = 0;
  return (
    <div className="language-chart">
      <div
        className="donut"
        role="img"
        aria-label={`Repository primary languages: ${entries.map(([l, n]) => `${l} ${n}`).join(", ") || "no repositories"}`}
      >
        <svg viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="46" className="ring-track" />
          {entries.map(([language, n]) => {
            const length = (n / (total || 1)) * 289;
            const start = offset;
            offset += length;
            return (
              <circle
                key={language}
                cx="60"
                cy="60"
                r="46"
                className={languageClass(language)}
                fill="none"
                strokeWidth="13"
                strokeDasharray={`${Math.max(0, length - 3)} ${289 - length + 3}`}
                strokeDashoffset={-start}
                transform="rotate(-90 60 60)"
              />
            );
          })}
        </svg>
        <div className="donut-label">
          <strong>{entries.length}</strong>
          <span>languages</span>
        </div>
      </div>
      <div className="language-legend">
        {entries.map(([language, n]) => (
          <div key={language}>
            <span>
              <i className={`language-dot ${languageClass(language)}`} />
              {language}
            </span>
            <span>{Math.round((n / (total || 1)) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export function ActivityChart({
  repositories,
  date,
}: {
  repositories: Repository[];
  date: string;
}) {
  const now = new Date(date);
  const groups = [
    { label: "0–30d", min: 0, max: 30 },
    { label: "31–90d", min: 30, max: 90 },
    { label: "91–180d", min: 90, max: 180 },
    { label: "181–365d", min: 180, max: 365 },
    { label: "1y+", min: 365, max: Infinity },
  ];
  const counts = groups.map(
    (g) =>
      repositories.filter((r) => {
        const age = ageDays(r.pushed_at, now);
        return (age > g.min && age <= g.max) || (g.min === 0 && age === 0);
      }).length,
  );
  const max = Math.max(1, ...counts);
  return (
    <div
      className="activity-chart"
      role="img"
      aria-label={`Last repository push: ${groups.map((g, i) => `${g.label}: ${counts[i]} repositories`).join(", ")}`}
    >
      <div className="activity-bars">
        {groups.map((g, i) => (
          <div key={g.label}>
            <span className="bar-count">{counts[i]}</span>
            <div className="bar-slot">
              <div
                className={`activity-bar bar-${i}`}
                style={{ height: `${((counts[i] ?? 0) / max) * 100}%` }}
              />
            </div>
            <span className="bar-label">{g.label}</span>
          </div>
        ))}
      </div>
      <p>Repositories by their most recent push · not a contribution graph</p>
    </div>
  );
}