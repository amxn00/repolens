# Authentication and Google sign-in decision

RepoLens currently analyzes public GitHub profiles without creating user accounts or
persisting analysis data. The browser calls GitHub's unauthenticated public REST API;
the only saved values are two explicit display preferences in local storage.

For that reason, a login screen or Google sign-in is intentionally not shipped in
this release. A decorative OAuth button would not provide authentication, and adding
an identity provider without a user-owned feature would collect identity data without
a product need.

Before enabling Google sign-in, define the account-backed feature (for example,
cross-device saved reports), retention/deletion behavior, privacy notice, and account
recovery flow. Then configure a Google OAuth web client and a server-verified session
implementation. The OAuth client ID and session-signing secret must be supplied via
the deployment platform's secret/environment settings; never commit credentials or
trust a client-provided profile as proof of identity.

The current public-analysis flow must remain available without signing in.
