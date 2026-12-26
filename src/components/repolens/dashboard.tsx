import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Code2,
  Download,
  ExternalLink,
  FolderGit2,
  Github,
  GitFork,
  Globe,
  Info,
  LayoutDashboard,
  ListFilter,
  LoaderCircle,
  MapPin,
  PanelLeftClose,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Terminal,
  Users,
  X,
} from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import {
  compactNumber,
  downloadReport,
  filterRepos,
  scoreAnalysis,
  type Analysis,
} from "@/lib/repolens";
import { fetchAnalysis } from "@/lib/github";
import { createDemo } from "@/lib/demo";
import { ActivityChart, LanguageChart } from "./charts";
import { RepositoryCard } from "./repository-card";
export interface DashboardSearch {
  q?: string;
  language?: string;
  sort?: string;
  view?: string;
}
export function Dashboard({
  search,
  updateSearch,
}: {
  search: DashboardSearch;
  updateSearch: (next: DashboardSearch) => void;
}) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [hideForks, setHideForks] = useState(true);
  const [compact, setCompact] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    setAnalysis(createDemo());
    setHydrated(true);
    try {
      const prefs = JSON.parse(localStorage.getItem("repolens-preferences") ?? "{}") as {
        hideForks?: boolean;
        compact?: boolean;
      };
      setHideForks(prefs.hideForks ?? true);
      setCompact(prefs.compact ?? false);
    } catch {
      /* Storage is optional. */
    }
    return () => abort.current?.abort();
  }, []);
  function preference(key: "hideForks" | "compact", value: boolean) {
    if (key === "hideForks") setHideForks(value);
    else setCompact(value);
    try {
      localStorage.setItem(
        "repolens-preferences",
        JSON.stringify({ hideForks, compact, [key]: value }),
      );
    } catch {
      /* Disabled storage does not prevent use. */
    }
  }
  async function analyze() {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setLoading(true);
    setError("");
    try {
      const result = await fetchAnalysis(username.trim(), controller.signal, setProgress);
      if (!controller.signal.aborted) {
        setAnalysis(result);
        updateSearch({});
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof Error
            ? e.message
            : "Could not reach GitHub. Check your connection and try again.",
        );
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  function demo() {
    abort.current?.abort();
    setLoading(false);
    setError("");
    setAnalysis(createDemo());
    updateSearch({});
  }
  const score = analysis ? scoreAnalysis(analysis) : null;
  const repositories = analysis?.repositories ?? [];
  const view = ["overview", "repositories", "insights"].includes(search.view ?? "")
    ? search.view
    : "overview";
  const filtered = filterRepos(
    repositories,
    search.q ?? "",
    search.language ?? "All",
    search.sort ?? "updated",
    hideForks,
  );
  const languages = [...new Set(repositories.map((r) => r.language ?? "Other"))].sort();
  const stats = [
    {
      label: "Public repositories",
      value: analysis?.profile.public_repos ?? 0,
      icon: FolderGit2,
      foot: `${repositories.filter((r) => !r.fork).length} original · ${repositories.filter((r) => r.fork).length} forks`,
      className: "metric-violet",
    },
    {
      label: "Total stars",
      value: repositories.reduce((n, r) => n + r.stargazers_count, 0),
      icon: Star,
      foot: "Across loaded repositories",
      className: "metric-amber",
    },
    {
      label: "Total forks",
      value: repositories.reduce((n, r) => n + r.forks_count, 0),
      icon: GitFork,
      foot: "Across loaded repositories",
      className: "metric-blue",
    },
    {
      label: "Followers",
      value: analysis?.profile.followers ?? 0,
      icon: Users,
      foot: `Following ${analysis?.profile.following ?? 0} developers`,
      className: "metric-green",
    },
  ];
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <aside className="sidebar">
        <a href="/" className="brand">
          <div className="brand-icon">
            <Code2 size={22} />
          </div>
          <span>
            Repo<span className="brand-light">Lens</span>
            <small>GITHUB PORTFOLIO ANALYZER</small>
          </span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {[
            { id: "overview", label: "Overview", icon: LayoutDashboard },
            { id: "repositories", label: "Repositories", icon: FolderGit2 },
            { id: "insights", label: "Portfolio insights", icon: Sparkles },
          ].map((item) => (
            <button
              key={item.id}
              className={`nav-item ${view === item.id ? "active" : ""}`}
              onClick={() => updateSearch({ ...search, view: item.id })}
              aria-current={view === item.id ? "page" : undefined}
            >
              <item.icon size={17} />
              <span>{item.label}</span>
              {item.id === "repositories" && <small>{repositories.length}</small>}
            </button>
          ))}
        </nav>
        <div className="sidebar-divider" />
        <div className="workspace-label">RESOURCES</div>
        <Methodology
          trigger={
            <button className="nav-item">
              <BookOpen size={17} />
              Scoring methodology
            </button>
          }
        />
        <Dialog>
          <DialogTrigger asChild>
            <button className="nav-item">
              <Settings2 size={17} />
              Preferences
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>Make RepoLens yours</DialogTitle>
            <DialogDescription>
              Preferences stay in this browser. Profile data is not saved.
            </DialogDescription>
            <label className="preference">
              <span>
                Hide forked repositories<small>This only changes the list, not the score.</small>
              </span>
              <Switch checked={hideForks} onCheckedChange={(v) => preference("hideForks", v)} />
            </label>
            <label className="preference">
              <span>
                Compact repository cards<small>See more projects at a glance.</small>
              </span>
              <Switch checked={compact} onCheckedChange={(v) => preference("compact", v)} />
            </label>
          </DialogContent>
        </Dialog>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon">
              <Terminal size={17} />
            </div>
            <strong>Your code tells a story.</strong>
            <p>Make it a good one. Turn your GitHub into a portfolio that stands out.</p>
            <button onClick={() => updateSearch({ ...search, view: "insights" })}>
              Explore your insights <ArrowRight size={14} />
            </button>
          </div>
          <div className="sidebar-status">
            <span className="status-dot" />
            Public data. Private by design.<small>RepoLens v1.0</small>
          </div>
        </div>
      </aside>
      <div className="main-wrapper">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span>/</span>
            <strong>
              {view === "repositories"
                ? "Repositories"
                : view === "insights"
                  ? "Portfolio insights"
                  : "Overview"}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="public-tag">
              <Globe size={13} />
              Public GitHub data
            </span>
            <Methodology
              trigger={
                <button className="icon-button" aria-label="About RepoLens">
                  <CircleHelp size={18} />
                </button>
              }
            />
            <div className="mini-avatar">RL</div>
          </div>
        </header>
        <nav className="mobile-nav" aria-label="Mobile workspace navigation">
          {[
            { id: "overview", label: "Overview", icon: LayoutDashboard },
            { id: "repositories", label: "Repositories", icon: FolderGit2 },
            { id: "insights", label: "Insights", icon: Sparkles },
          ].map((item) => (
            <button
              key={item.id}
              className={view === item.id ? "active" : ""}
              aria-current={view === item.id ? "page" : undefined}
              onClick={() => updateSearch({ ...search, view: item.id })}
            >
              <item.icon size={14} />
              {item.label}
            </button>
          ))}
          <Dialog>
            <DialogTrigger asChild>
              <button aria-label="Mobile preferences">
                <Settings2 size={15} />
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Local preferences</DialogTitle>
              <DialogDescription>
                Only preferences stay in this browser. Your analysis is not saved.
              </DialogDescription>
              <label className="preference">
                <span>Hide forked repositories</span>
                <Switch checked={hideForks} onCheckedChange={(v) => preference("hideForks", v)} />
              </label>
              <label className="preference">
                <span>Compact repository cards</span>
                <Switch checked={compact} onCheckedChange={(v) => preference("compact", v)} />
              </label>
            </DialogContent>
          </Dialog>
        </nav>
        <main id="main">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span />A CLEARER VIEW OF YOUR CODE
              </div>
              <h1>
                {view === "repositories"
                  ? "Your project collection"
                  : view === "insights"
                    ? "Small changes. Stronger portfolio."
                    : "Your GitHub, in perspective."}
              </h1>
              <p>Discover what your portfolio says about you — and what it could say next.</p>
            </div>
            <span className="heading-badge">
              <Sparkles size={13} />
              Built for your next chapter
            </span>
          </div>
          <section className="analyzer-panel" aria-label="Analyze a GitHub profile">
            <div className="analyzer-label">
              <Github size={19} />
              <div>
                <strong>Let’s take a look at your GitHub</strong>
                <p>A public username is all you need. No sign-in. No token.</p>
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void analyze();
              }}
            >
              <div className="username-input">
                <span>github.com /</span>
                <input
                  aria-label="GitHub username"
                  placeholder="Enter a GitHub username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={39}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              <button className="button primary" type="submit" disabled={loading || !hydrated}>
                {loading ? <LoaderCircle className="spin" size={16} /> : <Search size={16} />}{" "}
                {loading ? "Analyzing…" : "Analyze profile"}
                {!loading && <ArrowRight size={15} />}
              </button>
            </form>
            <div className="analyzer-foot">
              <span>
                <ShieldCheck size={12} />
                Only public data. Nothing stored on our servers.
              </span>
              <button onClick={demo} disabled={!hydrated}>
                Just exploring?{" "}
                <strong>
                  Try the demo <ArrowUpRight size={12} />
                </strong>
              </button>
            </div>
          </section>
          {error && (
            <div className="error-banner" role="alert">
              <Info size={18} />
              <div>
                <strong>We couldn’t finish this analysis</strong>
                <p>{error}</p>
              </div>
              <button onClick={() => void analyze()} className="button">
                Retry
              </button>
              <button onClick={demo} className="button">
                Use demo
              </button>
            </div>
          )}
          {loading && (
            <div className="loading-banner" role="status">
              <LoaderCircle size={17} className="spin" />
              <span>
                {progress || "Connecting to GitHub…"} Previous results remain visible below.
              </span>
              <button
                className="text-button"
                onClick={() => {
                  abort.current?.abort();
                  setLoading(false);
                }}
              >
                Cancel
              </button>
            </div>
          )}
          {!analysis ? (
            <div className="initial-loading" role="status">
              <LoaderCircle className="spin" />
              Preparing your workspace…
            </div>
          ) : (
            <>
              <div className="results-heading">
                <div>
                  <span className="section-kicker">PORTFOLIO SNAPSHOT</span>
                  {analysis.demo ? (
                    <span className="demo-badge">Demo mode</span>
                  ) : (
                    <span className="live-badge">Live public data</span>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="button export-button">
                      <Download size={14} />
                      Export report
                      <ChevronDown size={13} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => downloadReport(analysis, "json")}>
                      Download JSON
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => downloadReport(analysis, "csv")}>
                      Download CSV
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              {analysis.demo && (
                <div className="demo-note">
                  <Info size={13} />
                  <span>
                    You’re exploring a fictional sample portfolio. Enter a username above to analyze
                    real public data.
                  </span>
                </div>
              )}
              <section className="profile-card" aria-label="GitHub profile">
                <div className="profile-main">
                  {analysis.profile.avatar_url && !analysis.demo ? (
                    <img
                      className="profile-avatar"
                      src={analysis.profile.avatar_url}
                      alt={`${analysis.profile.login}'s GitHub avatar`}
                      width={76}
                      height={76}
                      fetchPriority="high"
                    />
                  ) : (
                    <div
                      className="profile-avatar sample-avatar"
                      aria-label="Fictional demo avatar"
                    >
                      am
                      <span />
                    </div>
                  )}
                  <div className="profile-info">
                    <h2>
                      {analysis.profile.name ?? analysis.profile.login}
                      <span className="profile-badge">
                        {analysis.demo ? "Sample developer" : "GitHub developer"}
                      </span>
                    </h2>
                    <span className="profile-handle">@{analysis.profile.login}</span>
                    <p>{analysis.profile.bio || "No bio added yet. Your story starts here."}</p>
                    <div className="profile-links">
                      {analysis.profile.location && (
                        <span>
                          <MapPin size={13} />
                          {analysis.profile.location}
                        </span>
                      )}
                      <span>
                        <Github size={13} />
                        Joined {new Date(analysis.profile.created_at).getFullYear()}
                      </span>
                    </div>
                  </div>
                </div>
                {!analysis.demo ? (
                  <a
                    href={analysis.profile.html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="button profile-github"
                  >
                    View on GitHub <ArrowUpRight size={14} />
                  </a>
                ) : (
                  <div className="profile-demo-status">
                    <span className="status-dot" />
                    Fictional sample<span>Not a real GitHub account</span>
                  </div>
                )}
              </section>
              <section className="metrics-grid" aria-label="Profile metrics">
                {stats.map((stat) => (
                  <div key={stat.label} className="metric-card">
                    <div className="metric-head">
                      <span>{stat.label}</span>
                      <div className={`metric-icon ${stat.className}`}>
                        <stat.icon size={15} />
                      </div>
                    </div>
                    <strong>{compactNumber(stat.value)}</strong>
                    <small>{stat.foot}</small>
                  </div>
                ))}
              </section>
              {view !== "repositories" && score && (
                <>
                  <section className="score-layout">
                    <div className="panel score-panel">
                      <div className="panel-heading">
                        <h2>
                          <Target size={17} />
                          Portfolio readiness
                        </h2>
                        <Methodology
                          trigger={
                            <button
                              className="icon-button"
                              aria-label="How the portfolio score is calculated"
                            >
                              <Info size={15} />
                            </button>
                          }
                        />
                      </div>
                      <div className="score-body">
                        <div
                          className="score-ring"
                          role="img"
                          aria-label={`Portfolio readiness score ${score.total} out of 100`}
                        >
                          <svg viewBox="0 0 160 160">
                            <circle cx="80" cy="80" r="67" className="ring-track" />
                            <circle
                              cx="80"
                              cy="80"
                              r="67"
                              className="ring-progress"
                              strokeDasharray={`${(score.total / 100) * 421} 421`}
                              transform="rotate(-90 80 80)"
                            />
                          </svg>
                          <div>
                            <strong>
                              {score.total}
                              <small>/100</small>
                            </strong>
                            <span>
                              {score.total >= 80
                                ? "Strong foundation"
                                : score.total >= 60
                                  ? "Looking promising"
                                  : "Room to grow"}
                            </span>
                          </div>
                        </div>
                        <div className="score-summary">
                          <span className="score-pill">
                            <Sparkles size={12} />
                            {score.total >= 80
                              ? "Ready to shine"
                              : score.total >= 60
                                ? "On the right track"
                                : "Your next chapter starts here"}
                          </span>
                          <h3>
                            Your work has potential.
                            <br />
                            Let it show.
                          </h3>
                          <p>
                            A few thoughtful improvements can make your portfolio tell a stronger
                            story.
                          </p>
                          <button
                            onClick={() => updateSearch({ ...search, view: "insights" })}
                            className="text-button"
                          >
                            See your recommendations <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>
                      <div className="score-footer">
                        <ShieldCheck size={13} />
                        Evidence-based, not a hiring verdict.
                        <Methodology
                          trigger={
                            <button>
                              How we score <ArrowUpRight size={12} />
                            </button>
                          }
                        />
                      </div>
                    </div>
                    <div className="panel breakdown-panel">
                      <div className="panel-heading">
                        <h2>Score breakdown</h2>
                        <span className="muted-label">5 signals · 100 points</span>
                      </div>
                      <div className="breakdown">
                        {score.parts.map((part, i) => (
                          <div className="breakdown-row" key={part.name}>
                            <div>
                              <span>{part.name}</span>
                              <strong>
                                {part.earned}
                                <small> / {part.max}</small>
                              </strong>
                            </div>
                            <div className="progress-track">
                              <div
                                className={`progress-fill progress-${i}`}
                                style={{ width: `${(part.earned / part.max) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="coverage-note">
                        {score.inspected} of {score.eligible} eligible projects inspected · unknown
                        signals earn no credit
                      </p>
                    </div>
                  </section>
                  {view === "overview" && (
                    <section className="charts-layout">
                      <div className="panel">
                        <div className="panel-heading">
                          <h2>
                            <Code2 size={16} />
                            Language mix
                          </h2>
                          <span className="muted-label">By repository count</span>
                        </div>
                        <LanguageChart repositories={repositories} />
                      </div>
                      <div className="panel">
                        <div className="panel-heading">
                          <h2>
                            <Activity size={16} />
                            Project recency
                          </h2>
                          <span className="muted-label">Last push</span>
                        </div>
                        <ActivityChart repositories={repositories} date={analysis.fetchedAt} />
                      </div>
                    </section>
                  )}
                  <section className="recommendations-section">
                    <div className="section-heading">
                      <div>
                        <h2>
                          <Sparkles size={17} />A stronger portfolio starts here
                        </h2>
                        <p>Practical next steps, based on what we can see.</p>
                      </div>
                      <span className="recommendation-count">
                        {score.recommendations.length} opportunities
                      </span>
                    </div>
                    <div className="recommendations-grid">
                      {(view === "insights"
                        ? score.recommendations
                        : score.recommendations.slice(0, 3)
                      ).map((r, i) => (
                        <div className="recommendation-card" key={r.title}>
                          <span className="recommendation-icon">
                            {i === 0 ? (
                              <BookOpen size={17} />
                            ) : i === 1 ? (
                              <ListFilter size={17} />
                            ) : (
                              <ShieldCheck size={17} />
                            )}
                          </span>
                          <span className="recommendation-category">{r.category}</span>
                          <h3>{r.title}</h3>
                          <p>{r.detail}</p>
                          <span className="recommendation-action">
                            A worthwhile next step <ArrowUpRight size={12} />
                          </span>
                        </div>
                      ))}
                    </div>
                    {score.recommendations.length === 0 && (
                      <div className="empty-state">
                        <Check size={24} />
                        <h3>No missing detectable signals</h3>
                        <p>
                          Keep improving project quality. A high score is not a guarantee of job
                          readiness.
                        </p>
                      </div>
                    )}
                  </section>
                </>
              )}
              {view !== "insights" && (
                <section className={`repositories-section ${compact ? "compact-repos" : ""}`}>
                  <div className="section-heading">
                    <div>
                      <h2>
                        <FolderGit2 size={18} />
                        Repositories <span className="count-badge">{repositories.length}</span>
                      </h2>
                      <p>
                        The projects that make up your developer story. No pinned-repository claims.
                      </p>
                    </div>
                    <label className="fork-toggle">
                      <Switch
                        checked={hideForks}
                        onCheckedChange={(v) => preference("hideForks", v)}
                      />
                      Hide forks
                    </label>
                  </div>
                  <div className="repo-toolbar">
                    <div className="repo-search">
                      <Search size={16} />
                      <input
                        aria-label="Search repositories"
                        placeholder="Search repositories…"
                        value={search.q ?? ""}
                        onChange={(e) => updateSearch({ ...search, q: e.target.value })}
                      />
                      {search.q && (
                        <button
                          className="icon-button"
                          aria-label="Clear repository search"
                          onClick={() => updateSearch({ ...search, q: "" })}
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                    <Select
                      value={search.language ?? "All"}
                      onValueChange={(v) => updateSearch({ ...search, language: v })}
                    >
                      <SelectTrigger aria-label="Filter by language" className="filter-select">
                        <Code2 size={14} />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All">All languages</SelectItem>
                        {languages.map((l) => (
                          <SelectItem value={l} key={l}>
                            {l}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={
                        ["updated", "stars", "name"].includes(search.sort ?? "")
                          ? (search.sort ?? "updated")
                          : "updated"
                      }
                      onValueChange={(v) => updateSearch({ ...search, sort: v })}
                    >
                      <SelectTrigger aria-label="Sort repositories" className="sort-select">
                        <ListFilter size={14} />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="updated">Recently pushed</SelectItem>
                        <SelectItem value="stars">Most stars</SelectItem>
                        <SelectItem value="name">Name A–Z</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="repo-list-meta">
                    <span>
                      Showing {filtered.length} of {repositories.length} repositories
                    </span>
                    <span>Default branch signals only</span>
                  </div>
                  {filtered.length ? (
                    <div className="repo-grid">
                      {filtered.map((repo) => (
                        <RepositoryCard
                          key={repo.id}
                          repo={repo}
                          demo={analysis.demo}
                          date={analysis.fetchedAt}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <FolderGit2 size={28} />
                      <h3>
                        {repositories.length
                          ? "No projects match your filters"
                          : "No public repositories yet"}
                      </h3>
                      <p>
                        {repositories.length
                          ? "Try another search or language to find your next project."
                          : "Only publicly visible repositories appear here. Private projects are never accessed."}
                      </p>
                      {repositories.length > 0 && (
                        <button
                          className="button"
                          onClick={() => updateSearch({ view: search.view ?? "overview" })}
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  )}
                </section>
              )}
              <section className="limits-panel">
                <Info size={17} />
                <div>
                  <strong>A little transparency goes a long way.</strong>
                  <p>
                    GitHub’s public API typically allows 60 unauthenticated requests per hour per
                    IP. We can only see public profiles and repositories — not private work, pinned
                    projects, or complete contribution history. File names suggest tests and CI;
                    they don’t prove quality.
                  </p>
                  {analysis.warnings.map((w) => (
                    <p key={w}>{w}</p>
                  ))}
                  {!analysis.demo && (
                    <p>
                      {analysis.remaining === null
                        ? "Quota information unavailable."
                        : `${analysis.remaining} GitHub requests remaining when last reported.`}{" "}
                      Analysis captured {new Date(analysis.fetchedAt).toLocaleString()}.
                    </p>
                  )}
                </div>
              </section>
            </>
          )}
          <footer>
            <span>
              <Code2 size={14} />
              RepoLens <span className="footer-dot">·</span> A clearer view. A stronger portfolio.
            </span>
            <span>Made for developers, moving forward.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
function Methodology({ trigger }: { trigger: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="methodology-dialog">
        <DialogTitle>Transparent by design</DialogTitle>
        <DialogDescription>
          A portfolio heuristic, not a code review or hiring prediction.
        </DialogDescription>
        <div className="methodology-content">
          <p>
            Only original, non-archived loaded repositories enter the score. Every coverage-based
            factor is averaged across those repositories. A repository with an unknown signal earns
            zero for that signal, conservatively lowering the score.
          </p>
          {[
            {
              name: "Profile identity · 20 points",
              body: "Non-empty bio: 8. Available non-identicon avatar URL: 4 (customization is not verifiable). README in the public username/username repository: 8.",
            },
            {
              name: "Documentation · 25 points",
              body: "Non-empty description coverage: 10. Root README file coverage: 15.",
            },
            {
              name: "Discoverability · 15 points",
              body: "At least one topic coverage: 10. Non-empty project homepage coverage: 5.",
            },
            {
              name: "Engineering signals · 25 points",
              body: "Recognized license coverage: 10. Test path or test/spec filename coverage: 8. YAML files in .github/workflows coverage: 7. Existence does not imply correctness or passing checks.",
            },
            {
              name: "Recent activity · 15 points",
              body: "Average credit per repository: last pushed within 180 days = 100%; within 365 days = 50%; older = 0%. This measures pushes, not your personal contributions.",
            },
          ].map((item) => (
            <div key={item.name}>
              <h3>{item.name}</h3>
              <p>{item.body}</p>
            </div>
          ))}
          <p>
            Each category is rounded to the nearest integer before summing. Stars and follower
            counts do not affect the score. Up to 300 repositories are loaded; default-branch file
            trees are inspected for up to 12 recently pushed eligible repositories plus the profile
            repository. Truncated or unavailable file checks remain unknown.
          </p>
          <p>
            No private repositories, pinned-repository information, README content analysis, or AI
            assessment is used. Demo results are fictional. Preferences stay in your browser; public
            data is fetched directly from GitHub.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}