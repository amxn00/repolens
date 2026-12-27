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
    await expect(page.locator(".demo-note")).toContainText("fictional sample portfolio");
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
    await page.getByRole("button", { name: "devflow", exact: true }).click();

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

  test("sorts repositories by stars and reflects the choice in the URL", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Main navigation" })
      .getByRole("button", { name: /repositories/i }).click();

    await page.getByRole("combobox", { name: "Sort repositories" }).click();
    await page.getByRole("option", { name: "Most stars" }).click();

    await expect(page).toHaveURL(/sort=stars/);
    await expect(page.locator(".repo-card .repo-name").first()).toHaveText("devflow");
  });

  test("exports the demo report as JSON", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Export report/ }).click();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Download JSON" }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe("repolens-alex-morgan-demo.json");
  });

  test("shows a recoverable message when GitHub cannot find a username", async ({ page }) => {
    await page.route("https://api.github.com/users/octocat", (route) =>
      route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ message: "Not Found" }),
      }),
    );

    await page.goto("/");
    await page.getByRole("textbox", { name: "GitHub username" }).fill("octocat");
    await page.getByRole("button", { name: "Analyze profile" }).click();

    await expect(page.getByRole("alert")).toContainText("Check the username");
    await expect(page.getByText("Demo mode")).toBeVisible();
    await expect(page.getByRole("button", { name: "Use demo" })).toBeVisible();
  });

  test("can cancel a live analysis while keeping the previous demo visible", async ({ page }) => {
    await page.route("https://api.github.com/users/octocat", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      try {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ login: "octocat" }),
        });
      } catch {
        // The browser request is expected to be aborted when the user cancels.
      }
    });

    await page.goto("/");
    await page.getByRole("textbox", { name: "GitHub username" }).fill("octocat");
    await page.getByRole("button", { name: "Analyze profile" }).click();
    await expect(page.locator(".loading-banner")).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();

    await expect(page.locator(".loading-banner")).toHaveCount(0);
    await expect(page.getByText("Demo mode")).toBeVisible();
  });

});
