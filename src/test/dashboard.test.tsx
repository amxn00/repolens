import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createDemo } from "@/lib/demo";
import { Dashboard } from "@/components/repolens/dashboard";
import type { DashboardSearch } from "@/components/repolens/dashboard";
import { fetchAnalysis } from "@/lib/github";

vi.mock("@/lib/github", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/github")>();
  return { ...actual, fetchAnalysis: vi.fn() };
});

const mockedFetchAnalysis = vi.mocked(fetchAnalysis);

function renderDashboard(search: DashboardSearch = {}) {
  const updateSearch = vi.fn();
  render(<Dashboard search={search} updateSearch={updateSearch} />);
  return { updateSearch };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("Dashboard interactions", () => {
  it("loads the clearly labeled demo workspace without a network request", async () => {
    renderDashboard();

    expect(await screen.findByText("Demo mode")).toBeInTheDocument();
    expect(screen.getByText(/fictional sample portfolio/i)).toBeInTheDocument();
    expect(mockedFetchAnalysis).not.toHaveBeenCalled();
  });

  it("updates the route state when a workspace section is selected", async () => {
    const { updateSearch } = renderDashboard();

    await screen.findByText("Demo mode");
    fireEvent.click(screen.getAllByRole("button", { name: /repositories/i })[0]!);

    expect(updateSearch).toHaveBeenCalledWith({ view: "repositories" });
  });

  it("submits a trimmed username and replaces the demo with live results", async () => {
    const live = createDemo();
    live.demo = false;
    live.profile.login = "octocat";
    mockedFetchAnalysis.mockResolvedValueOnce(live);
    const { updateSearch } = renderDashboard();

    await screen.findByText("Demo mode");
    fireEvent.change(screen.getByRole("textbox", { name: /github username/i }), {
      target: { value: "  octocat  " },
    });
    fireEvent.click(screen.getByRole("button", { name: /analyze profile/i }));

    await waitFor(() => expect(mockedFetchAnalysis).toHaveBeenCalledTimes(1));
    expect(mockedFetchAnalysis.mock.calls[0]?.[0]).toBe("octocat");
    expect(await screen.findByText("Live public data")).toBeInTheDocument();
    expect(updateSearch).toHaveBeenCalledWith({});
  });

  it("shows a recoverable error and keeps the demo available when analysis fails", async () => {
    mockedFetchAnalysis.mockRejectedValueOnce(new Error("GitHub rate limit reached"));
    renderDashboard();

    await screen.findByText("Demo mode");
    fireEvent.change(screen.getByRole("textbox", { name: /github username/i }), {
      target: { value: "octocat" },
    });
    fireEvent.click(screen.getByRole("button", { name: /analyze profile/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("GitHub rate limit reached");
    expect(screen.getByText("Demo mode")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /use demo/i })).toBeInTheDocument();
  });

  it("keeps repository filters represented in the route state", async () => {
    const { updateSearch } = renderDashboard({ view: "repositories" });

    await screen.findByText("Demo mode");
    fireEvent.change(screen.getByRole("textbox", { name: /search repositories/i }), {
      target: { value: "react" },
    });

    expect(updateSearch).toHaveBeenCalledWith(expect.objectContaining({ q: "react" }));
  });
});
