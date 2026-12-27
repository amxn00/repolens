![CI](https://github.com/amxn00/repolens/actions/workflows/ci.yml/badge.svg)

# RepoLens

**Live app:** https://amxn00-repolens.lovable.app

RepoLens analyzes public GitHub profiles and repositories to assess portfolio readiness for students and early-career developers. Built with React 19, TypeScript, and TanStack Start. No token, sign-in, paid API, AI call, secret, or database is required.
## Features

- Public profile summary, public repository count, stars, forks, and followers.
- Search by name, description, or topics; filter by primary language; sort by push date, stars, or name.
- Accessible repository detail dialogs with explicit present, absent, and unknown file signals.
- Transparent readiness score, five category breakdowns, and actionable recommendations.
- Repository-count language donut and last-push distribution, explicitly not a contribution graph.
- Fictional demo mode, local-only preferences, JSON analysis and CSV repository exports.
- Loading progress, cancellation, validation, not-found, network and GitHub quota states.
- Dark interface, mobile layouts, keyboard focus, skip link, and reduced-motion support.

## Setup

Use Node.js 22+ and Bun 1.4.5+ (the committed `bun.lock` is the reproducible dependency source).

```sh
bun install --frozen-lockfile
npm run dev
```

Open the address printed by Vite. The Lovable preview runs on port 8080. Enter a public username and choose **Analyze profile**, or use the clearly labeled fictional demo that appears initially. Public requests are made directly from your browser to `https://api.github.com`; GitHub receives these requests and the usual connection information. Nothing is sent to a RepoLens database.

### Scripts

```sh
npm run typecheck   # native TypeScript compiler (tsgo), no emit
npm test            # Vitest, capped at two workers
npm run test:watch
npm run build       # production TanStack Start / Vite bundle
```

`npm install` is possible, but `bun install --frozen-lockfile` is recommended to match CI exactly. No environment variables are needed.

## Architecture

```text
src/routes/index.tsx              Home route, metadata, validated URL search state
src/routes/__root.tsx             Root shell and error boundaries
src/components/repolens/
  dashboard.tsx                   Analysis flow, views, local preferences, report export
  repository-card.tsx             Repository cards and accessible detail dialogs
  charts.tsx                      SVG language donut and last-push distribution
src/lib/
  github.ts                       Unauthenticated REST client, pagination, quota handling
  repolens.ts                     Domain types, scoring, signals, formatting, CSV/downloads
  demo.ts                         Explicitly fictional sample fixtures
src/test/repolens.test.ts          Scoring, detection, formatting, filtering, export tests
src/styles.css                    Semantic dark tokens and responsive styles
.github/workflows/ci.yml           Typecheck, tests, production build
```

All analysis data is held in memory. No profile results, username history, or reports are persisted. Only `hideForks` and `compact` preferences are stored under `repolens-preferences` in localStorage; blocked or corrupt storage is handled gracefully. Filter, sort, and view state live in URL search parameters. Clearing preferences does not affect GitHub. Repository views are scoped workspace views, not separate public content pages.

## GitHub REST behavior

Successful GitHub API GET responses are cached in memory for 60 seconds, so repeating an analysis in the same browser session can reuse profile, repository-list, and file-tree responses instead of spending the same unauthenticated API quota again. Cached values are cloned before use so one analysis cannot mutate another analysis's cached data. Failed responses are never cached, and a request whose abort signal is already cancelled is rejected before consulting the cache. The cache is session-local and is cleared when the page is reloaded; it does not persist usernames or analysis reports.

1. Validate a 1–39-character username with GitHub-style letter/number/single-hyphen rules.
2. Fetch `/users/{username}`.
3. Fetch `/users/{username}/repos?type=owner&sort=pushed&per_page=100&page=N`, up to three pages (300 repositories). If the reported public count exceeds the loaded count, disclose the cap.
4. Inspect recursive default-branch file trees at `/repos/{owner}/{repo}/git/trees/{branch}?recursive=1` for up to 12 most recently pushed original, non-archived repositories, plus the username-matching profile repository if necessary.
5. Inspect root README filenames, test path/filename conventions, and YAML workflow paths. A complete tree with no match means absent. An unavailable check or truncated tree with no match means unknown. A found signal remains present even in a truncated tree.
6. Stop checks when reported remaining quota is below three. File-check failures yield partial results and warnings; a profile or repository-list failure does not replace the previous successful analysis. Profile README is unknown when the profile repository may fall beyond the pagination cap.

Typically an analysis uses 3–17 requests, not counting pagination variations. GitHub usually permits 60 unauthenticated REST requests per hour per IP; secondary limits can also apply. The browser's network IP determines quota and may be shared. Header visibility, quota and reset information may vary. No token is offered or stored. Cancellation aborts current requests. No automatic polling or retry loop is used.

## Scoring methodology

The score is a **heuristic for observable portfolio presentation**, never a hiring decision, code-quality grade, or proof of engineering ability. Stars and followers do not influence it.

Eligible repositories are **loaded original, non-archived repositories**, including uninspected ones. For coverage terms, compute `matching eligible repositories / all eligible repositories`. Unknown signals count as zero, conservatively lowering the score. An empty eligible set earns zero repository-derived points. Each category is rounded to the nearest integer before summing, for a maximum of 100.

| Category            | Maximum | Rules                                                                                                                     |
| ------------------- | ------: | ------------------------------------------------------------------------------------------------------------------------- |
| Profile identity    |      20 | Nonempty bio 8; available non-identicon avatar URL 4; detected root README in public `{username}/{username}` repository 8 |
| Documentation       |      25 | Nonempty description coverage × 10; root README presence coverage × 15                                                    |
| Discoverability     |      15 | At least one topic coverage × 10; nonempty homepage coverage × 5                                                          |
| Engineering signals |      25 | Recognized license coverage × 10; detected test-path coverage × 8; detected CI workflow coverage × 7                      |
| Recent activity     |      15 | Average per-repository push-age credit × 15: ≤180 days = 1, 181–365 days = 0.5, >365 days = 0                             |

Avatar URLs do **not** establish a custom avatar; this limitation is displayed. A license with `NOASSERTION` does not earn recognized-license credit. Root README matching is case-insensitive and accepts `README` or `README.*`. Test signals use `test`, `tests`, `spec`, or `__tests__` path conventions and `.test.*` / `.spec.*` filenames. CI detection accepts `.github/workflows/*.yml` or `*.yaml` files. Signals do not execute code, validate workflows, analyze README content, or establish that tests pass. Homepage presence does not verify a deployed application. Push recency is repository activity, not necessarily this user's contribution.

UI score labels: 80+ “Strong foundation,” 60–79 “Looking promising,” below 60 “Room to grow.” These are descriptive labels, not outcome predictions. Missing presentation or engineering signals produce specific suggestions and repository names where appropriate.

## Limitations and honesty

- Public profiles and repositories only. No private repos, private contribution history, pinned repository information, or GraphQL data.
- No completeness guarantee for portfolios above 300 repositories or file checks outside the bounded sample.
- Primary language is GitHub metadata, not exact source-byte proportions; charts count repositories.
- No source-quality, security, collaborator, test-run, or personal authorship assessment.
- GitHub availability, quota, browser connectivity, CORS and response-header visibility can affect analysis.
- Empty repositories and inaccessible default branches may remain unknown rather than absent.
- Sample Alex Morgan and all sample repositories/metrics are fictional. The demo creates dates relative to the current session, with no real GitHub links. JSON exports include `demo: true` and sample warnings; demo filenames include `-demo`.
- Report exports cover loaded repositories, not just the current list filters. JSON includes evidence, warnings, capture time and scoring; CSV includes repository fields and signal labels. CSV cells are escaped and common spreadsheet formula prefixes are neutralized.

## Accessibility and verification

Radix dialogs/selects/menus provide focus handling and keyboard behavior. Controls are labeled, loading and errors use status/alert regions, charts have textual accessible summaries, and reduced-motion preferences disable effects. Tests assert score rules, boundary dates, exclusion rules, unknown signal handling, detection, CSV escaping and formatting. Browser checks should cover demo use, filtering/sorting, dialogs, downloads, live public responses and errors, mobile overflow, and keyboard navigation.

## Deployment

### Lovable

Preview the project, run verification, and use **Publish** in the Lovable editor. No secrets or Lovable Cloud are needed. Publishing deploys the TanStack Start web app; committing code alone does not publish it.

### External hosting

This project uses the Lovable TanStack Start Vite configuration with its Cloudflare-compatible server output, rather than a plain static SPA. The production build emits `dist/client`, `dist/server`, and a generated worker configuration. To deploy that output to your own Cloudflare account:

```sh
npm run typecheck
npm test
npm run build
npx nitro deploy --prebuilt
```

Authenticate with your Cloudflare account when the deployment tool requests it; those hosting credentials are not app secrets. The build also supports `npx vite preview` for local production preview. Keep the generated runtime/adapters intact; do not deploy only the client assets to a static host. For another hosting platform, configure its supported TanStack Start adapter first, then run the same typecheck/test/build commands in CI. No GitHub credentials are needed in any environment. External deployment is documented but was not executed against a hosting account.

GitHub Actions verifies every push and pull request using the committed Bun lockfile. It does not auto-deploy or need repository write permissions.