import { writeFileSync, existsSync } from "fs";

/**
 * Repos that carry my work but live under an organisation rather than my user
 * account. A profile-only sum missed every one of these, so the "stars earned"
 * figure undercounted by the bulk of the project's actual traction.
 * Add an org here when a project moves to one.
 */
const ORGS = ["backbencher-hq"];

async function main() {
  const token = process.env.GITHUB_TOKEN;
  const headers = {
    Accept: "application/vnd.github.v3+json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const sources = [
    `https://api.github.com/users/ishaq2321/repos?per_page=100`,
    ...ORGS.map((org) => `https://api.github.com/orgs/${org}/repos?per_page=100`),
  ];

  const [userRes, ...repoResponses] = await Promise.all([
    fetch("https://api.github.com/users/ishaq2321", { headers }),
    ...sources.map((url) => fetch(url, { headers })),
  ]);

  if (!userRes.ok) throw new Error(`GitHub user: ${userRes.status}`);

  const user = await userRes.json();

  // A failing org is not fatal: the account's own repos still count, and one
  // unreachable org must not zero out the whole figure.
  const repos = [];
  for (const [i, res] of repoResponses.entries()) {
    if (!res.ok) {
      console.warn(`  skipping ${sources[i]}: HTTP ${res.status}`);
      continue;
    }
    const page = await res.json();
    if (Array.isArray(page)) repos.push(...page);
  }

  const owned = repos.filter((r) => !r.fork);
  const totalStars = owned.reduce((sum, r) => sum + (r.stargazers_count ?? 0), 0);

  const starBreakdown = owned
    .filter((r) => (r.stargazers_count ?? 0) > 0)
    .map((r) => ({ name: r.name, stars: r.stargazers_count }))
    .sort((a, b) => b.stars - a.stars);

  const stats = {
    repos: user.public_repos,
    followers: user.followers,
    stars: totalStars,
    // How many repositories that star count was summed over, and which ones, so
    // the number on the page is auditable rather than a bare claim.
    starredRepos: starBreakdown.length,
    starBreakdown,
    updatedAt: new Date().toISOString(),
  };

  writeFileSync("public/github-stats.json", JSON.stringify(stats, null, 2));
  console.log(
    `GitHub stats → public/github-stats.json (${stats.repos} repos, ` +
      `${stats.stars} stars across ${stats.starredRepos} repositories)`,
  );
}

main().catch((err) => {
  console.error("Failed to fetch GitHub stats:", err.message);
  // Non-fatal: keep any existing snapshot so the build still succeeds offline.
  if (existsSync("public/github-stats.json")) {
    console.warn("Keeping existing public/github-stats.json snapshot.");
    process.exit(0);
  }
  writeFileSync(
    "public/github-stats.json",
    JSON.stringify({ repos: 0, followers: 0, stars: 0, updatedAt: new Date().toISOString() }, null, 2),
  );
  console.warn("Wrote empty public/github-stats.json placeholder.");
  process.exit(0);
});
