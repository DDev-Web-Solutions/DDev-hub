export const AVAILABLE_REPOS = [
  { value: "DDev-Web-Solutions/APTA-by-DDev", label: "APTA-by-DDev" },
  { value: "DDev-Web-Solutions/DDev-hub", label: "DDev-hub" },
] as const;

const REPO_MAP: Record<
  string,
  { owner: string; repo: string; baseBranch?: string }
> = {
  APTA: { owner: "DDev-Web-Solutions", repo: "APTA-by-DDev", baseBranch: "main" },
  "DDev-hub": { owner: "DDev-Web-Solutions", repo: "DDev-hub", baseBranch: "main" },
};

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function buildTaskCodePrefix(project: string) {
  const clean = project.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return clean ? clean.slice(0, 6) : "TASK";
}

export function buildBranchName(
  moduleName: string | null | undefined,
  taskCode: string,
  firstName: string
) {
  const mod = slugify(moduleName || "general");
  const code = taskCode.trim().toUpperCase();
  const user = slugify(firstName || "dev");
  return `${mod}/${code}/${user}`;
}

export function getRepoForProject(project: string) {
  return REPO_MAP[project] ?? null;
}

export function parseRepo(repoOrProject: string | null | undefined) {
  if (!repoOrProject) return null;
  const trimmed = repoOrProject.trim();
  if (trimmed.includes("/")) {
    const [owner, repo] = trimmed.split("/");
    if (owner && repo) return { owner, repo, baseBranch: "main" };
  }
  return REPO_MAP[trimmed] ?? null;
}

export async function createGitHubBranch(
  repoOrProject: string,
  branchName: string
) {
  const target = parseRepo(repoOrProject);
  const token = process.env.GITHUB_TOKEN;

  if (!target || !token) {
    return {
      ok: false as const,
      reason: "GitHub token or repo mapping is not configured for this task.",
    };
  }

  const base = target.baseBranch || "main";
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
  };

  try {
    const refRes = await fetch(
      `https://api.github.com/repos/${target.owner}/${target.repo}/git/ref/heads/${base}`,
      { headers, cache: "no-store" }
    );

    if (!refRes.ok) {
      return {
        ok: false as const,
        reason: `Could not read base branch "${base}" (${refRes.status}).`,
      };
    }

    const refData = await refRes.json();
    const sha = refData?.object?.sha;
    if (!sha) {
      return { ok: false as const, reason: "Base branch SHA was missing." };
    }

    const createRes = await fetch(
      `https://api.github.com/repos/${target.owner}/${target.repo}/git/refs`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          ref: `refs/heads/${branchName}`,
          sha,
        }),
      }
    );

    if (createRes.status === 201) {
      return { ok: true as const, alreadyExists: false };
    }

    if (createRes.status === 422) {
      return { ok: true as const, alreadyExists: true };
    }

    return {
      ok: false as const,
      reason: `GitHub API returned status ${createRes.status}.`,
    };
  } catch {
    return {
      ok: false as const,
      reason: "Network error while contacting GitHub.",
    };
  }
}

export async function checkBranchPrMerged(
  repoOrProject: string,
  branchName: string
) {
  const target = parseRepo(repoOrProject);
  const token = process.env.GITHUB_TOKEN;
  if (!target || !token) {
    return { status: "unknown" as const, prUrl: null as string | null };
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
  };

  try {
    const res = await fetch(
      `https://api.github.com/repos/${target.owner}/${target.repo}/pulls?head=${encodeURIComponent(
        `${target.owner}:${branchName}`
      )}&state=all`,
      { headers, cache: "no-store" }
    );

    if (!res.ok) {
      return { status: "unknown" as const, prUrl: null as string | null };
    }

    const pulls = (await res.json()) as Array<{
      merged_at: string | null;
      state: string;
      html_url: string;
    }>;

    if (!pulls.length) {
      return { status: "none" as const, prUrl: null as string | null };
    }

    const merged = pulls.find((p) => p.merged_at);
    if (merged) {
      return { status: "merged" as const, prUrl: merged.html_url };
    }

    return {
      status: pulls[0].state === "open" ? ("open" as const) : ("closed" as const),
      prUrl: pulls[0].html_url,
    };
  } catch {
    return { status: "unknown" as const, prUrl: null as string | null };
  }
}