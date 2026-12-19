import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SVG_CACHE_CONTROL = "public, max-age=300, stale-while-revalidate=1209600";

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function weeklyActivity(from: string) {
  return {
    user: {
      contributionsCollection: {
        commitContributionsByRepository: [
          {
            repository: { name: "githubstats", isFork: false },
            contributions: {
              nodes: [{ occurredAt: `${from.slice(0, 10)}T12:00:00Z`, commitCount: 3 }],
            },
          },
        ],
      },
    },
  };
}

const recentRepositories = {
  user: {
    repositories: {
      totalCount: 1,
      edges: [
        {
          node: {
            name: "githubstats",
            description: "GitHub stats SVG",
            stargazerCount: 1,
            forkCount: 0,
            primaryLanguage: { name: "TypeScript", color: "#3178c6" },
            pushedAt: "2026-12-01T00:00:00Z",
          },
        },
      ],
    },
  },
};

const recentLanguages = {
  user: {
    repositories: {
      edges: [
        {
          node: {
            name: "githubstats",
            isFork: false,
            languages: { edges: [{ size: 100, node: { name: "TypeScript", color: "#3178c6" } }] },
          },
        },
      ],
    },
  },
};

// Answers the GitHub REST and GraphQL requests made by the four SVG endpoints.
async function fakeGitHub(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const url = new URL(request.url);

  if (url.pathname === `/users/${env.GITHUB_USERNAME}`) {
    return json({ public_repos: 2 });
  }

  if (url.pathname === `/users/${env.GITHUB_USERNAME}/repos`) {
    return json([
      { archived: false, fork: false, language: "TypeScript" },
      { archived: false, fork: false, language: "Go" },
    ]);
  }

  if (url.pathname === "/graphql") {
    const { variables } = await request.json<{ variables: Record<string, unknown> }>();

    if (typeof variables.from === "string") {
      return json({ data: weeklyActivity(variables.from) });
    }

    if ("limit" in variables) {
      return json({ data: recentRepositories });
    }

    return json({ data: recentLanguages });
  }

  return new Response(`Unexpected request: ${request.url}`, { status: 500 });
}

// Goes through the Worker's own fetch handler, with the bindings from cloudflare.config.ts.
function get(path: string): Promise<Response> {
  const worker = exports.default;
  if (!worker) {
    throw new Error("The Worker has no default export");
  }

  return worker.fetch(new Request(new URL(path, "https://githubstats.test")));
}

describe("SVG routes in workerd", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(fakeGitHub));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    "/stats/language",
    "/stats/recent-repos",
    "/stats/recent-languages",
    "/stats/weekly-activity",
  ])("serves %s as a cacheable SVG", async (path) => {
    const response = await get(path);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/svg+xml");
    expect(response.headers.get("Cache-Control")).toBe(SVG_CACHE_CONTROL);
    expect(await response.text()).toMatch(/^<svg[^>]*>/);
  });

  it("returns 404 for an unknown path", async () => {
    const response = await get("/stats/unknown");

    expect(response.status).toBe(404);
  });
});
