import { fetchGitHubRepoContents, fetchGitHubRepoBranches } from "@/server/github";

// Public GitHub repo contents - no auth required
export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await context.params;
    const { searchParams } = new URL(request.url);
    const owner = searchParams.get("owner");
    const repo = searchParams.get("repo");
    const ref = searchParams.get("ref") || null;
    const filePath = path.join("/");

    if (!owner || !repo) return Response.json({ error: "Missing owner or repo." }, { status: 400 });

    if (!ref) {
      // Fetch branches from public API
      const branchesResponse = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`, {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      });
      if (!branchesResponse.ok) {
        return Response.json({ error: "Repository not found." }, { status: 404 });
      }
      const branches = await branchesResponse.json();
      const defaultBranch = branches[0];
      return Response.json(
        { data: { branches: branches.map((b: any) => b.name), defaultBranch: defaultBranch?.name || "main" } },
        { headers: { "Cache-Control": "public, max-age=60" } },
      );
    }

    const contents = await fetchGitHubRepoContents("", owner, repo, ref, filePath);
    const normalized = Array.isArray(contents) ? contents : [contents];
    return Response.json(
      { data: { contents: normalized.map((item: any) => ({ name: item.name, path: item.path, type: item.type, size: item.size, downloadUrl: item.download_url, htmlUrl: item.html_url })), ref } },
      { headers: { "Cache-Control": "public, max-age=60" } },
    );
  } catch (cause) {
    return Response.json({ error: cause instanceof Error ? cause.message : "Failed to load repository contents." }, { status: 500 });
  }
}
