const STARRED_REPOS = ["moonlight-server", "kraken", "cerver", "creeper"];
const HIDDEN_REPOS = ["velox0", "veloxzerror"];
const PINNED_REPOS = ["cerver"];

export function ghHeaders(env) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "velox0-cloudflare-pages",
  };
  if (env && env.GITHUB_API_KEY) {
    headers.Authorization = `Bearer ${env.GITHUB_API_KEY}`;
  }
  return headers;
}

export async function fetchRepos(env) {
  const res = await fetch(
    "https://api.github.com/users/Velox0/repos?per_page=100&sort=pushed&direction=desc",
    { headers: ghHeaders(env) },
  );
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const repos = await res.json();
  return repos
    .filter((r) => r.name !== r.owner.login && !HIDDEN_REPOS.includes(r.name))
    .map((r) => ({
      full_name: r.full_name,
      html_url: r.html_url,
      description: r.description,
      homepage: r.homepage || null,
      language: r.language,
      pushed_at: r.pushed_at,
      default_branch: r.default_branch,
      starred: STARRED_REPOS.includes(r.name),
      pinned: PINNED_REPOS.includes(r.name),
    }))
    .sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (b.pinned && !a.pinned) return 1;
      if (a.starred && !b.starred) return -1;
      if (b.starred && !a.starred) return 1;
      return new Date(b.pushed_at) - new Date(a.pushed_at);
    })
    .map(({ pinned, ...rest }) => rest);
}

export function json(data, maxAge, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=86400`,
    },
  });
}

export function summarizeWorkflowRuns(runs) {
  const counts = new Map();
  for (const run of runs) {
    const label = run.conclusion || run.status || "unknown";
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([label, count]) => `${count} ${label}`)
    .join(" · ");
}
