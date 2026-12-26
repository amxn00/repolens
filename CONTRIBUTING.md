# Contributing to RepoLens

Thanks for your interest in improving RepoLens.

## Before you start

- Check existing issues and pull requests to avoid duplicate work.
- For a substantial change, open an issue first to discuss the approach.
- Keep changes focused and explain the user problem they solve.
- Never commit credentials, personal access tokens, private profile data, or generated secrets.

## Local setup

Requirements: Node.js 22+ and Bun 1.4.5+.

```sh
bun install --frozen-lockfile
bun run dev
```

## Verification

Run the same checks used by GitHub Actions before opening a pull request:

```sh
bun run typecheck
bun run test
bun run build
```

If a change affects behavior, add or update tests. For UI changes, check keyboard navigation, focus visibility, reduced-motion behavior, and narrow-screen layouts.

## Pull requests

Include:

- A concise description of the problem and solution.
- Screenshots or a short recording for visible UI changes.
- Tests and commands you ran, including any failures.
- Known limitations or follow-up work.

Be respectful, constructive, and specific in reviews. Thank you for helping make RepoLens better.
