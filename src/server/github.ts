import { getAuth } from "@/lib/auth";

export async function getGitHubAccessToken(userId: string, headers: Headers): Promise<string | null> {
  const auth = getAuth();
  try {
    const baseUrl = process.env.BETTER_AUTH_URL || "http://localhost:3000";
    const tokenResponse = await fetch(`${baseUrl}/api/auth/account/get-access-token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: headers.get("cookie") || "",
      },
      body: JSON.stringify({ userId, providerId: "github" }),
    });

    if (!tokenResponse.ok) return null;
    const result = await tokenResponse.json();
    return result.accessToken || null;
  } catch {
    return null;
  }
}

const GITHUB_API = "https://api.github.com";

async function githubFetch(accessToken: string | undefined, path: string, init?: RequestInit) {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(init?.headers as Record<string, string> || {}),
  };
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${GITHUB_API}${path}`, {
    ...init,
    headers,
  });
  if (response.status === 401) throw new Error("GitHub token expired. Reconnect your GitHub account.");
  if (!response.ok) throw new Error(`GitHub API error: ${response.status}`);
  return response.json();
}

export async function fetchGitHubRepos(accessToken: string | undefined) {
  return githubFetch(accessToken, "/user/repos?sort=updated&per_page=50&type=owner");
}

export async function fetchGitHubRepoContents(accessToken: string | undefined, owner: string, repo: string, ref: string | null, path = "") {
  const query = ref ? `?ref=${encodeURIComponent(ref)}` : "";
  return githubFetch(accessToken, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(path)}${query}`);
}

export async function fetchGitHubRepoBranches(accessToken: string | undefined, owner: string, repo: string) {
  return githubFetch(accessToken, `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`);
}
