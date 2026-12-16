import { getAuth } from "@/lib/auth";
import { fetchGitHubRepos, fetchGitHubRepoContents, fetchGitHubRepoBranches, getGitHubAccessToken } from "@/server/github";

// Public GitHub repo browser - anyone can view any public repo by username
// Authenticated users with GitHub connected can see their own repos without username
export async function GET(request: Request) {
  try {
    const session = await getAuth().api.getSession({ headers: request.headers });
    const { searchParams } = new URL(request.url);
    const username = searchParams.get("username");

    // Public mode: view any user's public repos
    if (username) {
      const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=50&type=owner`, {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      });

      if (response.status === 404) {
        return Response.json({ error: "User not found on GitHub." }, { status: 404 });
      }
      if (!response.ok) {
        return Response.json({ error: "Failed to load GitHub repositories." }, { status: 500 });
      }

      const repos = await response.json();
      return Response.json(
        { data: { repos: repos.map((repo: any) => ({ name: repo.name, fullName: repo.full_name, owner: repo.owner.login, description: repo.description, htmlUrl: repo.html_url, defaultBranch: repo.default_branch, private: repo.private })) } },
        { headers: { "Cache-Control": "public, max-age=60" } },
      );
    }

    // Authenticated mode: logged-in user's own repos
    if (!session) return Response.json({ error: "Sign in to view your GitHub repositories." }, { status: 401 });

    const token = await getGitHubAccessToken(session.user.id, request.headers);
    if (!token) {
      return Response.json(
        { error: "GitHub not connected.", connectUrl: "/api/auth/sign-in/github" },
        { status: 400 },
      );
    }

    const repos = await fetchGitHubRepos(token);
    return Response.json(
      { data: { repos: repos.map((repo: any) => ({ name: repo.name, fullName: repo.full_name, owner: repo.owner.login, description: repo.description, htmlUrl: repo.html_url, defaultBranch: repo.default_branch, private: repo.private })) } },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (cause) {
    return Response.json({ error: cause instanceof Error ? cause.message : "Failed to load GitHub repositories." }, { status: 500 });
  }
}
