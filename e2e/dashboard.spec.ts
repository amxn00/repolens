import { expect, test } from "@playwright/test";

test.describe("RepoLens browser smoke tests", () => {
  test("loads the fictional demo without making GitHub API requests", async ({ page }) => {
    const githubRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().startsWith("https://api.github.com/")) githubRequests.push(request.url());
    });

    await page.goto("/");
    await expect(page.getByText("Demo mode")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your GitHub, in perspective." })).toBeVisible();
    await expect(page.getByText("You’re exploring a fictional sample portfolio.", { exact: true })).toBeVisible();
    expect(githubRequests).toHaveLength(0);
  });

  test("filters repositories and keeps the selected view in the URL", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Main navigation" })
      .getByRole("button", { name: /repositories/i }).click();

    await expect(page).toHaveURL(/view=repositories/);
    await expect(page.getByRole("heading", { name: "Your project collection" })).toBeVisible();

    await page.getByRole("textbox", { name: "Search repositories" }).fill("weatherly");
    await expect(page.getByText("Showing 1 of 8 repositories")).toBeVisible();
    await expect(page.getByRole("button", { name: "weatherly", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "devflow", exact: true })).toHaveCount(0);
  });

  test("opens repository details and closes them with Escape", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "devflow" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "devflow" })).toBeVisible();
    await expect(dialog.getByText(/Fictional sample repository/i)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("keeps mobile navigation usable at a narrow viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const mobileNavigation = page.getByRole("navigation", { name: "Mobile workspace navigation" });
    await expect(mobileNavigation).toBeVisible();
    await mobileNavigation.getByRole("button", { name: "Insights" }).click();

    await expect(page).toHaveURL(/view=insights/);
    await expect(page.getByRole("heading", { name: "Small changes. Stronger portfolio." })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
