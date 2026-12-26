import {
  ArrowUpRight,
  BookOpen,
  Check,
  GitFork,
  Scale,
  Star,
  TestTubeDiagonal,
  Workflow,
  FolderGit2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { relativeDate, type Repository, type Signal } from "@/lib/repolens";
import { languageClass } from "./charts";
const signalLabel = (signal: Signal) =>
  signal === "present" ? "Detected" : signal === "absent" ? "Not detected" : "Not checked";
export function RepositoryCard({
  repo,
  demo,
  date,
}: {
  repo: Repository;
  demo: boolean;
  date: string;
}) {
  return (
    <Dialog>
      <article className="repo-card">
        <div className="repo-title">
          <FolderGit2 size={18} />
          <DialogTrigger asChild>
            <button className="repo-name">{repo.name}</button>
          </DialogTrigger>
          <span className="tiny-badge">
            {repo.fork ? "Fork" : repo.archived ? "Archived" : "Public"}
          </span>
          <DialogTrigger asChild>
            <button className="icon-button repo-open" aria-label={`View details for ${repo.name}`}>
              <ArrowUpRight size={17} />
            </button>
          </DialogTrigger>
        </div>
        <p className="repo-description">
          {repo.description ||
            "No description yet. A short introduction makes this project easier to understand."}
        </p>
        <div className="repo-topics">
          {repo.topics.length ? (
            repo.topics.slice(0, 3).map((topic) => <span key={topic}>{topic}</span>)
          ) : (
            <span className="no-topics">No topics added</span>
          )}
        </div>
        <div className="repo-numbers">
          <span>
            <i className={`language-dot ${languageClass(repo.language)}`} />
            {repo.language ?? "Other"}
          </span>
          <span>
            <Star size={13} />
            {repo.stargazers_count}
          </span>
          <span>
            <GitFork size={13} />
            {repo.forks_count}
          </span>
          <span className="repo-updated">{relativeDate(repo.pushed_at, new Date(date))}</span>
        </div>
        <div className="repo-signals">
          <span className={repo.readme === "present" ? "signal-good" : "signal-muted"}>
            <BookOpen size={12} />
            {repo.readme === "present"
              ? "README"
              : repo.readme === "absent"
                ? "No README"
                : "README unknown"}
          </span>
          <span className={repo.license ? "signal-good" : "signal-muted"}>
            <Scale size={12} />
            {repo.license?.spdx_id ?? "No license"}
          </span>
          <span className={repo.tests === "present" ? "signal-good" : "signal-muted"}>
            <TestTubeDiagonal size={12} />
            {repo.tests === "present"
              ? "Tests"
              : "Tests " + (repo.tests === "unknown" ? "unknown" : "not detected")}
          </span>
          {repo.ci === "present" && (
            <span className="signal-good">
              <Workflow size={12} />
              CI
            </span>
          )}
        </div>
      </article>
      <DialogContent className="repo-dialog">
        <DialogTitle className="detail-title">{repo.name}</DialogTitle>
        <DialogDescription>{repo.description || "No repository description."}</DialogDescription>
        {demo && (
          <div className="demo-note">Fictional sample repository · not a real GitHub project</div>
        )}
        <div className="detail-grid">
          {[
            ["README", signalLabel(repo.readme)],
            ["Test file signals", signalLabel(repo.tests)],
            ["CI workflow files", signalLabel(repo.ci)],
            ["License", repo.license?.name ?? "Not detected"],
            ["Primary language", repo.language ?? "Not specified"],
            ["Last pushed", relativeDate(repo.pushed_at, new Date(date))],
          ].map(([label, value]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <p className="detail-note">
          Tests and CI are inferred from file paths on the default branch. Their presence does not
          mean they pass. README content, code quality, and private activity are not evaluated.
        </p>
        {repo.topics.length > 0 && (
          <div className="repo-topics">
            {repo.topics.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
        )}
        {!demo && (
          <a className="button primary" href={repo.html_url} target="_blank" rel="noreferrer">
            Open on GitHub <ArrowUpRight size={15} />
          </a>
        )}
      </DialogContent>
    </Dialog>
  );
}