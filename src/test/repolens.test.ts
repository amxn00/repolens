import { describe, expect, it } from "vitest";
import { createDemo } from "@/lib/demo";
import {
  ageDays,
  compactNumber,
  detectSignals,
  filterRepos,
  relativeDate,
  repositoriesCsv,
  scoreAnalysis,
  type Analysis,
  type Repository,
} from "@/lib/repolens";
import { validUsername } from "@/lib/github";
const now = new Date("2026-12-26T12:00:00Z");
const ago = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();
function perfect(): Analysis {
  const a = createDemo();
  a.fetchedAt = now.toISOString();
  a.profile.avatar_url = "https://avatars.githubusercontent.com/u/123";
  const r: Repository = {
    ...a.repositories[0]!,
    pushed_at: ago(10),
    readme: "present",
    tests: "present",
    ci: "present",
    license: { spdx_id: "MIT", name: "MIT" },
    topics: ["typescript"],
    homepage: "https://example.org",
    description: "A project",
    fork: false,
    archived: false,
    inspected: true,
  };
  return { ...a, repositories: [r] };
}
describe("Transparent portfolio scoring", () => {
  it("awards exactly 100 for all documented observable signals", () => {
    expect(scoreAnalysis(perfect()).total).toBe(100);
  });
  it("gives a nonempty bio eight points", () => {
    const a = perfect();
    a.profile.bio = "";
    expect(scoreAnalysis(a).parts[0]?.earned).toBe(12);
  });
  it("gives the available non-identicon avatar four points", () => {
    const a = perfect();
    a.profile.avatar_url = "";
    expect(scoreAnalysis(a).parts[0]?.earned).toBe(16);
    a.profile.avatar_url = "https://example.org/identicon";
    expect(scoreAnalysis(a).parts[0]?.earned).toBe(16);
  });
  it("gives a detected profile README eight points", () => {
    const a = perfect();
    a.profileReadme = "absent";
    expect(scoreAnalysis(a).parts[0]?.earned).toBe(12);
  });
  it("averages descriptions and README presence across eligible repositories", () => {
    const a = perfect();
    a.repositories.push({ ...a.repositories[0]!, id: 2, description: null, readme: "absent" });
    expect(scoreAnalysis(a).parts[1]?.earned).toBe(13);
  });
  it("awards ten for topics and five for a homepage", () => {
    const a = perfect();
    a.repositories[0]!.homepage = null;
    expect(scoreAnalysis(a).parts[2]?.earned).toBe(10);
    a.repositories[0]!.topics = [];
    expect(scoreAnalysis(a).parts[2]?.earned).toBe(0);
  });
  it("awards license ten, test signals eight and workflow signals seven", () => {
    const a = perfect();
    a.repositories[0]!.ci = "absent";
    expect(scoreAnalysis(a).parts[3]?.earned).toBe(18);
    a.repositories[0]!.tests = "absent";
    expect(scoreAnalysis(a).parts[3]?.earned).toBe(10);
    a.repositories[0]!.license = null;
    expect(scoreAnalysis(a).parts[3]?.earned).toBe(0);
  });
  it("does not treat NOASSERTION as a recognized license", () => {
    const a = perfect();
    a.repositories[0]!.license = { spdx_id: "NOASSERTION", name: "Other" };
    expect(scoreAnalysis(a).parts[3]?.earned).toBe(15);
  });
  it("unknown checks receive zero rather than pretending detection", () => {
    const a = perfect();
    Object.assign(a.repositories[0]!, {
      readme: "unknown",
      tests: "unknown",
      ci: "unknown",
      inspected: false,
    });
    expect(scoreAnalysis(a).parts[1]?.earned).toBe(10);
    expect(scoreAnalysis(a).parts[3]?.earned).toBe(10);
    expect(scoreAnalysis(a).inspected).toBe(0);
  });
  it("uses exact 180 and 365 day recency boundaries", () => {
    const a = perfect();
    for (const [days, earned] of [
      [180, 15],
      [181, 8],
      [365, 8],
      [366, 0],
    ]) {
      a.repositories[0]!.pushed_at = ago(days!);
      expect(scoreAnalysis(a).parts[4]?.earned).toBe(earned);
    }
  });
  it("excludes forks and archived projects from scoring", () => {
    const a = perfect();
    a.repositories.push(
      { ...a.repositories[0]!, id: 2, fork: true, description: null, readme: "absent" },
      { ...a.repositories[0]!, id: 3, archived: true, tests: "absent" },
    );
    expect(scoreAnalysis(a).total).toBe(100);
    expect(scoreAnalysis(a).eligible).toBe(1);
  });
  it("does not award repository points when there are no eligible repositories", () => {
    const a = perfect();
    a.repositories = [];
    expect(scoreAnalysis(a).total).toBe(20);
    expect(scoreAnalysis(a).recommendations.length).toBe(0);
  });
  it("stars and followers do not change the score", () => {
    const a = perfect();
    const previous = scoreAnalysis(a).total;
    a.profile.followers = 100000;
    a.repositories[0]!.stargazers_count = 100000;
    expect(scoreAnalysis(a).total).toBe(previous);
  });
  it("recommends actions for missing README, topics, license and test/CI signals", () => {
    const a = perfect();
    Object.assign(a.repositories[0]!, {
      readme: "absent",
      topics: [],
      license: null,
      tests: "absent",
      ci: "absent",
    });
    const titles = scoreAnalysis(a).recommendations.map((r) => r.title);
    expect(titles).toContain("Give your projects a clear starting point");
    expect(titles).toContain("Make your work easier to discover");
    expect(titles).toContain("Clarify how others can use your code");
    expect(titles).toContain("Show that your projects are reliable");
  });
});
describe("Signal detection", () => {
  it("detects root readme, test paths and workflow files", () => {
    expect(
      detectSignals(["README.md", "src/__tests__/unit.ts", ".github/workflows/ci.yaml"]),
    ).toEqual({ readme: "present", tests: "present", ci: "present" });
  });
  it("does not mistake nested readme, workflow prose or arbitrary test substrings for signals", () => {
    expect(detectSignals(["docs/README.md", "latest.ts", ".github/workflows/readme.md"])).toEqual({
      readme: "absent",
      tests: "absent",
      ci: "absent",
    });
  });
  it("unknowns missing signals in a truncated tree but retains found signals", () => {
    expect(detectSignals(["src/math.spec.ts"], true)).toEqual({
      readme: "unknown",
      tests: "present",
      ci: "unknown",
    });
  });
});
describe("Formatting, filtering and exports", () => {
  it("formats short and compact numbers without filler", () => {
    expect(compactNumber(128)).toBe("128");
    expect(compactNumber(1000)).toBe("1k");
    expect(compactNumber(1250)).toBe("1.3k");
  });
  it("formats recent dates and guards invalid dates", () => {
    expect(relativeDate(ago(0), now)).toBe("today");
    expect(relativeDate(ago(1), now)).toBe("1 day ago");
    expect(relativeDate(ago(45), now)).toBe("1mo ago");
    expect(relativeDate("bad", now)).toBe("Unknown date");
    expect(ageDays("bad", now)).toBe(Infinity);
  });
  it("combines case-insensitive search with language and sorts stars", () => {
    const a = createDemo();
    expect(
      filterRepos(a.repositories, "REACT", "TypeScript", "stars", true).map((r) => r.name),
    ).toEqual(["devflow", "codesnap"]);
    expect(filterRepos(a.repositories, "zzzz", "All", "name", true)).toHaveLength(0);
  });
  it("escapes quotes, commas and formula-like fields in CSV", () => {
    const a = perfect();
    a.repositories[0]!.description = '=SUM(1,2) "example"';
    const csv = repositoriesCsv(a.repositories);
    expect(csv).toContain('"\'=SUM(1,2) ""example"""');
    expect(csv).toContain("name,url".replace("name,url", '"name","url"'));
    expect(csv.split("\r\n")).toHaveLength(2);
  });
  it("accepts GitHub usernames but rejects URL paths and invalid hyphens", () => {
    expect(validUsername("octocat")).toBe(true);
    expect(validUsername("alex-morgan")).toBe(true);
    expect(validUsername("dev2026")).toBe(true);
    expect(validUsername("2dev")).toBe(true);
    expect(validUsername("dev-2")).toBe(true);
    for (const name of ["-alex", "alex-", "alex--morgan", "a/b", "", "a".repeat(40)])
      expect(validUsername(name)).toBe(false);
  });
});