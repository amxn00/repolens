import { createFileRoute } from "@tanstack/react-router";
import { Dashboard, type DashboardSearch } from "@/components/repolens/dashboard";
export const Route = createFileRoute("/")({
  validateSearch: (raw: Record<string, unknown>): DashboardSearch => ({
    ...(typeof raw["q"] === "string" ? { q: raw["q"] } : {}),
    ...(typeof raw["language"] === "string" ? { language: raw["language"] } : {}),
    ...(typeof raw["sort"] === "string" ? { sort: raw["sort"] } : {}),
    ...(typeof raw["view"] === "string" ? { view: raw["view"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "RepoLens — Your GitHub, in perspective" },
      {
        name: "description",
        content:
          "A transparent public GitHub portfolio analyzer for students and early-career developers. Explore projects, readiness signals, and actionable recommendations.",
      },
      { property: "og:title", content: "RepoLens — Your GitHub, in perspective" },
      {
        property: "og:description",
        content: "Turn your public GitHub profile into a clearer, stronger developer portfolio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <Dashboard
      search={search}
      updateSearch={(next) => {
        void navigate({ to: ".", search: next, replace: true });
      }}
    />
  );
}