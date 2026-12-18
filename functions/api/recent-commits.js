import { fetchRepos, ghHeaders, json, summarizeWorkflowRuns } from "../_lib/github.js";

export async function onRequestGet({ env }) {
  try {
    const headers = ghHeaders(env);
    const repos = (await fetchRepos(env)).slice(0, 12);
    const perRepo = await Promise.all(
      repos.map(async (repo) => {
        try {
          const branch = encodeURIComponent(repo.default_branch || "main");
          const res = await fetch(
            `https://api.github.com/repos/${repo.full_name}/commits?sha=${branch}&per_page=5`,
            { headers },
          );
          if (!res.ok) return null;
          const commits = await res.json();
          if (!commits.length) return null;
          let actions = null;
          try {
            const runsRes = await fetch(
              `https://api.github.com/repos/${repo.full_name}/actions/runs?head_sha=${commits[0].sha}&per_page=10`,
              { headers },
            );
            if (runsRes.ok) {
              const runs = await runsRes.json();
              if (runs.total_count > 0 && runs.workflow_runs?.length) {
                actions = {
                  count: runs.total_count,
                  summary: summarizeWorkflowRuns(runs.workflow_runs.slice(0, 5)),
                  url: runs.workflow_runs[0].html_url,
                };
              }
            }
          } catch {}
          return commits.map((commit, index) => ({
            repo: repo.full_name,
            repo_url: repo.html_url,
            commit_url: commit.html_url,
            sha: commit.sha,
            message: commit.commit?.message?.split("\n")[0] || "updated repository",
            committed_at:
              commit.commit?.committer?.date ||
              commit.commit?.author?.date ||
              repo.pushed_at,
            actions: index === 0 ? actions : null,
          }));
        } catch {
          return null;
        }
      }),
    );
    const data = perRepo
      .flatMap((c) => c || [])
      .sort((a, b) => new Date(b.committed_at) - new Date(a.committed_at));
    return json(data, 900);
  } catch (err) {
    return json({ error: "Internal server error" }, 0, 500);
  }
}
